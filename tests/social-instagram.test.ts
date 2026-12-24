import assert from 'node:assert/strict';
import test from 'node:test';
import { instagramGuides } from '../lib/social-instagram';

test('Instagram guides open at 20:00 KST and stay visible through the expiry day', () => {
  const card = { day: '2026-12-29', expires: '2027-01-01' };
  const guides = (instant: string) => instagramGuides([card], Date.parse(instant));
  const opens = Date.parse('2026-12-29T11:00:00Z');
  const closes = Date.parse('2027-01-01T15:00:00Z');
  assert.deepEqual(guides('2026-12-29T10:59:59.999Z'), { active: [], nextChange: opens });
  assert.deepEqual(guides('2026-12-29T11:00:00Z'), { active: [card], nextChange: closes });
  assert.deepEqual(guides('2027-01-01T14:59:59.999Z'), { active: [card], nextChange: closes });
  assert.deepEqual(guides('2027-01-01T15:00:00Z'), { active: [], nextChange: Infinity });
});
