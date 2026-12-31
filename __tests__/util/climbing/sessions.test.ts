import { createClimbingSample } from '@/lib/mocks/climbingSample';
import { Session } from '@/lib/types/climbing';
import { EMPTY_CLIMBING } from '@/util/climbing/changes';
import {
  addSet,
  changeSets,
  clampValue,
  createPlanExercise,
  formatAmount,
  formatPlanExercise,
  formatWeight,
  getBestSet,
  getLibraryExercise,
  toggleSet,
  toSessionExercise,
} from '@/util/climbing/exercises';
import {
  buildExercises,
  changeType,
  countSkillSessions,
  describeLastTime,
  getCycleOf,
  getPlanFor,
  getSession,
  getTestResults,
  isEasyDay,
  removeExercise,
  updateSession,
} from '@/util/climbing/sessions';

const TODAY = '2026-12-22';
const sample = () => createClimbingSample(TODAY);
const setCounts = (session: Session) => session.exercises.map(({ name, sets }) => [name, sets.length]);

describe('exercises', () => {
  it('formats amounts and weights', () => {
    expect(formatAmount('Max hangs', 10)).toBe('10 s');
    expect(formatAmount('My own', 8)).toBe('8 reps');
    expect(formatWeight('Max hangs', 15)).toBe('+15 kg');
    expect(formatWeight('Max hangs', -10)).toBe('−10 kg');
    expect(formatWeight('Core', 0)).toBe('no weight');
    expect(formatWeight('Deadlift', 100)).toBe('100 kg');
    expect(formatPlanExercise(createPlanExercise('Max hangs'))).toBe('5 × 10 s, +15 kg');
    expect(formatPlanExercise(createPlanExercise('Core'))).toBe('3 × 12 reps');
    expect(getLibraryExercise('My own').addsToBodyweight).toBe(true);
  });

  it('changes the selected set and all later ones that are not done', () => {
    let hangs = toSessionExercise(createPlanExercise('Max hangs'));
    hangs = toggleSet(toggleSet(hangs, 0), 3);
    hangs = changeSets(hangs, 1, 'kg', 1);
    expect(hangs.sets.map(({ kg }) => kg)).toEqual([15, 16, 16, 15, 16]);
    expect(changeSets(hangs, 0, 'amount', -1).sets.map(({ amount }) => amount)).toEqual([9, 9, 9, 10, 9]);
  });

  it('keeps values within their limits', () => {
    expect(clampValue('Max hangs', 'kg', -61)).toBe(-60);
    expect(clampValue('Deadlift', 'kg', -1)).toBe(0);
    expect(clampValue('Core', 'amount', 0)).toBe(1);
    expect(clampValue('Sloper benchmarks', 'amount', 5)).toBe(4);
    expect(clampValue('Sloper benchmarks', 'amount', -1)).toBe(0);
    expect(clampValue('Sloper benchmarks', 'kg', 5)).toBe(0);
  });

  it('adds up to ten sets', () => {
    let core = toggleSet(toSessionExercise(createPlanExercise('Core')), 2);
    core = addSet(core);
    expect(core.sets[3]).toEqual({ amount: 12, kg: 0, done: false });
    for (let i = 0; i < 20; i++) core = addSet(core);
    expect(core.sets).toHaveLength(10);
  });

  it('takes the heaviest set done as the result, and more reps if equally heavy', () => {
    const sets = [
      { amount: 3, kg: 20, done: true },
      { amount: 5, kg: 22, done: true },
      { amount: 6, kg: 22, done: true },
      { amount: 1, kg: 30, done: false },
    ];
    expect(getBestSet({ name: 'Weighted pull-up', sets })).toEqual(sets[2]);
    expect(getBestSet({ name: 'Weighted pull-up', sets: [sets[3]] })).toBeUndefined();
    expect(getBestSet(undefined)).toBeUndefined();
  });
});

