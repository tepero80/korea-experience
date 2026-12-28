import assert from 'node:assert/strict';
import test from 'node:test';
import { isPlaySource, playLanding, playLink, readPlayId, readMatch } from '../lib/play/campaign';
import { analyticsContext, analyticsEvent } from '../lib/analytics-policy';

test('play links only attribute allowed destinations and registered public codes', () => {
  const u = new URL(playLink('stage-01', 'tiktok', 'qr'));
  assert.equal(u.pathname, '/play');
  assert.equal(u.searchParams.get('id'), 'stage-01');
  assert.deepEqual(playLanding(u.pathname, u.search), {
    campaign_source: 'tiktok',
    campaign_medium: 'social',
    campaign_name: 'ke31',
    campaign_content: 'stage-01--qr',
  });
  for (const query of [
    u.search + '&id=life-01',
    u.search + '&utm_extra=x',
    u.search.replace('stage-01', 'stage-02'),
    u.search.replace('tiktok', 'friend'),
    u.search + '&utm_source=x',
  ])
    assert.equal(playLanding('/play', query), undefined);
  assert.equal(playLanding('/tools', u.search), undefined);
  for (const bad of [
    'name-31--qr',
    'stage-00--qr',
    'style-01--email',
    'games-01--__proto__',
    'travel-01--qr--post',
  ])
    assert.equal(isPlaySource('instagram', 'social', bad), false);
  assert.equal(readPlayId('?id=stage-01&id=stage-01'), null);
  assert.equal(readMatch('#match=stage-02.1', 'stage-01'), null);
  assert.equal(readMatch('#match=stage-01.2', 'stage-01'), 2);
  assert.equal(readMatch('#match=stage-01.2&note=name', 'stage-01'), null);
});
test('play telemetry carries an activity ID only and drops personal data', () => {
  assert.equal(
    analyticsContext('/play?id=abc#match=stage-01.1', '')?.page_location,
    'https://koreaexperience.com/play',
  );
  assert.deepEqual(
    analyticsEvent('play_complete', {
      content_id: 'life-07',
      name: 'private',
      score: 1,
      answers: [1, 2],
    }),
    { content_id: 'life-07' },
  );
  assert.equal(analyticsEvent('play_share', { content_id: 'other-description' }), null);
});
