import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { betterAuth } from 'better-auth';
import { testUtils } from 'better-auth/plugins';
import { getPlatformProxy } from 'wrangler';
import { app } from '../src/index';
import { authOptions } from '../src/auth';
import type { Env } from '../src/env';

test('saved edits stay in the originating session and report whether Undo has an account copy', async () => {
  // Both readers, the sign-ins and D1 are disposable. No live login or provider call.
  const platform = await getPlatformProxy({ persist: false });
  const env = {
    ...platform.env,
    SITE_URL: 'http://localhost:8787',
    COMMUNITY_ENABLED: 'true',
    BETTER_AUTH_SECRET: 'isolated-local-saved-session-test-fixture',
  } as Env;
  try {
    for (const file of ['0001_auth.sql', '0002_community.sql', '0003_contribution_origin.sql']) {
      for (const sql of readFileSync('migrations/' + file, 'utf8')
        .replace(/^--.*$/gm, '')
        .split(';')) {
        if (sql.trim()) await env.DB.prepare(sql.trim()).run();
      }
    }
    const auth = betterAuth({ ...authOptions(env), plugins: [testUtils()] });
    const { test: fixture } = await auth.$context;
    async function reader(email: string) {
      const user = await fixture.saveUser(fixture.createUser({ email, emailVerified: true }));
      return fixture.login({ userId: user.id });
    }
    const first = await reader('first@example.invalid'),
      second = await reader('second@example.invalid');
    const sessionHeader = 'X-Saved-Session';
    async function request(who: typeof first | null, method = 'GET', context?: string) {
      const headers = new Headers(who?.headers);
      headers.set('Origin', env.SITE_URL);
      headers.set('Content-Type', 'application/json');
      if (context !== undefined) headers.set(sessionHeader, context);
      return app.request(
        env.SITE_URL + '/api/saved' + (method === 'GET' ? '' : '/plan-first-trip'),
        { method, headers, body: method === 'GET' ? undefined : '{}' },
        env,
      );
    }
    const firstSave = await request(first, 'PUT');
    assert.equal(firstSave.status, 200);
    const key = firstSave.headers.get(sessionHeader);
    assert.ok(key && /^[a-f0-9]{64}$/.test(key));
    assert.ok(![first.user.id, first.session.id, first.token].includes(key));
    const snapshot = await request(first);
    assert.equal(snapshot.headers.get(sessionHeader), key);
    assert.equal(snapshot.headers.get('Cache-Control'), 'no-store');
    const saved = { items: [{ guide_id: 'plan-first-trip' }] };
    assert.deepEqual(await snapshot.json(), saved);
    assert.equal((await request(null, 'PUT', key)).status, 401);
    assert.equal((await request(second, 'PUT', key)).status, 409);
    assert.deepEqual(await (await request(second)).json(), { items: [] });
    assert.equal((await request(second, 'PUT')).status, 200);
    assert.equal((await request(second, 'DELETE', key)).status, 409);
    assert.deepEqual(await (await request(second)).json(), saved);
    const after = await fixture.login({ userId: first.user.id });
    assert.equal((await request(after, 'DELETE', key)).status, 409);
    assert.deepEqual(await (await request(first, 'DELETE', key)).json(), {
      ok: true,
      removed: true,
    });
    assert.deepEqual(await (await request(first, 'DELETE', key)).json(), {
      ok: true,
      removed: false,
    });
    assert.deepEqual(await (await request(first)).json(), { items: [] });
    assert.deepEqual(await (await request(second)).json(), saved);
  } finally {
    await platform.dispose();
  }
});
