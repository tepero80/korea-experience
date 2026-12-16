import test from 'node:test';
import assert from 'node:assert/strict';
import { getDestinations } from '../lib/destinations';
import { shareCardUrl } from '../lib/share-card-url';
import { findTrip, readTripFinderShare, tripFinderShareUrl } from '../lib/trip-finder';

test('interest, area and pace choose a specific outing in a published destination', () => {
  const destinations = getDestinations().filter((destination) => destination.indexable);
  for (const [interest, area, single, walk] of [
    ['food', 'capital', 'seoul', 'suwon'],
    ['food', 'beyond', 'daejeon', 'sokcho'],
    ['history', 'capital', 'seoul', 'suwon'],
    ['history', 'beyond', 'iksan', 'gyeongju'],
    ['water', 'capital', 'suwon', 'incheon'],
    ['water', 'beyond', 'busan', 'gangneung'],
  ] as const) {
    for (const pace of ['single', 'walk'] as const) {
      const input = { interest, area, pace };
      const { guide } = findTrip(input);
      const destination = destinations.find((d) => d.id === (pace === 'single' ? single : walk));
      const post = destination?.posts.find((p) => p.slug === guide);
      assert.ok(post?.editorial?.placeIds.length, `${guide} needs a map and a stop to save`);
      assert.deepEqual(readTripFinderShare(new URL(tripFinderShareUrl(input)).search), input);
    }
  }
  assert.equal(
    findTrip({ interest: 'food', area: 'capital', pace: 'single' }).guide,
    'gwangjang-market-complete-food-guide',
  );
});

test('a concert plan follows the ticket venue and the chosen way home', () => {
  for (const [venue, slug, arrival, transit] of [
    ['kspo', 'kspo-dome-olympic-park-station-concert-route', /Olympic Park/, /transfer/],
    ['gocheok', 'gocheok-sky-dome-concert-arrival-and-return', /Guil/, /train/],
    ['inspire', 'inspire-arena-event-shuttle-and-airport-return', /shuttle/, /drop-off/],
  ] as const) {
    const input = { interest: 'concert', venue, return: 'transit' } as const;
    const route = findTrip(input);
    const ride = findTrip({ ...input, return: 'ride' });
    assert.equal(route.guide, slug);
    assert.ok(route.kind === 'concert' && ride.kind === 'concert');
    assert.match(route.arrival, arrival);
    assert.match(route.home, transit);
    assert.match(ride.home, /pickup/);
  }
});

test('shared trips and QR codes reopen only public choices and omit other URL data', () => {
  const input = { interest: 'concert', venue: 'kspo', return: 'transit' } as const;
  const url =
    'https://koreaexperience.com/tools/trip-finder?v=1&interest=concert&venue=kspo&return=transit';
  const extra = { ...input, note: 'PRIVATE', area: 'capital' };
  assert.equal(tripFinderShareUrl(extra), url);
  assert.throws(() => tripFinderShareUrl({ ...input, venue: 'PRIVATE' as 'kspo' }));
  assert.equal(shareCardUrl(url + '&note=PRIVATE#account-plan=PRIVATE'), url);
  assert.deepEqual(readTripFinderShare(new URL(url).search), input);
  assert.equal(readTripFinderShare('?utm_medium=social'), null);
  for (const query of [
    '?v=2&interest=food&area=capital&pace=single',
    '?v=1&interest=unknown&area=capital&pace=single',
    '?v=1&interest=food&area=unknown&pace=single',
    '?v=1&interest=water&area=beyond',
    '?v=1&interest=concert&venue=constructor&return=transit',
    '?v=1&interest=concert&venue=inspire&return=PRIVATE',
  ])
    assert.throws(() => readTripFinderShare(query));
});

test('switching editions preserves the chosen venue, destination and personalized instructions', () => {
  const concert = { interest: 'concert', venue: 'kspo', return: 'transit' } as const;
  const korean = findTrip(concert, 'ko');
  assert.equal(korean.guide, findTrip(concert).guide);
  assert.ok(korean.kind === 'concert' && korean.arrival.includes('올림픽공원역 3번 출구') && korean.home.includes('환승'));
  const walk = { interest: 'water', area: 'beyond', pace: 'walk' } as const;
  assert.equal(findTrip(walk, 'ja').guide, findTrip(walk).guide);
  assert.equal(findTrip(walk, 'ja').style, '水辺のウォーキング');
});
