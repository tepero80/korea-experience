import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeDiscovery } from '../scripts/reporting/discovery';

const name = 'GA4 public events';
const row = (event: string, path: string, count: string) => ({
  dimensionValues: ['koreaexperience.com', event, path].map((value) => ({ value })),
  metricValues: [{ value: count }],
});

test('discovery totals aggregate event counts across article paths and keep missing rows unknown', () => {
  const result = summarizeDiscovery({
    name,
    status: 'observed',
    data: {
      rows: [
        row('home_first_trip', '/', '5'),
        row('home_first_trip', '/ko', '2'),
        row('home_first_trip', '/zh-hant/', '3'),
        row('guide_destination', '/blog/a', '3'),
        row('guide_destination', '/blog/b/', '2'),
        row('guide_destination', '/ja/blog/a', '4'),
        row('guide_destination', '/zh-hans/blog/b/', '1'),
        row('page_view', '/', '100'),
      ],
    },
  });
  assert.equal(result.status, 'observed');
  assert.equal(result.clicks.home_first_trip, 10);
  assert.equal(result.clicks.guide_destination, 10);
  assert.equal(result.clicks.home_destinations, null);
  assert.equal(result.clicks.page_view, undefined);
});

test('discovery totals preserve provider limitations and unexpected rows', () => {
  const noAccess = summarizeDiscovery({ name, status: 'unavailable', httpStatus: 401 });
  assert.equal(noAccess.status, 'unavailable');
  assert.ok(Object.values(noAccess.clicks).every((value) => value === null));
  const invalid = summarizeDiscovery({
    name,
    status: 'observed',
    data: {
      rows: [
        row('home_first_trip', '/blog/a', '5'),
        row('home_first_trip', '', '2'),
        row('home_first_trip', '/ko/community/account', '3'),
        row('home_first_trip', '/ja//', '1'),
        row('guide_destination', '/blog/a', 'bad'),
        row('guide_destination', '/fr/blog/a', '2'),
        row('guide_destination', '/ko/blog/a?token=private', '1'),
        row('guide_destination', '/vi/blog/category/food-dining', '3'),
      ],
    },
  });
  assert.equal(invalid.status, 'partial');
  assert.equal(invalid.clicks.home_first_trip, null);
  assert.equal(invalid.clicks.guide_destination, null);

  for (const failure of [
    { truncated: true },
    { data: { metadata: { subjectToThresholding: true } } },
    { data: { metadata: { dataLossFromOtherRow: true } } },
    { data: { metadata: { samplingMetadatas: [{}] } } },
  ]) {
    assert.equal(summarizeDiscovery({ name, status: 'observed', ...failure }).status, 'partial');
  }
});

test('calculator entry clicks belong to the directory, home or guide that showed the link', () => {
  const rows = [
    row('directory_leave_by', '/tools', '3'),
    row('directory_leave_by', '/ko/tools', '4'),
    row('guide_leave_by', '/blog/a', '5'),
    row('home_leave_by', '/', '2'),
  ];
  const overall = summarizeDiscovery({ name, status: 'observed', data: { rows } });
  assert.equal(overall.status, 'observed');
  assert.equal(overall.clicks.directory_leave_by, 7);
  assert.equal(overall.clicks.guide_leave_by, 5);
  assert.equal(overall.clicks.home_leave_by, 2);
  const wrong = summarizeDiscovery({
    name,
    status: 'observed',
    data: { rows: [row('directory_leave_by', '/blog/a', '9')] },
  });
  assert.equal(wrong.status, 'partial');
  assert.equal(wrong.clicks.directory_leave_by, null);
});
