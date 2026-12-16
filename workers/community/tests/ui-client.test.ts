import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { clientScript } from '../src/ui-client';

// Execute the shipped plain-JS handlers. Type checking the containing template does not
// detect a variable scoped inside initialize() but used by the email submit listener.
const english = '/community/account';
const korean = '/community/account?lang=ko';
for (const [destination, switchLanguage] of [
  [undefined, false],
  [korean, false],
  ['/blog/airport-limousine-bus-vs-arex-express-train#discussion', true],
  ['/ja/tools/itinerary', true],
] as const) {
  test(`Google and email keep the safe return and retry destination: ${destination || 'account'}`, async () => {
    let submit: (event: { preventDefault(): void }) => Promise<void>;
    const status = { textContent: '' };
    const button = { disabled: true };
    const google = { disabled: true, onclick: async () => {} };
    const paths: string[] = [];
    let currentPath = switchLanguage ? english : destination || english;
    const makeHeader = (accountPath: string) => ({
      dataset: { accountPath },
      addEventListener() {},
      querySelector: () => ({ focus() {} }),
      replaceWith(next: { dataset: { accountPath: string } }) {
        currentPath = next.dataset.accountPath;
      },
    });
    const header = makeHeader(currentPath);
    const template = { content: { firstElementChild: makeHeader(korean), append() {} } };
    let click: ((event: unknown) => void) | undefined;
    const calls: { path: string; body?: Record<string, unknown> }[] = [];
    const form = {
      dataset: { action: 'email' },
      querySelector: (selector: string) => (selector === '[role=status]' ? status : button),
      addEventListener: (_name: string, handler: typeof submit) => {
        submit = handler;
      },
    };
    const context = {
      document: {
        getElementById: (id: string) =>
          id === 'login-panel'
            ? { dataset: { returnTo: destination } }
            : id === 'google-login'
              ? google
              : id === 'reader-header'
                ? header
                : id === 'login-status'
                  ? status
                  : null,
        addEventListener: (name: string, handler: typeof click) => {
          if (name === 'click') click = handler;
        },
        querySelector: () => button,
        querySelectorAll: (selector: string) =>
          selector === 'form[data-action]'
            ? [form]
            : selector === 'template[data-account-language]' && switchLanguage
              ? [template]
              : [],
      },
      window: {},
      history: { replaceState: (_state: unknown, _title: string, url: string) => paths.push(url) },
      location: { search: '?error=expired&token=PRIVATE', assign() {} },
      URL,
      URLSearchParams,
      setInterval: () => 0,
      clearInterval: () => {},
      FormData: class {
        *[Symbol.iterator]() {
          yield ['email', 'owner@example.invalid'];
        }
      },
      fetch: async (path: string, options: { body?: string }) => {
        calls.push({ path, body: options.body ? JSON.parse(options.body) : undefined });
        return {
          ok: path !== '/api/me',
          json: async () =>
            path === '/api/config'
              ? { email: true, google: true }
              : path === '/api/me'
                ? { error: 'signed out' }
                : { url: 'https://provider.invalid/' },
        };
      },
    };
    vm.runInNewContext(clientScript, context);
    await new Promise<void>((resolve) => setImmediate(resolve));
    if (switchLanguage) {
      let prevented = false;
      click?.({
        button: 0,
        target: { closest: () => ({ getAttribute: () => korean }) },
        preventDefault() {
          prevented = true;
        },
      });
      assert.equal(prevented, true, 'language selection keeps the current sign-in panel');
      assert.deepEqual(paths, [korean]);
      assert.equal(currentPath, korean);
    }
    await submit!({ preventDefault() {} });
    assert.match(status.textContent, /check your email/);
    assert.equal(button.disabled, false);
    await google.onclick();
    const expected = destination || english;
    for (const method of ['magic-link', 'social']) {
      const sent = calls.find((call) => call.path === '/api/auth/sign-in/' + method);
      assert.ok(sent, status.textContent);
      assert.equal(sent.body?.callbackURL, expected);
      assert.equal(sent.body?.newUserCallbackURL, expected);
      assert.equal(
        sent.body?.errorCallbackURL,
        (destination ? korean + '&' : english + '?') + 'returnTo=' + encodeURIComponent(expected),
      );
    }
  });
}

test('account changes notify other tabs and return to the selected saved guides', async () => {
  const button = { onclick: async () => {} };
  const visits: string[] = [];
  const writes: string[][] = [];
  const messages: unknown[] = [];
  let reject = false;
  let submit: (event: { preventDefault(): void }) => Promise<void>;
  const form = {
    dataset: { action: 'delete-account' },
    querySelector: () => ({}),
    addEventListener: (_name: string, handler: typeof submit) => {
      submit = handler;
    },
  };
  vm.runInNewContext(clientScript, {
    document: {
      getElementById: (id: string) =>
        id === 'sign-out' ? button : id === 'reader-saved' ? { pathname: '/ko/saved' } : null,
      querySelector: () => null,
      querySelectorAll: (selector: string) => (selector === 'form[data-action]' ? [form] : []),
    },
    window: {},
    localStorage: {
      setItem(key: string, value: string) {
        if (writes.length === 2) throw Error('storage unavailable');
        writes.push([key, value]);
      },
    },
    BroadcastChannel: class {
      constructor(readonly name: string) {}
      postMessage(data: unknown) {
        messages.push([this.name, data]);
      }
      close() {}
    },
    FormData: class {
      *[Symbol.iterator]() {}
    },
    location: { search: '?lang=ko&token=PRIVATE', assign: (target: string) => visits.push(target) },
    URLSearchParams,
    setInterval: () => 0,
    clearInterval: () => {},
    fetch: async () => ({ ok: !reject, json: async () => ({ name: 'Private fixture' }) }),
  });
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(writes.length, 1);
  reject = true;
  await button.onclick();
  await submit!({ preventDefault() {} });
  assert.equal(writes.length, 1);
  assert.deepEqual(visits, []);
  reject = false;
  await button.onclick();
  assert.equal(writes.length, 2);
  for (const [key, value] of writes) {
    assert.equal(key, 'ke-account-change');
    assert.match(value, /^\d+$/);
  }
  await submit!({ preventDefault() {} });
  assert.deepEqual(messages, [['ke-account-change', null]]);
  assert.deepEqual(visits, ['/ko/saved', '/ko/saved']);
});
