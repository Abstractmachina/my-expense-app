import { createClimbingSample } from '@/lib/mocks/climbingSample';
import { ClimbingData, Session } from '@/lib/types/climbing';
import { applyChange, EMPTY_CLIMBING } from '@/util/climbing/changes';
import {
  createDraft,
  describeMove,
  formatDay,
  formatShortDay,
  getAverageFitness,
  getCurrentCycle,
  getCycleDays,
  getCycleEnd,
  getCycleLength,
  getDayType,
  getDrafts,
  getEarliestNextStart,
  getMinRounds,
  getMoveProblem,
  getPlanProgress,
  getStartLimits,
  isBinding,
  isInCycle,
  isMissed,
  isStartAllowed,
  isStarted,
  listCycles,
  moveDay,
  PlanDraft,
  savePlan,
} from '@/util/climbing/cycles';
import { addDays } from '@/util/hours/dates';

const TODAY = '2026-12-22';
const sample = () => createClimbingSample(TODAY);

/** Saves plans one after another into empty data. */
const planned = (drafts: PlanDraft[], today: string): ClimbingData =>
  drafts.reduce((data, draft) => applyChange(data, savePlan(data, draft, today)), EMPTY_CLIMBING);

const session = (date: string, update: Partial<Session> = {}): Session => ({
  date,
  type: 'strength',
  exercises: [],
  fitness: 3,
  comment: '',
  skillDone: null,
  finished: true,
  removed: [],
  ...update,
});

describe('cycle dates', () => {
  const cycle = { ...createDraft(undefined, '2026-11-30') };

  it('ends a cycle of 6 rounds of 9 days from 30 Nov on 22 Jan; the next starts on 30 Jan at the earliest', () => {
    expect(getCycleLength(cycle)).toBe(54);
    expect(getCycleEnd(cycle)).toBe('2027-01-22');
    expect(getEarliestNextStart(cycle)).toBe('2027-01-30');
    expect(getCycleDays(cycle)).toHaveLength(54);
    expect(isInCycle(cycle, '2027-01-22')).toBe(true);
    expect(isInCycle(cycle, '2027-01-23')).toBe(false);
  });

  it('is not thrown off by the clock change', () => {
    expect(getCycleEnd({ ...cycle, start: '2026-10-19' })).toBe('2026-12-11');
    expect(getCycleEnd({ ...cycle, start: '2027-03-20' })).toBe('2027-05-12');
  });

  it('formats days', () => {
    expect(formatDay('2026-11-30')).toBe('Mon 30 Nov');
    expect(formatShortDay('2026-11-30')).toBe('30 Nov');
  });
});

