import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';
import { app } from '../src/index';
import type { Env } from '../src/env';

test('an updated provider configuration takes effect on the next authentication request', async () => {
  const platform = await getPlatformProxy({ persist: false });
  const env = {
    ...platform.env,
    SITE_URL: 'http://localhost:8787',
    COMMUNITY_ENABLED: 'true',
    BETTER_AUTH_SECRET: 'auth-config-regression-fixture-at-least-32-bytes',
    GOOGLE_CLIENT_ID: 'before-change.apps.googleusercontent.com',
    GOOGLE_CLIENT_SECRET: 'local-test-only-not-a-real-credential',
    MAIL_DAILY_LIMIT: '90',
    MAIL_MONTHLY_LIMIT: '2700',
  } as Env;
  try {
    for (const file of ['0001_auth.sql', '0002_community.sql', '0003_contribution_origin.sql'])
      for (const statement of readFileSync('migrations/' + file, 'utf8')
        .replace(/^--.*$/gm, '')
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean))
        await env.DB.prepare(statement).run();
    async function requestedClient() {
      const response = await app.request(
        env.SITE_URL + '/api/auth/sign-in/social',
        {
          method: 'POST',
          headers: {
            origin: env.SITE_URL,
            'Content-Type': 'application/json',
            'cf-connecting-ip': '127.0.0.1',
          },
          body: JSON.stringify({ provider: 'google', callbackURL: '/community/account' }),
        },
        env,
      );
      assert.equal(response.status, 200);
      const body = (await response.json()) as { url: string };
      return new URL(body.url).searchParams.get('client_id');
    }
    assert.equal(await requestedClient(), env.GOOGLE_CLIENT_ID);
    const returnPage = await app.request(
      env.SITE_URL +
        '/community/account?returnTo=' +
        encodeURIComponent('/blog/arrival-guide?token=private#discussion'),
      {},
      env,
    );
    const returnHtml = await returnPage.text();
    assert.match(returnHtml, /data-return-to="\/blog\/arrival-guide#discussion"/);
    assert.ok(!returnHtml.includes('token=private'));
    const rejectedPage = await app.request(
      env.SITE_URL +
        '/community/account?returnTo=' +
        encodeURIComponent('https://elsewhere.invalid/'),
      {},
      env,
    );
    assert.match(await rejectedPage.text(), /data-return-to="\/community\/account"/);
    env.GOOGLE_CLIENT_ID = 'after-change.apps.googleusercontent.com';
    assert.equal(await requestedClient(), env.GOOGLE_CLIENT_ID);
    async function post(data: unknown, origin = env.SITE_URL) {
      return app.request(
        env.SITE_URL + '/api/auth/sign-in/social',
        {
          method: 'POST',
          headers: { origin, 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        },
        env,
      );
    }
    for (const callbackURL of [
      'https://elsewhere.invalid/',
      '//elsewhere.invalid/',
      'javascript:alert(1)',
    ])
      assert.equal((await post({ provider: 'google', callbackURL })).status, 403);
    assert.equal((await post({ provider: 'google' }, 'https://elsewhere.invalid')).status, 403);
    assert.equal(
      (await post({ provider: 'google', idToken: { token: 'not-an-oauth-flow' } })).status,
      400,
    );
    assert.equal((await app.request(env.SITE_URL + '/api/auth/sign-out', {}, env)).status, 404);
    assert.equal(
      (await app.request(env.SITE_URL + '/api/auth/get-access-token', {}, env)).status,
      404,
    );
    assert.equal(
      (
        await app.request(
          env.SITE_URL +
            '/api/auth/magic-link/verify?token=invalid&callbackURL=https://elsewhere.invalid',
          {},
          env,
        )
      ).status,
      403,
    );
    const badState = await app.request(
      env.SITE_URL + '/api/auth/callback/google?code=invalid&state=invalid',
      {},
      env,
    );
    assert.equal(badState.status, 302);
    assert.equal(new URL(badState.headers.get('location')!).origin, env.SITE_URL);
  } finally {
    await platform.dispose();
  }
});

test('community account keeps its CSP and opts out of edge HTML transforms', async () => {
  const env = {
    SITE_URL: 'https://koreaexperience.com',
    COMMUNITY_ENABLED: 'true',
    BETTER_AUTH_SECRET: 'edge-transform-regression-test-fixture',
  } as Env;
  const response = await app.request(env.SITE_URL + '/community/account', {}, env);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control') ?? '', /\bno-store\b/);
  assert.match(response.headers.get('cache-control') ?? '', /\bno-transform\b/);
  assert.match(
    response.headers.get('content-security-policy') ?? '',
    /script-src 'self' https:\/\/challenges\.cloudflare\.com;/,
  );
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  const html = await response.text();
  const menus = html.match(/<nav\b[^>]*>[\s\S]*?<\/nav>/g) ?? [];
  assert.equal(menus.length, 2);
  for (const menu of menus) {
    assert.doesNotMatch(menu, /href="\/community"/);
    assert.match(menu, /href="https:\/\/koreaexperience\.com\/saved"/);
    assert.match(menu, /href="\/community\/account"/);
  }
  const script = await app.request(env.SITE_URL + '/api/community-client.js', {}, env);
  assert.equal(script.status, 200);
  assert.equal(script.headers.get('cache-control'), 'no-store');
});
