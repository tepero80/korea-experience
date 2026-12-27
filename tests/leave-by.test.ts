import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateLeaveBy,
  exampleTrip,
  groupText,
  koreaDate,
  timingStatus,
  type LeaveInput,
} from '../lib/leave-by';

const flight = exampleTrip('flight', '2027-01-01');
const ride = exampleTrip('ride', '2027-01-01');

function planned(input: LeaveInput) {
  const result = calculateLeaveBy(input);
  assert.ok('plan' in result);
  return result.plan;
}

test('21:00 flight allows 180 minutes at the correct terminal, 80 to get there and 20 spare', () => {
  const plan = planned(flight);
  assert.equal(plan.leave, '2027-01-01 16:20');
  assert.equal(plan.checkpoint, '2027-01-01 18:00');
  assert.equal(plan.departure, '2027-01-01 21:00');
  assert.equal(plan.total, 280);
  assert.equal(plan.terminal, 'T1');
  const earlier = planned({ ...flight, terminal: 'T2', spare: '35' });
  assert.equal(earlier.leave, '2027-01-01 16:05');
  assert.equal(earlier.terminal, 'T2');
  assert.equal(earlier.checkpoint, plan.checkpoint);
});

test('last ride works back from boarding at the traveler’s stop, ignoring flight fields', () => {
  const plan = planned({ ...ride, terminal: 'T2', lead: '180' });
  assert.equal(plan.leave, '2027-01-01 00:15');
  assert.equal(plan.checkpoint, '2027-01-01 00:40');
  assert.equal(plan.departure, '2027-01-01 00:50');
  assert.equal(plan.total, 35);
  assert.equal(plan.terminal, null);
  assert.equal(plan.lead, 0);
  assert.equal(planned({ ...ride, spare: '0' }).leave, '2027-01-01 00:25');
});

test('uses the Korean calendar across New Year, leap day and month boundaries', () => {
  assert.equal(koreaDate(Date.parse('2026-12-31T14:59Z')), '2026-12-31');
  assert.equal(koreaDate(Date.parse('2026-12-31T15:00Z')), '2027-01-01');
  const midnight = planned({ ...ride, time: '00:10' });
  assert.equal(midnight.leave, '2026-12-31 23:35');
  assert.equal(midnight.checkpoint, '2027-01-01 00:00');
  assert.equal(planned({ ...ride, time: '00:35' }).leave, '2027-01-01 00:00');
  for (const [date, previous] of [
    ['2028-03-01', '2028-02-29'],
    ['2027-03-01', '2027-02-28'],
    ['2027-05-01', '2027-04-30'],
  ]) {
    const plan = planned({ ...flight, date, time: '00:10' });
    assert.equal(plan.leave, previous + ' 19:30');
    assert.equal(plan.checkpoint, previous + ' 21:10');
  }
});

test('invalid dates, clocks, terminals and minute allowances point to the field to fix', () => {
  const invalid: Partial<Record<keyof LeaveInput, string[]>> = {
    date: ['', '2027-2-01', '2027-02-29', '2028-04-31', '2028-13-01'],
    time: ['', '24:00', '00:60', '9:05', '15:01:01'],
    terminal: ['', 'T3'],
    journey: ['', '0', '-2', '2.5', '1e2', '1441'],
    lead: ['', '0', '-2', '2.5', '1e2', '1441'],
    spare: ['', '-2', '0.5', 'NaN', ' 10', '1441'],
  };
  for (const [field, values] of Object.entries(invalid)) {
    for (const value of values) {
      const result = calculateLeaveBy({ ...flight, [field]: value });
      assert.ok('field' in result && result.field === field, `${field} = ${value}`);
    }
  }
  assert.equal(planned({ ...ride, journey: '1430' }).total, 1440);
  assert.ok('field' in calculateLeaveBy({ ...ride, journey: '1431' }));
  assert.ok('field' in calculateLeaveBy({ ...flight, lead: '1400' }));
});

test('identifies missed leave times and missed departures on the Seoul clock', () => {
  const plan = planned({ ...ride, time: '00:10' });
  assert.equal(timingStatus(plan, Date.parse('2026-12-31T14:34:59Z')), 'upcoming');
  assert.equal(timingStatus(plan, Date.parse('2026-12-31T14:36:00Z')), 'late');
  assert.equal(timingStatus(plan, Date.parse('2026-12-31T15:10:00Z')), 'past');
});

test('group text labels examples, dates each time and shares only a constant empty calculator URL', () => {
  const text = groupText(planned({ ...ride, time: '00:10' }), false, 'upcoming');
  assert.match(text, /2026-12-31 23:35 KST/);
  assert.match(text, /2027-01-01 00:00 KST/);
  assert.match(text, /2027-01-01 00:10 KST/);
  assert.match(text, /at your stop/i);
  assert.doesNotMatch(text, /terminal|airport|example/i);
  const sample = groupText(planned(flight), true, 'upcoming');
  assert.match(sample, /example/i);
  assert.match(sample, /Incheon T1/);
  assert.match(groupText(planned(ride), false, 'past'), /passed/i);
  for (const message of [text, sample]) {
    assert.deepEqual(message.match(/https?:\/\/\S+/g), [
      'https://koreaexperience.com/tools/leave-by?utm_source=shared&utm_medium=referral&utm_campaign=leave_by&utm_content=group_card',
    ]);
  }
});