describe('planning', () => {
  it('starts the first cycle today with the default plan, and day 1 as a test', () => {
    const [draft, ...others] = getDrafts(EMPTY_CLIMBING, TODAY);
    expect(others).toEqual([]);
    expect(draft).toMatchObject({ number: 1, start: TODAY, rounds: 6, easyLastRound: true, skillFocus: 'Slopers' });
    expect(draft.roundDays).toHaveLength(9);
    // Weighted pull-ups belong to strength only.
    expect(draft.exercises.strength.map(({ name }) => name)).toContain('Weighted pull-up');
    expect(draft.exercises.power.map(({ name }) => name)).toEqual(['Limit boulders', 'Campus board']);

    const [cycle] = listCycles(planned([draft], TODAY));
    const types = getCycleDays(cycle).map((date) => cycle.planned[date]);
    expect(types.slice(0, 10)).toEqual(['test', undefined, 'power', undefined, 'strength', undefined, 'power', undefined, 'powerEndurance', 'strength']);
    expect(types.filter((type) => type === 'test')).toHaveLength(1);
  });

  it('offers the running cycle and the next, with 7 free days between them', () => {
    const drafts = getDrafts(sample(), TODAY);
    expect(drafts.map(({ number, start }) => [number, start])).toEqual([[7, '2026-11-30'], [8, '2027-01-30']]);
  });

  it('offers only the next cycle in a rest week, not before today', () => {
    expect(getDrafts(sample(), '2027-01-25').map(({ number, start }) => [number, start])).toEqual([[8, '2027-01-30']]);
    expect(getDrafts(sample(), '2027-03-10').map(({ number, start }) => [number, start])).toEqual([[8, '2027-03-10']]);
  });

  it('moves the next cycle back if the running one gets longer', () => {
    let data = sample();
    const [running, next] = getDrafts(data, TODAY);
    data = applyChange(data, savePlan(data, next, TODAY));
    data = applyChange(data, savePlan(data, { ...running, rounds: 7 }, TODAY));

    expect(getCycleEnd(data.cycles[7])).toBe('2027-01-31');
    expect(data.cycles[8].start).toBe('2027-02-08');
    expect(data.cycles[8].planned['2027-02-08']).toBe('test');
    expect(Object.keys(data.cycles[8].planned).every((date) => isInCycle(data.cycles[8], date))).toBe(true);
  });

  it('moves a new cycle back if the one before it got longer in the meantime', () => {
    let data = sample();
    const [running, next] = getDrafts(data, TODAY);
    data = applyChange(data, savePlan(data, { ...running, rounds: 7 }, TODAY));
    expect(savePlan(data, next, TODAY).cycles?.[8]?.start).toBe('2027-02-08');
  });

  it('changes only today and later, and keeps what is started', () => {
    const data = sample();
    const [running] = getDrafts(data, TODAY);
    const change = savePlan(data, { ...running, roundDays: Array(9).fill('free') }, TODAY);
    const before = data.cycles[7].planned;
    const after = change.cycles?.[7]?.planned ?? {};

    for (const date of getCycleDays(running)) {
      if (date <= TODAY) expect(after[date]).toBe(before[date]);
      else expect(after[date]).toBe('free');
    }
    expect(change.sessions).toBeUndefined();
  });

  it('keeps days moved by hand if the round stays the same', () => {
    let data = sample();
    data = applyChange(data, moveDay(data, data.cycles[7], '2026-12-24', '2026-12-25'));
    const [running] = getDrafts(data, TODAY);
    data = applyChange(data, savePlan(data, { ...running, easyLastRound: false }, TODAY));
    expect(data.cycles[7].planned['2026-12-24']).toBeUndefined();
    expect(data.cycles[7].planned['2026-12-25']).toBe('power');
  });

  it('never loses a logged session when the start moves', () => {
    const data = sample();
    const [running] = getDrafts(data, TODAY);
    const after = applyChange(data, savePlan(data, { ...running, start: '2026-11-27' }, TODAY));
    expect(after.sessions).toEqual(data.sessions);
    expect(after.cycles[7].planned['2026-11-30']).toBe('test');
    expect(after.cycles[7].planned['2026-11-27']).toBeUndefined();
  });

  it('limits the start of a new and of the running cycle', () => {
    const data = sample();
    const [running, next] = getDrafts(data, TODAY);

    expect(getStartLimits(data, next, TODAY)).toMatchObject({ min: '2027-01-30' });
    expect(getStartLimits(data, next, TODAY).note).toBe(
      'Cycle 7 ends Fri 22 Jan. With a week of rest, the earliest start is Sat 30 Jan.',
    );
    expect(isStartAllowed(data, next, '2027-01-29', TODAY)).toBe(false);
    expect(isStartAllowed(data, next, '2027-01-30', TODAY)).toBe(true);

    // Cycle 6 ended on 22 Nov, and the first session was on 30 Nov.
    expect(getStartLimits(data, running, TODAY)).toMatchObject({ min: '2026-11-30', max: '2026-11-30' });
    expect(isStartAllowed(data, running, '2026-12-01', TODAY)).toBe(false);
    expect(getStartLimits(EMPTY_CLIMBING, createDraft(undefined, TODAY), TODAY).note).toBe('Day 1 is a test day.');
  });

  it('does not let a cycle end before today', () => {
    expect(getMinRounds('2026-11-30', 9, TODAY)).toBe(4);
    expect(getMinRounds('2026-11-09', 9, TODAY)).toBe(5);
    expect(isStartAllowed(EMPTY_CLIMBING, createDraft(undefined, TODAY), '2026-09-01', TODAY)).toBe(false);
  });
});

