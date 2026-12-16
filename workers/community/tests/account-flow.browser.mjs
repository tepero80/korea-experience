import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';

const require = createRequire(import.meta.url);
const { app } = require('../src/index.tsx');
const { accountCopy } = require('../src/account-copy.ts');
const { accountPath, LANGUAGES, EDITION_ORDER } = require('../../../lib/i18n.ts');
const { accountPlanData } = require('../../../lib/itinerary.ts');
const site = 'https://private-reader.invalid';
const env = {
  SITE_URL: site,
  COMMUNITY_ENABLED: 'true',
  BETTER_AUTH_SECRET: 'offline-only-browser-session-fixture-value',
};
const first = 'a'.repeat(64),
  second = 'b'.repeat(64);
const example = {
  id: 'example-plan',
  title: 'Private fixture title',
  data: JSON.stringify({ notes: 'Original private notes', items: [] }),
};
const entry = {
  id: 'test-post',
  body: 'A private pending contribution',
  title: 'Member question',
  kind: 'question',
  status: 'pending',
};
let browser;
before(async () => {
  browser = await chromium.launch();
});
after(async () => {
  await browser.close();
});

function gate() {
  let release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  return { pending, release };
}

// All responses are fixtures, including account and verification controls.
// No browser request is allowed to leave this isolated context.
async function setup(t, { member = true, locale = 'en', error = '', slowWidget = false } = {}) {
  const ctx = await browser.newContext({
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
    viewport: { width: 390, height: 844 },
  });
  const state = {
    tag: member ? first : null,
    planList: [example],
    requests: [],
    calls: [],
    errors: [],
    reads: 0,
    lookup: null,
    reply: null,
    planRead: null,
  };
  const page = await ctx.newPage();
  page.setDefaultTimeout(3500);
  page.on('pageerror', (e) => state.errors.push(e.message));
  t.after(async () => {
    await ctx.close();
    assert.deepEqual(state.errors, []);
  });
  await ctx.route('**/*', async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname;
    if (url.origin !== site) return route.abort();
    if (
      req.method() === 'GET' &&
      ['/community/account', '/api/community-client.js', '/api/community.css'].includes(path)
    ) {
      const r = await app.request(url.href, {}, env);
      return route.fulfill({
        headers: Object.fromEntries(r.headers),
        body: await r.text(),
        status: r.status,
      });
    }
    if (!path.startsWith('/api/')) return route.abort();
    const method = req.method();
    const expected = req.headers()['x-account-session'];
    state.calls.push({ method, path, expected });
    const tag = state.tag;
    if (path === '/api/config')
      return route.fulfill({
        json: { google: true, email: true, turnstileSiteKey: 'local-simulation' },
      });
    if (path === '/api/me' && method === 'GET') {
      state.reads++;
      if (state.lookup) await state.lookup(tag);
      if (!tag) return route.fulfill({ status: 401, json: {} });
      return route.fulfill({
        headers: { 'X-Account-Session': tag },
        json: { name: tag === first ? 'Original member' : 'Second member', admin: true },
      });
    }
    const payload = method === 'GET' ? null : req.postDataJSON();
    if (method !== 'GET') state.requests.push({ path, method, expected, payload });
    if (expected && expected !== tag)
      return route.fulfill({ status: 409, json: { code: 'ACCOUNT_SESSION_CHANGED' } });
    if (path === '/api/plans' && method === 'GET') {
      const items = state.planList.slice();
      if (state.planRead) {
        const reply = await state.planRead();
        if (reply) return route.fulfill(reply);
      }
      return route.fulfill({ json: { items } });
    }
    if (path === '/api/my-contributions' && method === 'GET')
      return route.fulfill({ json: { items: [entry] } });
    if (method !== 'GET' && state.reply)
      return route.fulfill(await state.reply({ method, path, payload }));
    return route.fulfill({ status: 400, json: { error: 'rejected fixture' } });
  });
  await page.addInitScript((late) => {
    window.mounted = [];
    window.installCheck = () => {
      window.turnstile = {
        render(box, opts) {
          const id = window.mounted.length;
          if (window.failFirst && box.closest('details')) {
            window.failFirst = false;
            throw Error('fixture render unavailable');
          }
          window.mounted.push({ opts, box, active: true });
          queueMicrotask(() => opts.callback('single-use-fixture'));
          return id;
        },
        reset(id) {
          window.mounted[id].active = false;
        },
        remove(id) {
          window.mounted[id].active = false;
        },
        getResponse(id) {
          return window.mounted[id]?.active ? 'single-use-fixture' : '';
        },
      };
    };
    if (!late) window.installCheck();
  }, slowWidget);
  const url = new URL(accountPath(locale), site);
  if (error) url.searchParams.set('error', error);
  await page.goto(url.href);
  if (member) await page.locator('form[data-action=profile] input').waitFor();
  else await page.locator('#google-login:enabled').waitFor();
  const select = async (next) => {
    const menu = page.locator('#reader-header .account-language');
    await menu.locator('summary').press('Enter');
    await menu.locator('li[lang="' + LANGUAGES[next].tag + '"] a').press('Enter');
    await page.waitForFunction((tag) => document.documentElement.lang === tag, LANGUAGES[next].tag);
  };
  const notice = page.locator('#account-session-message');
  return { ctx, page, state, select, notice };
}

