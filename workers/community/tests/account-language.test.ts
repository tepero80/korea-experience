import vm from 'node:vm';
import { emailFixture } from './email-fixture';
import test from 'node:test';
import assert from 'node:assert/strict';
import { accountRows } from '../src/account-copy';
import { app } from '../src/index';
import type { Env } from '../src/env';
import { LANGUAGES, LANGUAGE_CODES, TRANSLATED_LOCALES, accountPath } from '../../../lib/i18n';

const site = 'https://koreaexperience.com';
const env = {
  SITE_URL: site,
  COMMUNITY_ENABLED: 'true',
  BETTER_AUTH_SECRET: 'account-ui-localization-in-memory-local-fixture',
} as Env;
async function render(path: string) {
  const r = await app.request(site + path, {}, env);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('Cache-Control') || '', /no-store/);
  return r.text();
}

const examples = [
  [
    'en',
    'Your travel account',
    'Continue with Google',
    'Email a sign-in link',
    'Private plans',
    'Sign out',
  ],
  ['ko', '내 여행 계정', 'Google로 계속하기', '로그인 링크 받기', '비공개 일정', '로그아웃'],
  [
    'ja',
    '旅のアカウント',
    'Google で続ける',
    'ログインリンクをメールで受け取る',
    '非公開の旅程',
    'ログアウト',
  ],
  ['zh-hans', '我的旅行账户', '使用 Google 继续', '通过邮件接收登录链接', '私人行程', '退出登录'],
  ['zh-hant', '我的旅遊帳戶', '使用 Google 繼續', '透過電子郵件接收登入連結', '私人行程', '登出'],
  [
    'vi',
    'Tài khoản du lịch của tôi',
    'Tiếp tục với Google',
    'Nhận liên kết đăng nhập qua email',
    'Lịch trình riêng tư',
    'Đăng xuất',
  ],
  [
    'id',
    'Akun perjalanan saya',
    'Lanjutkan dengan Google',
    'Kirim tautan masuk ke email',
    'Rencana perjalanan pribadi',
    'Keluar',
  ],
  [
    'th',
    'บัญชีการเดินทางของฉัน',
    'ดำเนินการต่อด้วย Google',
    'รับลิงก์เข้าสู่ระบบทางอีเมล',
    'แผนการเดินทางส่วนตัว',
    'ออกจากระบบ',
  ],
] as const;

for (const [locale, title, google, mail, plans, signOut] of examples) {
  test(
    locale + ' renders both sign-in methods and account actions before scripts load',
    async () => {
      const path = accountPath(locale);
      const html = await render(path + (locale === 'en' ? '?' : '&') + 'token=PRIVATE');
      assert.ok(html.includes('<html lang="' + LANGUAGES[locale].tag + '"'));
      assert.ok(html.includes('<title>' + title + ' | Korea Experience</title>'));
      const body = html.replace(/<template\b[^>]*>[\s\S]*?<\/template>/g, '');
      assert.equal((body.match(/<header\b/g) || []).length, 1);
      assert.doesNotMatch(body, /PRIVATE|href="\/community"/);
      for (const phrase of [title, google, mail, plans, signOut])
        assert.ok(body.includes('>' + phrase + '<'), phrase);
      assert.ok(html.includes('data-return-to="' + path + '"'));
      assert.ok(html.includes('name="robots" content="noindex,follow"'));
      assert.equal((body.match(/data-member-only[^>]*hidden/g) || []).length, 4);
      assert.ok(body.includes('pattern="DELETE MY ACCOUNT"'));
      assert.ok(body.includes('value="anonymize"') && body.includes('value="delete"'));
      assert.ok(body.replace(/<[^>]*>/g, '').includes('DELETE MY ACCOUNT'));
      const suffix = locale === 'en' ? '' : '?lang=' + locale;
      for (const p of ['/editorial-policy', '/privacy', '/terms'])
        assert.ok(body.includes('href="' + site + p + suffix + '"'));
      const header = body.match(/<header[\s\S]*?<\/header>/)?.[0] || '';
      const accessible = header.match(/<summary aria-label="([^"]+)"/)?.[1] ?? '';
      assert(
        accessible.includes(LANGUAGES[locale].label) && accessible.includes(LANGUAGE_CODES[locale]),
      );
      for (const other of ['en', ...TRANSLATED_LOCALES] as const) {
        if (other === locale) continue;
        assert.ok(
          header.includes(
            'href="' + accountPath(other) + '" hreflang="' + LANGUAGES[other].tag + '"',
          ),
          other,
        );
      }
      if (locale !== 'en')
        assert.doesNotMatch(
          body,
          /Continue with Google|Email a sign-in link|Your travel account|Your contributions|Private plans|Update name|Delete my account permanently/,
        );
    },
  );
}

test('invalid and ambiguous account languages preserve English and private query filtering', async () => {
  for (const query of ['lang=KO', 'lang=zz', 'lang=vi&lang=ja', 'lang=en&lang=id']) {
    const html = await render('/community/account?' + query + '&token=DO-NOT-RELAY');
    assert.match(html, /<html lang="en"/);
    assert.match(html, /Continue with Google/);
    assert.doesNotMatch(html, /DO-NOT-RELAY/);
  }
});

