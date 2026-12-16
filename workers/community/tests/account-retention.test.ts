import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { betterAuth } from 'better-auth';
import { testUtils } from 'better-auth/plugins';
import { getPlatformProxy } from 'wrangler';
import { app } from '../src/index';
import { authOptions } from '../src/auth';
import type { Env } from '../src/env';

for (const choice of ['anonymize', 'delete']) {
  test(`account deletion (${choice}) removes replies with their parent, regardless of author`, async (t) => {
    const platform = await getPlatformProxy<Pick<Env, 'DB'>>({
      persist: false,
      remoteBindings: false,
      envFiles: ['.env.test'],
    });
    t.after(() => platform.dispose());
    const env: Env = {
      DB: platform.env.DB,
      SITE_URL: 'http://localhost:8787',
      COMMUNITY_ENABLED: 'true',
      BETTER_AUTH_SECRET: 'isolated-account-retention-test-fixture',
      TURNSTILE_SECRET: 'local-fixture',
      MAIL_DAILY_LIMIT: '0',
      MAIL_MONTHLY_LIMIT: '0',
    };
    const { DB } = env;
    for (const file of [
      '0001_auth.sql',
      '0002_community.sql',
      '0003_contribution_origin.sql',
      '0004_plan_share_snapshot.sql',
    ]) {
      const sql = readFileSync('migrations/' + file, 'utf8').replace(/^--.*$/gm, '');
      for (const statement of sql.split(';')) {
        if (statement.trim()) await DB.prepare(statement.trim()).run();
      }
    }
    const auth = betterAuth({ ...authOptions(env), plugins: [testUtils()] });
    const { test: fixture } = await auth.$context;
    async function reader(email: string) {
      const user = await fixture.saveUser(fixture.createUser({ email, emailVerified: true }));
      const session = await fixture.login({ userId: user.id });
      const headers = new Headers(session.headers);
      headers.set('Origin', env.SITE_URL);
      headers.set('Content-Type', 'application/json');
      const me = await app.request(env.SITE_URL + '/api/me', { headers }, env);
      assert.equal(me.status, 200);
      const tag = me.headers.get('X-Account-Session');
      assert.ok(tag && /^[a-f0-9]{64}$/.test(tag));
      headers.set('X-Account-Session', tag);
      const { id } = (await me.json()) as { id: string };
      return { id, userId: user.id, headers };
    }
    const owner = await reader('owner@example.invalid');
    const other = await reader('other@example.invalid');
    await DB.prepare(
      `
      INSERT INTO contribution (id,profile_id,kind,guide_id,parent_id,body,status,author_type) VALUES
        ('edited',?1,'question',NULL,NULL,'Original question','published','community'),
        ('edited-other',?2,'comment',NULL,'edited','Another reply','published','community'),
        ('edited-owner',?1,'comment',NULL,'edited','Owner reply','published','community'),
        ('public',?1,'question',NULL,NULL,'Published question','published','editorial'),
        ('public-other',?2,'comment',NULL,'public','Another reply','published','community'),
        ('public-owner',?1,'comment',NULL,'public','Owner reply','published','community'),
        ('standalone',?1,'comment','plan-first-trip',NULL,'Guide comment','published','community'),
        ('hidden',?1,'comment','plan-first-trip',NULL,'Hidden comment','hidden','community'),
        ('pending',?1,'comment',NULL,'public','Pending reply','pending','community'),
        ('unrelated',?2,'comment','plan-first-trip',NULL,'Unrelated comment','published','community')
    `,
    )
      .bind(owner.id, other.id)
      .run();

    // Both replies were published before the owner edited this question back into review.
    const challenge = t.mock.method(globalThis, 'fetch', async (url: string) => {
      assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
      return Response.json({ success: true, hostname: 'localhost' });
    });
    const edit = await app.request(
      env.SITE_URL + '/api/contributions/edited',
      {
        method: 'PATCH',
        headers: owner.headers,
        body: JSON.stringify({
          title: 'Updated question',
          body: 'An edit awaiting review.',
          turnstileToken: 'fixture',
        }),
      },
      env,
    );
    challenge.mock.restore();
    assert.equal(edit.status, 200);
    assert.deepEqual(await edit.json(), { status: 'pending' });
    const revision = () =>
      DB.prepare("SELECT body FROM revision WHERE contribution_id='edited'").first('body');
    assert.equal(await revision(), 'Original question');
    const rows = () =>
      DB.prepare(
        'SELECT id,profile_id,parent_id,status,author_type FROM contribution ORDER BY id',
      ).raw();
    const before = await rows();
    assert.deepEqual(before.slice(0, 3), [
      ['edited', owner.id, null, 'pending', 'community'],
      ['edited-other', other.id, 'edited', 'published', 'community'],
      ['edited-owner', owner.id, 'edited', 'published', 'community'],
    ]);
    function remove(confirm: string, contributions: string) {
      return app.request(
        env.SITE_URL + '/api/account',
        {
          method: 'DELETE',
          headers: owner.headers,
          body: JSON.stringify({ confirm, contributions }),
        },
        env,
      );
    }
    assert.equal((await remove('DELETE MY ACCOUNT ', choice)).status, 400);
    assert.equal((await remove('DELETE MY ACCOUNT', 'invalid')).status, 400);
    assert.deepEqual(await rows(), before);

    const result = await remove('DELETE MY ACCOUNT', choice);
    assert.equal(result.status, 200);
    assert.deepEqual(await result.json(), { ok: true });
    const unrelated = ['unrelated', other.id, null, 'published', 'community'];
    assert.deepEqual(
      await rows(),
      choice === 'anonymize'
        ? [
            ['public', null, null, 'published', 'community'],
            ['public-other', other.id, 'public', 'published', 'community'],
            ['public-owner', null, 'public', 'published', 'community'],
            ['standalone', null, null, 'published', 'community'],
            unrelated,
          ]
        : [unrelated],
    );
    assert.equal(await revision(), null);
    assert.equal(
      await DB.prepare('SELECT 1 FROM user WHERE id=?').bind(owner.userId).first(),
      null,
    );
    assert.equal(await DB.prepare('SELECT 1 FROM profile WHERE id=?').bind(owner.id).first(), null);
    assert.equal(
      (await app.request(env.SITE_URL + '/api/me', { headers: owner.headers }, env)).status,
      401,
    );
    assert.equal(
      (await app.request(env.SITE_URL + '/api/me', { headers: other.headers }, env)).status,
      200,
    );
  });
}