test('a tab keeps edits for the same session and clears both views on a new session', async (t) => {
  const { ctx, state, page, select, notice } = await setup(t);
  const other = await ctx.newPage();
  await other.goto(site + '/community/account');
  const plan = page.locator('form[data-action=plan] textarea');
  await plan.fill('Private text in progress');
  const confirm = page.locator('input[name=confirm]');
  await confirm.fill('DELETE MY ACCOUNT');
  await select('ko');
  const previous = state.reads;
  const checked = page.waitForResponse((r) => r.url().endsWith('/api/me'));
  await other.evaluate(() => localStorage.setItem('ke-account-change', 'same'));
  await checked;
  await page.waitForFunction(
    () => !document.querySelector('form[data-action=profile]').closest('section').hidden,
  );
  assert(state.reads > previous);
  assert.equal(await plan.inputValue(), 'Private text in progress');
  assert.equal(await confirm.inputValue(), 'DELETE MY ACCOUNT');
  assert.equal(await page.locator('#member-status i').count(), 0);
  const keys = state.calls.filter(
    (x) => x.path === '/api/my-contributions' || x.path === '/api/plans',
  );
  assert(keys.length >= 2 && keys.every((x) => x.expected === first));
  assert.equal(
    await page.evaluate(() => Object.values(localStorage).join(' ').includes('aaa')),
    false,
  );
  assert(!page.url().includes(first));
  state.tag = second;
  await other.evaluate(() => localStorage.setItem('ke-account-change', 'changed'));
  await notice.filter({ hasText: accountCopy('ko')('sessionChanged') }).waitFor();
  assert(
    !/Original member|Private fixture title|Original private notes/.test(
      await page.locator('body').textContent(),
    ),
  );
  assert.equal(
    await page.locator('[data-member-only] input, [data-member-only] textarea').count(),
    0,
  );
  assert.equal(state.requests.length, 0);
});

test('a silent session replacement cannot use a retained confirmation and old replies are ignored', async (t) => {
  const { page, state, select, notice } = await setup(t);
  const hold = gate(),
    started = gate();
  state.planRead = async () => {
    started.release();
    await hold.pending;
  };
  state.reply = async () => ({ json: { ok: true } });
  const plan = page.locator('form[data-action=plan]');
  await plan.locator('input').fill('Unsynced example');
  await plan.locator('textarea').fill('Notes from the first account');
  await plan.locator('button').click();
  await started.pending;
  await select('ja');
  state.tag = second;
  const del = page.locator('form[data-action=delete-account]');
  await del.locator('input[name=confirm]').fill('DELETE MY ACCOUNT');
  await del.locator('button').click();
  hold.release();
  assert.equal(state.requests.at(-1)?.expected, first);
  await notice.filter({ hasText: accountCopy('ja')('sessionChanged') }).waitFor();
  await page.waitForLoadState('networkidle');
  assert.equal(await page.locator('#my-plans article').count(), 0);
  assert(!page.url().includes('saved'));
});

test('a failed foreground session check hides private state until a safe retry', async (t) => {
  const { page, state } = await setup(t);
  const draft = page.locator('form[data-action=plan] textarea');
  await draft.fill('Keep this private');
  state.tag = 'invalid';
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  const retry = page.locator('#account-recheck');
  await retry.waitFor();
  assert.equal(await draft.isVisible(), false);
  state.tag = first;
  await retry.click();
  await draft.waitFor();
  assert.equal(await draft.inputValue(), 'Keep this private');
  const resp = page.waitForResponse((r) => r.url().endsWith('/api/me'));
  state.tag = null;
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })),
  );
  await resp;
  await page
    .locator('#account-session-message')
    .filter({ hasText: accountCopy('en')('sessionChanged') })
    .waitFor();
  assert.equal(await draft.count(), 0);
});

