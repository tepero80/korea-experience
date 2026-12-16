import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { betterAuth } from 'better-auth';
import { testUtils } from 'better-auth/plugins';
import { getPlatformProxy } from 'wrangler';
import { app } from '../src/index';
import { authOptions } from '../src/auth';
import type { Env } from '../src/env';

const sessionHeader = 'X-Account-Session';
const deletion = { confirm: 'DELETE MY ACCOUNT', contributions: 'delete' };

async function setup(t: TestContext) {
  const platform = await getPlatformProxy<Env>({
    persist: false,
    remoteBindings: false,
    envFiles: [],
  });
  t.after(() => platform.dispose());
  const env: Env = {
    DB: platform.env.DB,
    SITE_URL: 'http://localhost:8787',
    COMMUNITY_ENABLED: 'true',
    BETTER_AUTH_SECRET: 'isolated-account-session-test-fixture-only',
    MAIL_DAILY_LIMIT: '1',
    MAIL_MONTHLY_LIMIT: '1',
  };
  for (const file of [
    '0001_auth.sql',
    '0002_community.sql',
    '0003_contribution_origin.sql',
    '0004_plan_share_snapshot.sql',
  ]) {
    const migration = readFileSync('migrations/' + file, 'utf8').replace(/^--.*$/gm, '');
    for (const sql of migration.split(';')) if (sql.trim()) await env.DB.prepare(sql.trim()).run();
  }
  const auth = betterAuth({ ...authOptions(env), plugins: [testUtils()] });
  const { test: fixture } = await auth.$context;
  async function reader(email: string) {
    const user = await fixture.saveUser(fixture.createUser({ email, emailVerified: true }));
    return fixture.login({ userId: user.id });
  }
  type Reader = Awaited<ReturnType<typeof reader>>;
  function request(
    who: Reader | null,
    path: string,
    tag?: string,
    method = 'GET',
    data: unknown = {},
  ) {
    const headers = new Headers(who?.headers);
    headers.set('Origin', env.SITE_URL);
    headers.set('Content-Type', 'application/json');
    if (tag !== undefined) headers.set(sessionHeader, tag);
    return app.request(
      env.SITE_URL + '/api/' + path,
      {
        method,
        headers,
        body: method === 'GET' ? undefined : JSON.stringify(data),
      },
      env,
    );
  }
  async function account(who: Reader) {
    const response = await request(who, 'me');
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    const tag = response.headers.get(sessionHeader);
    assert.ok(tag && /^[a-f0-9]{64}$/.test(tag));
    const { id } = (await response.json()) as { id: string };
    assert.ok(![id, who.user.id, who.session.id, who.token].includes(tag));
    return { id, tag };
  }
  return { env, reader, request, account, fixture };
}

async function changed(response: Response) {
  assert.equal(response.status, 409);
  assert.deepEqual(await response.json(), {
    error: 'Account session changed.',
    code: 'ACCOUNT_SESSION_CHANGED',
  });
  assert.equal(response.headers.has(sessionHeader), false);
  assert.equal(response.headers.has('Set-Cookie'), false);
}

