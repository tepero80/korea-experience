import assert from 'node:assert/strict';
import test from 'node:test';
import { fieldLanding } from '../lib/field-campaign';
import { socialLanding } from '../lib/analytics-policy';

test('only a matching public post, channel and destination can identify a field session', () => {
  const path = '/blog/ktx-vs-srt-high-speed-train-comparison-and-booking';
  const query =
    '?utm_source=pinterest&utm_medium=social&utm_campaign=ke_field&utm_content=station-check';
  assert.deepEqual(fieldLanding(path, query + '&other=PRIVATE'), {
    campaign_source: 'pinterest',
    campaign_medium: 'social',
    campaign_name: 'ke_field',
    campaign_content: 'station-check',
  });
  assert.equal(socialLanding(query, 'station-check'), undefined);
  for (const wrong of ['/account', '/', path + '-extra', '/ja' + path, '/tools/leave-by'])
    assert.equal(fieldLanding(wrong, query), undefined);
  for (const [key, value] of new URLSearchParams(query)) {
    const params = new URLSearchParams(query);
    params.append(key, value);
    assert.equal(fieldLanding(path, params.toString()), undefined);
    params.set(key, 'PRIVATE');
    assert.equal(fieldLanding(path, params.toString()), undefined);
    params.delete(key);
    assert.equal(fieldLanding(path, params.toString()), undefined);
  }
});

test('the same tea guide has two independent source and post pairs', () => {
  const path = '/blog/winter-food-and-tea-walk-insadong-seoul';
  const prefix = '?utm_medium=social&utm_campaign=ke_field&';
  for (const [source, id] of [
    ['pinterest', 'hot-drink'],
    ['instagram', 'tea-order'],
  ]) {
    const query = prefix + 'utm_source=' + source + '&utm_content=' + id;
    assert.equal(fieldLanding(path, query)?.campaign_content, id);
    assert.equal(fieldLanding(path, query.replace(source, 'threads')), undefined);
  }
});