test('all eight displays keep the radio choice and confirmation value across language changes', async (t) => {
  const { page, state, select } = await setup(t);
  const del = page.locator('form[data-action=delete-account]');
  const confirm = del.locator('input[name=confirm]');
  let current = 'en';
  for (let i = 0; i < EDITION_ORDER.length; i++) {
    const next = EDITION_ORDER[(i + 1) % EDITION_ORDER.length];
    const remove = i % 2 === 1,
      choice = remove ? 'delete' : 'anonymize';
    const label = accountCopy(current)(remove ? 'removeAll' : 'anonymize');
    await del.getByLabel(label, { exact: true }).check();
    await confirm.fill('DELETE');
    await del.locator('button').click();
    assert.equal(state.requests.length, i);
    await confirm.fill('DELETE MY ACCOUNT');
    await select(next);
    assert.equal(state.requests.length, i);
    assert.equal(await confirm.inputValue(), 'DELETE MY ACCOUNT');
    assert(
      await del
        .getByLabel(accountCopy(next)(remove ? 'removeAll' : 'anonymize'), { exact: true })
        .isChecked(),
    );
    const response = page.waitForResponse((r) => r.url().endsWith('/api/account'));
    await del.locator('button').click();
    await response;
    assert.equal(state.requests.length, i + 1);
    assert.deepEqual(state.requests.at(-1), {
      path: '/api/account',
      method: 'DELETE',
      expected: first,
      payload: { confirm: 'DELETE MY ACCOUNT', contributions: choice },
    });
    current = next;
  }
});

for (const after of [true, false])
  test(
    'the latest plan list wins when the save refresh completes ' +
      (after ? 'after' : 'before') +
      ' deletion',
    async (t) => {
      const { page, state, select } = await setup(t);
      await page.locator('#my-plans article').waitFor();
      const holdRead = gate(),
        holdDelete = gate(),
        reading = gate(),
        deleting = gate();
      state.planRead = async () => {
        state.planRead = null;
        reading.release();
        await holdRead.pending;
      };
      state.reply = async ({ method }) => {
        if (method === 'POST') state.planList.push({ ...example, id: 'new', title: 'Later plan' });
        if (method === 'DELETE') {
          deleting.release();
          await holdDelete.pending;
          state.planList.shift();
        }
        return { json: { ok: true } };
      };
      const plan = page.locator('form[data-action=plan]');
      await plan.locator('input').fill('Later plan');
      await plan.locator('textarea').fill('Private fixture');
      await plan.locator('button').click();
      await reading.pending;
      await select('ko');
      page.removeAllListeners('dialog');
      page.on('dialog', (d) => d.accept());
      await page
        .locator('#my-plans article')
        .first()
        .getByRole('button', { name: accountCopy('ko')('deletePlan') })
        .click();
      await deleting.pending;
      if (after) {
        holdDelete.release();
        await page.locator('#my-plans article').filter({ hasText: 'Later plan' }).waitFor();
        holdRead.release();
      } else {
        holdRead.release();
        await page.locator('#my-plans article').filter({ hasText: 'Later plan' }).waitFor();
        holdDelete.release();
      }
      await page.waitForLoadState('networkidle');
      assert.equal(await page.locator('#my-plans article').count(), 1);
      assert.equal(await page.locator('#my-plans h3').innerText(), 'Later plan');
      assert.deepEqual(
        state.requests.map((r) => r.method),
        ['POST', 'DELETE'],
      );
    },
  );

test('oversized Korean notes keep their exact text and explain how to recover', async (t) => {
  const { page, state, select } = await setup(t, { locale: 'ko' });
  const plan = page.locator('form[data-action=plan]'),
    notes = plan.locator('textarea');
  const large = '길'.repeat(4000);
  await plan.locator('input').fill('메모');
  let message;
  try {
    accountPlanData({ notes: large });
  } catch (e) {
    message = e.message;
  }
  assert.match(message, /12,000/);
  state.reply = async ({ payload }) =>
    payload.data.notes.length === 4000
      ? { status: 400, json: { error: message } }
      : payload.data.notes.length === 8000
        ? { status: 413, body: 'Request too large' }
        : { status: 201, json: { ok: true } };
  for (const text of [large, large + large]) {
    await notes.fill(text);
    await plan.locator('button').click();
    await plan
      .getByRole('status')
      .filter({ hasText: accountCopy('ko')('planTooLarge') })
      .waitFor();
    assert.equal(await notes.inputValue(), text);
    await select('th');
    assert.equal(await plan.getByRole('status').innerText(), accountCopy('th')('planTooLarge'));
    await select('ko');
  }
  await notes.fill('짧은 메모');
  await plan.locator('button').click();
  await plan
    .getByRole('status')
    .filter({ hasText: accountCopy('ko')('planSaved') })
    .waitFor();
  assert.equal(state.requests.length, 3);
});