test('account actions stay bound to the displayed login, including fresh sessions and sign-out', async (t) => {
  const { env, reader, request, account, fixture } = await setup(t);
  const first = await reader('first@example.invalid');
  const second = await reader('second@example.invalid');
  const { tag } = await account(first);
  assert.ok((await account(first)).tag === tag);
  assert.equal((await request(null, 'account', tag, 'DELETE', deletion)).status, 401);
  await changed(await request(second, 'me', tag));
  await changed(await request(second, 'account', undefined, 'DELETE', deletion));
  assert.equal(await env.DB.prepare('SELECT count(*) FROM profile').first('count(*)'), 1);

  const current = await account(second);
  assert.ok(current.tag !== tag);
  const again = await fixture.login({ userId: first.user.id });
  assert.ok((await account(again)).tag !== tag);
  await changed(await request(again, 'account', tag, 'DELETE', deletion));
  await changed(await request(second, 'account', '', 'DELETE', deletion));
  await changed(await request(second, 'account', 'invalid', 'DELETE', deletion));
  assert.equal(
    (
      await request(second, 'account', current.tag, 'DELETE', {
        ...deletion,
        confirm: 'delete my account',
      })
    ).status,
    400,
  );

  // Untagged calls from existing clients still work. Seed private data for the new login.
  assert.equal(
    (await request(second, 'me', undefined, 'PATCH', { name: 'Second reader' })).status,
    200,
  );
  const plan = await request(second, 'plans', current.tag, 'POST', {
    title: 'Their trip',
    data: { notes: 'Second reader notes' },
  });
  assert.equal(plan.status, 201);
  const { id } = (await plan.json()) as { id: string };
  await env.DB.prepare(
    "INSERT INTO contribution(id,profile_id,kind,title,body,status) VALUES ('post',?,'question','Original question','Original message','published')",
  )
    .bind(current.id)
    .run();
  const saved = await request(second, 'saved/plan-first-trip', undefined, 'PUT');
  assert.equal(saved.status, 200);
  const savedTag = saved.headers.get('X-Saved-Session');
  assert.ok(savedTag && savedTag !== current.tag);
  await changed(await request(second, 'account', savedTag, 'DELETE', deletion));

  async function snapshot() {
    return Promise.all(
      ['me', 'plans', 'my-contributions', 'saved'].map(async (path) => {
        const response = await request(second, path, current.tag);
        assert.equal(response.status, 200);
        return response.json();
      }),
    );
  }
  const before = await snapshot();
  const draft = { title: 'First reader draft', data: { notes: 'First reader notes' } };
  const stale: [string, string, unknown?][] = [
    ['me', 'GET'],
    ['me', 'PATCH', { name: 'First reader' }],
    ['my-contributions', 'GET'],
    ['contributions/post', 'PATCH'],
    ['contributions/post', 'DELETE'],
    ['reactions/plan-first-trip', 'GET'],
    ['reactions/plan-first-trip', 'PUT'],
    ['reactions/plan-first-trip', 'DELETE'],
    ['plans', 'GET'],
    ['plans', 'POST', draft],
    ['plans/' + id, 'GET'],
    ['plans/' + id, 'PUT', draft],
    ['plans/' + id + '/share', 'POST'],
    ['plans/' + id + '/share', 'DELETE'],
    ['plans/' + id, 'DELETE'],
    ['auth/sign-out', 'POST'],
    ['account', 'DELETE', deletion],
  ];
  for (const [path, method, data] of stale)
    await changed(await request(second, path, tag, method, data));
  assert.deepEqual(await snapshot(), before);
  assert.ok((await account(first)).tag === tag);
  assert.equal(
    (await request(again, 'auth/sign-out', (await account(again)).tag, 'POST')).status,
    200,
  );
  assert.equal((await request(again, 'me')).status, 401);
  assert.equal((await request(second, 'account', current.tag, 'DELETE', deletion)).status, 200);
  assert.equal((await request(second, 'me')).status, 401);
  assert.ok((await account(first)).tag === tag);
});

test('a concurrent edit or deletion cannot be overwritten or leave an extra revision', async (t) => {
  const { env, reader, request, account } = await setup(t);
  const author = await reader('author@example.invalid');
  const { id, tag } = await account(author);
  const db = env.DB;
  await db
    .prepare(
      "INSERT INTO contribution(id,profile_id,kind,title,body,status,indexable) VALUES ('post',?,'question','Original question','Original message','published',1)",
    )
    .bind(id)
    .run();
  env.TURNSTILE_SECRET = 'local-test-only';
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ success: true, hostname: 'localhost' }),
  );

  // Commit a second request between the owner's read and the real D1 batch.
  let interleave: (() => ReturnType<typeof request>) | undefined;
  env.DB = {
    prepare: (query) => db.prepare(query),
    batch: async (statements) => {
      const pending = interleave;
      interleave = undefined;
      if (pending) assert.equal((await pending()).status, 200);
      return db.batch(statements);
    },
    exec: (query) => db.exec(query),
    withSession: (constraint) => db.withSession(constraint),
    dump: () => db.dump(),
  };
  const path = 'contributions/post';
  const edit = (title: string) =>
    request(author, path, tag, 'PATCH', {
      title,
      body: 'Message for ' + title,
      turnstileToken: 'test-only',
    });
  const other = await reader('non-owner@example.invalid');
  assert.equal(
    (
      await request(other, path, (await account(other)).tag, 'PATCH', {
        title: 'Other question',
        body: 'Another message',
        turnstileToken: 'test-only',
      })
    ).status,
    404,
  );
  for (const status of ['pending', 'deleted']) {
    interleave =
      status === 'pending'
        ? () => edit('New question')
        : () => request(author, path, tag, 'DELETE');
    const stale = await edit('Stale question');
    assert.equal(stale.status, 409);
    assert.deepEqual(await stale.json(), {
      error: 'Contribution changed. Reopen it and try again.',
      code: 'CONTRIBUTION_CHANGED',
    });
    assert.deepEqual(
      await db
        .prepare("SELECT title,body,status,indexable,revision FROM contribution WHERE id='post'")
        .first(),
      {
        title: 'New question',
        body: 'Message for New question',
        status,
        indexable: 0,
        revision: 2,
      },
    );
    assert.deepEqual(
      (await db.prepare("SELECT title,body FROM revision WHERE contribution_id='post'").all())
        .results,
      [{ title: 'Original question', body: 'Original message' }],
    );
  }
  assert.equal((await edit('Already deleted')).status, 404);
});