describe('sessions done and missed', () => {
  it('sums up the running cycle as in the design', () => {
    const data = sample();
    const cycle = data.cycles[7];
    const days = getCycleDays(cycle);
    expect(getCurrentCycle(listCycles(data), TODAY)).toBe(cycle);
    expect(getPlanProgress(data, [cycle], days, TODAY)).toMatchObject({ done: 13, missed: 1 });
    expect([0, 1, 2, 3].map((round) => getAverageFitness(data, days.slice(round * 9, round * 9 + 9))?.toFixed(1))).toEqual([
      '4.3', '3.4', '2.5', undefined,
    ]);
  });

  it('misses only planned sessions before today, never free or outdoor ones', () => {
    const data = planned([{ ...createDraft(undefined, '2026-12-14'), roundDays: ['strength', 'free', 'outdoor', 'power', null] }], '2026-12-14');
    const cycle = data.cycles[1];
    expect(isMissed(data, cycle, '2026-12-14', '2026-12-14')).toBe(false);
    expect(isMissed(data, cycle, '2026-12-14', '2026-12-15')).toBe(true);
    expect(isMissed(data, cycle, '2026-12-15', TODAY)).toBe(false);
    expect(isMissed(data, cycle, '2026-12-16', TODAY)).toBe(false);
    expect(isMissed(data, cycle, '2026-12-18', TODAY)).toBe(false);
    expect([isBinding('test'), isBinding('free'), isBinding(null)]).toEqual([true, false, false]);

    // Started is not finished.
    data.sessions['2026-12-17'] = session('2026-12-17', { finished: false });
    expect(isMissed(data, cycle, '2026-12-17', TODAY)).toBe(true);
    data.sessions['2026-12-17'] = session('2026-12-17');
    expect(isMissed(data, cycle, '2026-12-17', TODAY)).toBe(false);
    // Due are the test and power of round 1 and strength of round 2; power is done.
    expect(getPlanProgress(data, [cycle], getCycleDays(cycle), '2026-12-20')).toEqual({ done: 1, missed: 2, share: 1 / 3 });
  });

  it('has nothing due on the first day', () => {
    const data = planned([createDraft(undefined, TODAY)], TODAY);
    expect(getPlanProgress(data, [data.cycles[1]], getCycleDays(data.cycles[1]), TODAY)).toEqual({ done: 0, missed: 0, share: null });
  });

  it('knows a started session', () => {
    expect(isStarted(undefined)).toBe(false);
    const blank = session(TODAY, { finished: false, fitness: null });
    expect(isStarted(blank)).toBe(false);
    expect(isStarted({ ...blank, comment: 'Tired' })).toBe(true);
    expect(isStarted({ ...blank, exercises: [{ name: 'Core', sets: [{ amount: 1, kg: 0, done: true }] }] })).toBe(true);
  });
});

describe('moving days', () => {
  it('swaps two planned days', () => {
    const data = sample();
    const cycle = data.cycles[7];
    expect(describeMove(data, cycle, '2026-12-24', '2026-12-26')).toBe('Power swaps with pow end');
    expect(describeMove(data, cycle, '2026-12-24', '2026-12-25')).toBe('Power to Fri 25 Dec');
    const after = applyChange(data, moveDay(data, cycle, '2026-12-24', '2026-12-26'));
    expect(after.cycles[7].planned['2026-12-24']).toBe('powerEndurance');
    expect(after.cycles[7].planned['2026-12-26']).toBe('power');
    expect(after.sessions).toEqual(data.sessions);
  });

  it('takes the logged session along', () => {
    const data = sample();
    const { date: _, ...logged } = data.sessions['2026-12-20'];
    const after = applyChange(data, moveDay(data, data.cycles[7], '2026-12-20', '2026-12-19'));
    expect(after.sessions['2026-12-20']).toBeUndefined();
    expect(after.sessions['2026-12-19']).toEqual({ ...logged, date: '2026-12-19' });
    expect(getDayType(after, after.cycles[7], '2026-12-19')).toBe('power');
  });

  it('keeps training out of the future', () => {
    const data = sample();
    const tomorrow = addDays(TODAY, 1);
    expect(getMoveProblem(data, '2026-12-20', tomorrow, TODAY)).toBe('Already trained, so it can’t move ahead');
    expect(getMoveProblem(data, tomorrow, '2026-12-20', TODAY)).toBe('That day is already trained');
    expect(getMoveProblem(data, '2026-12-20', '2026-12-19', TODAY)).toBeNull();
    // A missed session can be made up for later.
    expect(getMoveProblem(data, '2026-12-15', tomorrow, TODAY)).toBeNull();
  });
});