test('a successful name change stays localized and leaves later unsent text alone', async (t) => {
  const { page, state, select } = await setup(t);
  const edited = gate(),
    finish = gate();
  state.reply = async () => {
    edited.release();
    await finish.pending;
    return { json: { ok: true } };
  };
  const form = page.locator('form[data-action=profile]'),
    field = form.locator('input');
  await field.fill('  New alias  ');
  await form.locator('button').click();
  await edited.pending;
  await field.fill('Unsent change');
  finish.release();
  await form
    .getByRole('status')
    .filter({ hasText: accountCopy('en')('nameSaved') })
    .waitFor();
  await select('ko');
  assert(
    (await page.locator('#member-status').innerText()).includes(
      accountCopy('ko')('signedIn', { name: 'New alias' }),
    ),
  );
  assert.equal(await field.inputValue(), 'Unsent change');
  assert.equal(
    await page.locator('#member-status a').getAttribute('href'),
    '/community/moderation',
  );
});

test('canceled sign-in is not announced as expiry, and failed verification cannot replace Google feedback', async (t) => {
  const { page, state, select } = await setup(t, {
    member: false,
    locale: 'ko',
    slowWidget: true,
    error: 'access_denied',
  });
  assert.equal(await page.locator('#auth-notice').innerText(), accountCopy('ko')('signInFailed'));
  const waiting = gate(),
    finish = gate();
  state.reply = async () => {
    waiting.release();
    await finish.pending;
    return { status: 400, json: { error: 'fixture' } };
  };
  await page.locator('#google-login').click();
  await waiting.pending;
  await select('ja');
  const google = page.locator('#login-status');
  await page
    .locator('form[data-action=email]')
    .getByText(accountCopy('ja')('spamUnavailable'), { exact: true })
    .waitFor({ timeout: 14000 });
  assert((await google.innerText()).includes(accountCopy('ja')('opening')));
  assert((await google.innerText()).includes('한국어'));
  finish.release();
  await google.filter({ hasText: accountCopy('ja')('failed') }).waitFor();
  await page.goto(site + '/community/account?error=SIGN_IN_FAILED&error_description=PRIVATE');
  await page.locator('#auth-notice').waitFor();
  assert.equal(await page.locator('#auth-notice').innerText(), accountCopy('en')('signInFailed'));
  await page.goto(site + '/community/account?error=expired');
  await page.locator('#auth-notice').waitFor();
  assert.equal(await page.locator('#auth-notice').innerText(), accountCopy('en')('expired'));
});

test('a new email attempt requires a new verification response', async (t) => {
  const { page, state, select } = await setup(t, { member: false });
  const form = page.locator('form[data-action=email]'),
    submit = form.locator('button[type=submit]');
  state.reply = async () => ({ json: { ok: true } });
  await page.waitForFunction(() => window.mounted.length === 1);
  await form.locator('input').fill('reader@example.invalid');
  await submit.click();
  await form
    .getByRole('status')
    .filter({ hasText: accountCopy('en')('sent') })
    .waitFor();
  await select('ja');
  await submit.evaluate((n) => n.click());
  assert.equal(state.requests.length, 1);
  assert.equal(await form.getByText(accountCopy('ja')('checked')).count(), 0);
  await page.evaluate(() => {
    window.mounted[0].active = true;
    window.mounted[0].opts.callback('single-use-fixture');
  });
  const response = page.waitForResponse((r) => r.url().endsWith('sign-in/magic-link'));
  await submit.click();
  await response;
  assert.equal(state.requests.length, 2);
  assert(state.requests.every((r) => r.payload.turnstileToken === 'single-use-fixture'));
});

test('an editor opened before verification loads can recover without remounting or discarding its draft', async (t) => {
  const { page, select, state } = await setup(t, { slowWidget: true });
  const edit = page.locator('#my-contributions details');
  await edit.locator('summary').click();
  const field = edit.locator('textarea');
  await field.fill('Text to preserve during recovery');
  await page.evaluate(() => {
    window.failFirst = true;
    window.installCheck();
  });
  await edit.locator('[data-spam-retry]').waitFor();
  await select('ko');
  await edit.locator('[data-spam-retry]').click();
  await edit.getByText(accountCopy('ko')('checked')).waitFor();
  await edit.locator('summary').click();
  await edit.locator('summary').click();
  await select('id');
  assert.equal(await field.inputValue(), 'Text to preserve during recovery');
  assert.equal(
    await page.evaluate(() => window.mounted.filter((x) => x.box.closest('details')).length),
    1,
  );
  assert.equal(state.requests.length, 0);
});
