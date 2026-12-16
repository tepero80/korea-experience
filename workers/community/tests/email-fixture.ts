// Simulate a fresh local response on reset. The real scripts and service are never contacted.
export function emailFixture(form: object) {
  let issue: () => void = () => {};
  return {
    config: { google: true, email: true, turnstileSiteKey: 'fixture' },
    box: { closest: () => form, after() {} },
    createElement: () => ({ dataset: {}, setAttribute() {} }),
    turnstile: {
      render(_box: unknown, options: { callback: (v: string) => void }) {
        issue = () => options.callback('fixture');
        issue();
        return 'local-widget';
      },
      getResponse: () => 'fixture',
      reset: () => issue(),
    },
  };
}