describe('sessions', () => {
  it('starts from the plan, with half the sets rounded up in the last round', () => {
    const data = sample();
    // Round 4 and the last round, both strength.
    expect(setCounts(getSession(data, '2026-12-27'))).toEqual([['Max hangs', 5], ['Deadlift', 4], ['Weighted pull-up', 4], ['Core', 3]]);
    expect(setCounts(getSession(data, '2027-01-14'))).toEqual([['Max hangs', 3], ['Deadlift', 2], ['Weighted pull-up', 2], ['Core', 2]]);
    expect(isEasyDay(data.cycles[7], '2027-01-13')).toBe(false);
    data.cycles[7].easyLastRound = false;
    expect(setCounts(getSession(data, '2027-01-14'))[0]).toEqual(['Max hangs', 5]);
  });

  it('starts a test from the last results', () => {
    const data = sample();
    const test = buildExercises(data, TODAY, 'test');
    expect(test.map(({ name, sets }) => [name, sets.length, sets[0].amount, sets[0].kg])).toEqual([
      ['Max hangs', 3, 10, 15],
      ['Weighted pull-up', 3, 3, 26],
      ['Deadlift', 2, 5, 100],
      ['Sloper benchmarks', 1, 2, 0],
    ]);
    expect(buildExercises(EMPTY_CLIMBING, TODAY, 'test')[2].sets[0].kg).toBe(70);
    expect(buildExercises(data, TODAY, 'outdoor')).toEqual([]);
  });

  it('reads test results only from finished tests', () => {
    const data = sample();
    expect(getTestResults(data.sessions['2026-11-30'])['Max hangs']).toEqual({ amount: 10, kg: 15, done: true });
    expect(getTestResults({ ...data.sessions['2026-11-30'], finished: false })).toEqual({});
    expect(getTestResults(data.sessions['2026-12-04'])).toEqual({});
    expect(getTestResults(undefined)).toEqual({});
  });

  it('is finished only with a type and a fitness score', () => {
    const session = { ...getSession(sample(), '2026-12-27'), fitness: null };
    expect(updateSession(session, { finished: true }).finished).toBe(false);
    const finished = updateSession(session, { finished: true, fitness: 3 });
    expect(finished.finished).toBe(true);
    expect(updateSession(finished, { fitness: null }).finished).toBe(false);
    expect(updateSession(finished, { type: null }).finished).toBe(false);
  });

  it('loads the exercises of a new type unless sets are ticked', () => {
    const data = sample();
    const fresh = changeType(data, getSession(data, '2026-12-27'), 'power');
    expect(fresh.exercises.map(({ name }) => name)).toEqual(['Limit boulders', 'Campus board']);
    const started = changeType(data, data.sessions[TODAY], 'power');
    expect(started.type).toBe('power');
    expect(started.exercises).toEqual(data.sessions[TODAY].exercises);
  });

  it('remembers what was taken out', () => {
    const session = removeExercise(getSession(sample(), TODAY), 1);
    expect(session.exercises.map(({ name }) => name)).toEqual(['Max hangs', 'Weighted pull-up', 'Core']);
    expect(session.removed).toEqual(['Deadlift']);
  });

  it('compares tests with tests and other days with other days', () => {
    const data = sample();
    expect(describeLastTime(data, data.sessions[TODAY], 'Max hangs')).toBe('Last time 5 × 10 s, +13 kg');
    // Deadlift was skipped on 18 Dec.
    expect(describeLastTime(data, data.sessions[TODAY], 'Deadlift')).toMatch(/^Last time 4 × 5 reps/);
    const test = { ...data.sessions[TODAY], type: 'test' as const };
    expect(describeLastTime(data, test, 'Deadlift')).toBe('Last test 5 reps, 100 kg');
    expect(describeLastTime(data, test, 'Sloper benchmarks')).toBe('Last test 2 of 4 sent');
    expect(describeLastTime(data, data.sessions[TODAY], 'Bench press')).toBe('First time');
  });

  it('allows sessions between cycles, with the plan of the cycle before', () => {
    const data = sample();
    expect(getCycleOf(data, '2027-01-25')).toBeUndefined();
    expect(getSession(data, '2027-01-25')).toMatchObject({ type: null, exercises: [] });
    expect(getPlanFor(data, '2027-01-25').number).toBe(7);
    expect(getPlanFor(EMPTY_CLIMBING, TODAY).number).toBe(1);
    expect(buildExercises(data, '2027-01-25', 'strength')[0].sets).toHaveLength(5);
  });

  it('counts the skill sessions of the cycle', () => {
    const data = sample();
    expect(countSkillSessions(data, TODAY, 'Slopers')).toBe(8);
    data.sessions[TODAY].skillDone = 'Slopers';
    expect(countSkillSessions(data, TODAY, 'Slopers')).toBe(9);
    expect(countSkillSessions(data, TODAY, 'Hip movement')).toBe(0);
  });
});
