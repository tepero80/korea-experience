export const periodStart = '2026-12-28';
export const periodEnd = '2027-01-28';
export const visitorGoal = 1_000_000;
export const milestones = [
  [periodStart, 8, 'Verify tagged arrivals, play starts and the public links.'],
  ['2027-01-04', 110, 'Test a different hook and landing if viewers do not start.'],
  ['2027-01-11', 1_571, 'Repeat the challenges with verified arrivals and completions.'],
  ['2027-01-18', 22_425, 'Compare invitations opened against joins and test the weakest step.'],
  ['2027-01-25', 320_053, 'Prioritize channels with verified engaged arrivals.'],
  [periodEnd, visitorGoal, 'Review the first crossing, peak, missing dates and final week.'],
] as const;

export function campaignDay(date: string) {
  return (Date.parse(date) - Date.parse(periodStart)) / 86_400_000 + 1;
}

export const totalDays = campaignDay(periodEnd);

export const plannedMultiplier = (visitorGoal / milestones[0][1]) ** (1 / (totalDays - 1));
export function paceTarget(day: string) {
  const n = campaignDay(day);
  if (!Number.isInteger(n) || n < 1 || n > totalDays) return null;
  for (let i = 1; i < milestones.length; i++) {
    const [left, from] = milestones[i - 1],
      [right, to] = milestones[i];
    if (n <= campaignDay(right)) {
      const offset = (n - campaignDay(left)) / (campaignDay(right) - campaignDay(left));
      return Math.round(from * Math.pow(to / from, offset));
    }
  }
  return null;
}
