import { validTripDate } from './itinerary';
import { leaveByLink } from './leave-by-campaign';

export type LeaveMode = 'flight' | 'ride';
export type LeaveInput = {
  mode: LeaveMode;
  date: string;
  time: string;
  terminal: string;
  lead: string;
  journey: string;
  spare: string;
};

export type LeavePlan = {
  terminal: 'T1' | 'T2' | null;
  lead: number;
  journey: number;
  spare: number;
  total: number;
  leave: string;
  checkpoint: string;
  departure: string;
};

export type LeaveError = { field: keyof LeaveInput; message: string };
export const GROUP_URL = leaveByLink('shared');
export const CALCULATOR_URL = GROUP_URL.split('?')[0];

export function exampleTrip(mode: LeaveMode, date: string): LeaveInput {
  return mode === 'flight'
    ? { mode, date, time: '21:00', terminal: 'T1', lead: '180', journey: '80', spare: '20' }
    : { mode, date, time: '00:50', terminal: '', lead: '', journey: '25', spare: '10' };
}

const minute = 60_000;
const kstOffsetMs = 9 * 60 * minute;

function koreanClock(ms: number) {
  return new Date(ms + kstOffsetMs).toISOString().slice(0, 16).replace('T', ' ');
}

export function koreaDate(ms: number) {
  return koreanClock(ms).slice(0, 10);
}

function instant(stamp: string) {
  return Date.parse(stamp.replace(' ', 'T') + ':00+09:00');
}

function minutes(raw: string, minimum: number) {
  const value = Number(raw);
  return /^\d+$/.test(raw) && value >= minimum && value <= 1440 ? value : null;
}

export function calculateLeaveBy(input: LeaveInput): { plan: LeavePlan } | LeaveError {
  if (!validTripDate(input.date))
    return { field: 'date', message: 'Choose a valid date in Korea between 2000 and 2100.' };
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time))
    return { field: 'time', message: 'Enter the departure time in Korea, from 00:00 to 23:59.' };
  const terminal = input.mode === 'flight' ? input.terminal : null;
  if (terminal !== null && terminal !== 'T1' && terminal !== 'T2')
    return { field: 'terminal', message: 'Check your flight and select Terminal 1 or Terminal 2.' };
  const lead = terminal ? minutes(input.lead, 1) : 0;
  if (lead === null)
    return { field: 'lead', message: 'Enter 1 to 1,440 whole minutes for time at the airport.' };
  const journey = minutes(input.journey, 1);
  if (journey === null)
    return { field: 'journey', message: 'Enter 1 to 1,440 whole minutes for the journey.' };
  const spare = minutes(input.spare, 0);
  if (spare === null)
    return { field: 'spare', message: 'Enter 0 to 1,440 whole minutes of spare time.' };
  const total = lead + journey + spare;
  if (total > 1440)
    return {
      field: lead + journey > 1440 ? 'journey' : 'spare',
      message: 'The times add up to more than 24 hours. Check that each value is in minutes.',
    };
  const departure = input.date + ' ' + input.time;
  const at = instant(departure);
  return {
    plan: {
      terminal,
      lead,
      journey,
      spare,
      total,
      departure,
      leave: koreanClock(at - total * minute),
      checkpoint: koreanClock(at - (terminal ? lead : spare) * minute),
    },
  };
}

export function timingStatus(plan: LeavePlan, now: number) {
  if (now >= instant(plan.departure)) return 'past';
  if (now > instant(plan.leave)) return 'late';
  return 'upcoming';
}

export type TimingStatus = ReturnType<typeof timingStatus>;

export function leaveByLabels(plan: LeavePlan, status: TimingStatus) {
  const warnings = {
    past: 'Departure time has passed.',
    late: 'Leave time has passed.',
    upcoming: '',
  };
  return {
    checkpoint: plan.terminal ? 'Reach ' + plan.terminal + ' by' : 'Be at your stop by',
    departure: plan.terminal ? 'Flight' : 'Board at your stop',
    allowances:
      `${plan.journey} min travel + ${plan.spare} min spare` +
      (plan.terminal ? ` + ${plan.lead} min at the airport` : ''),
    warning: warnings[status],
  };
}

export function groupText(plan: LeavePlan, example: boolean, status: TimingStatus) {
  const labels = leaveByLabels(plan, status);
  const destination = plan.terminal ? 'Incheon ' + plan.terminal : 'Last ride';
  return [
    (example ? 'Example · ' : '') + destination,
    labels.warning,
    `Leave by ${plan.leave} KST`,
    `${labels.checkpoint} ${plan.checkpoint} KST`,
    `${labels.departure} · ${plan.departure} KST`,
    labels.allowances,
    plan.terminal
      ? 'Check your terminal and bag-drop deadline with the airline.'
      : 'Check the stop, direction and every connection before leaving.',
    'Open the calculator to plan your own trip',
    GROUP_URL,
  ]
    .filter(Boolean)
    .join('\n');
}