test('an issued account attempt keeps its callback while new requests use the selected edition', async () => {
  const english = accountPath('en'),
    korean = accountPath('ko');
  const hands: Record<string, Function> = {};
  const calls: { path: string; data: Record<string, string> }[] = [];
  const email = { textContent: '', dataset: {} as Record<string, string> };
  const headline = { textContent: 'Your travel account', dataset: { accountLabel: 'title' } };
  const google = { disabled: true, onclick: async () => {} };
  const googleStatus = { textContent: '', dataset: {} };
  let finish!: () => void;
  const pending = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const makeHeader = (edition: string, accountPath: string) => ({
    lang: edition,
    dataset: { edition, accountPath },
    querySelector: () => ({ focus() {} }),
    replaceWith() {},
  });
  const root = { lang: 'en' };
  let active = makeHeader('en', english);
  const template = {
    content: {
      firstElementChild: makeHeader('ko', korean),
      append(h: typeof active) {
        active = this.firstElementChild;
        this.firstElementChild = h;
      },
    },
  };
  const field = { disabled: true };
  const form = {
    dataset: { action: 'email' },
    querySelector: (sel: string) =>
      sel === '[data-spam-retry]' ? null : sel === '[role=status]' ? email : field,
    addEventListener: (_n: string, h: Function) => {
      hands.submit = h;
    },
  };
  const verification = emailFixture(form);
  const panel = { dataset: { returnTo: english, ordinary: 'true' } };
  const history: string[] = [];
  const context = {
    document: {
      documentElement: root,
      createElement: verification.createElement,
      getElementById: (id: string) =>
        id === 'reader-header'
          ? active
          : id === 'login-panel'
            ? panel
            : id === 'google-login'
              ? google
              : id === 'login-status'
                ? googleStatus
                : null,
      addEventListener: (event: string, fn: Function) => {
        hands[event] = fn;
      },
      querySelector: () => field,
      querySelectorAll: (sel: string) =>
        sel === '.spam-check'
          ? [verification.box]
          : sel === '[data-account-label]'
            ? [headline, email, googleStatus].filter((e) => 'accountLabel' in e.dataset)
            : sel === 'form[data-action]'
              ? [form]
              : sel === 'template[data-account-language]'
                ? [template]
                : [],
    },
    history: { replaceState: (_o: unknown, _x: string, url: string) => history.push(url) },
    window: { turnstile: verification.turnstile },
    URL,
    URLSearchParams,
    location: { search: '', assign() {} },
    FormData: class {
      *[Symbol.iterator]() {
        yield ['email', 'reader@example.invalid'];
      }
    },
    setInterval: () => 0,
    clearInterval() {},
    fetch: async (path: string, options: RequestInit) => {
      if (path === '/api/config') return Response.json(verification.config);
      if (path === '/api/me') return Response.json({}, { status: 401 });
      calls.push({ path, data: JSON.parse(options.body as string) });
      if (calls.length === 1) {
        await pending;
      }
      return Response.json(
        path.endsWith('social') ? { url: 'https://example.invalid/sign-in' } : {},
      );
    },
  };
  const script = await (
    await app.request(site + '/api/community-client.js?account=1', {}, env)
  ).text();
  vm.runInNewContext(script, context);
  await new Promise<void>((resolve) => setImmediate(resolve));
  const press = () => hands.submit({ preventDefault() {} });
  const choose = (path: string) =>
    hands.click({
      button: 0,
      target: { closest: () => ({ getAttribute: () => path }) },
      preventDefault() {},
    });
  const before = press();
  await new Promise<void>((resolve) => setImmediate(resolve));
  choose(korean);
  assert.equal(root.lang, 'ko');
  assert.equal(headline.textContent, '내 여행 계정');
  assert.equal(calls.length, 1);
  assert.equal(field.disabled, true);
  finish();
  await before;
  assert.match(email.textContent, /이메일/);
  assert.match(email.textContent, /English/);
  assert.equal(calls[0].data.callbackURL, english);
  await press();
  assert.doesNotMatch(email.textContent, /English/);
  await google.onclick();
  assert.equal(calls.length, 3);
  for (const { data } of calls.slice(1)) {
    assert.equal(data.callbackURL, korean);
    assert.equal(data.newUserCallbackURL, korean);
    assert.equal(data.errorCallbackURL, korean + '&returnTo=' + encodeURIComponent(korean));
  }
  choose(english);
  assert.deepEqual(history, [korean, english]);
  assert.equal(headline.textContent, 'Your travel account');
  assert.doesNotMatch(history.join(' '), /reader|returnTo|token/);
});

test('all account messages preserve their required values and the confirmation phrase', () => {
  for (const [key, row] of Object.entries(accountRows)) {
    const variables = (s: string) => s.match(/\{\w+\}/g)?.sort() ?? [];
    assert.equal(row.length, 1 + TRANSLATED_LOCALES.length, key);
    for (const text of row) {
      assert.ok(text.trim(), key);
      assert.deepEqual(variables(text), variables(row[0]), key);
    }
  }
  for (const text of accountRows.typeDelete) assert.ok(text.includes('DELETE MY ACCOUNT'));
});

test('the public script contains no account text from a requested return or identity', async () => {
  const url = '/api/community-client.js?account=1';
  const a = await render(url);
  const b = await render(url + '&returnTo=NEVER-COPY&email=NEVER-COPY');
  assert.equal(a, b);
  assert.ok(a.includes('일정 삭제'));
  assert.ok(!a.includes('NEVER-COPY'));
  assert.ok(!(await render('/api/community-client.js')).includes('일정 삭제'));
});
