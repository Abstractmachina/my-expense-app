import { createClimbingSample } from '@/lib/mocks/climbingSample';
import { Climb } from '@/lib/types/climbing';
import { applyChange, EMPTY_CLIMBING, invertChange } from '@/util/climbing/changes';
import {
  countSends,
  describeKind,
  describeNextStep,
  describeProgress,
  describeProject,
  getOutdoorDays,
  getTopGrade,
  getTopStoppers,
} from '@/util/climbing/climbs';
import { getPlanProgress } from '@/util/climbing/cycles';
import { countOutdoorDays, getHardestSend, getSeasonLines, getYearMonths, getYearRange } from '@/util/climbing/season';
import { removeExercise } from '@/util/climbing/sessions';
import {
  countInRound,
  countPlanned,
  getTableCell,
  getTableColumns,
  getTableGroups,
  getTarget,
  hasSkillBlock,
  SKILL_ROW,
} from '@/util/climbing/table';

const TODAY = '2026-12-22';
const sample = () => createClimbingSample(TODAY);
const climb = (update: Partial<Climb>): Climb => ({
  key: 'x', name: 'X', grade: '7A', angle: 'Steep', holdType: 'Crimps', sent: true, days: [], ...update,
});

describe('changes', () => {
  it('stores, deletes and takes back', () => {
    const data = sample();
    const change = { sessions: { [TODAY]: null, '2026-12-23': data.sessions[TODAY] }, climbs: { new: climb({ key: 'new' }) } };
    const after = applyChange(data, change);
    expect(after.sessions[TODAY]).toBeUndefined();
    expect(after.climbs.new.name).toBe('X');
    expect(after.cycles).toEqual(data.cycles);
    expect(applyChange(after, invertChange(data, change))).toEqual(data);
  });
});

describe('goal', () => {
  const climbs = Object.values(sample().climbs);

  it('reads the pyramid', () => {
    expect(getTopGrade(climbs)).toBe(3);
    expect(['6C', '6C+', '7A', '7A+', '7B'].map((grade) => countSends(climbs, grade))).toEqual([6, 0, 7, 1, 0]);
    expect(describeProgress(climbs)).toBe('now 7A+');
    expect(describeProgress([])).toBe('no sends yet');
    expect(describeProgress([climb({ grade: '8A' })])).toBe('sent');
  });

  it('says what is next', () => {
    expect(describeNextStep(climbs)).toBe('Next: 5 more 7A+ and a first 7B. Thinnest below: 6C+, 0 of 3.');
    expect(describeNextStep([])).toBe('Next: a first 6C.');
    expect(describeNextStep([climb({ grade: '8A' })])).toBe('8A sent. Time for a new goal.');
    expect(describeNextStep([climb({}), climb({}), climb({})])).toMatch(/Your hard sends are all steep crimps/);
  });

  it('describes projects and what stops sends', () => {
    const project = climbs[climbs.length - 1];
    expect(describeProject(project)).toBe('3 days, steep crimps, last stopped by skill');
    expect(describeProject(climb({ angle: null, holdType: null, days: [{ date: TODAY, sent: false, stoppedBy: null }] }))).toBe('1 day');
    expect(describeKind(climb({ holdType: null }))).toBe('steep');
    expect(getTopStoppers(climbs)).toEqual([{ name: 'Skill', count: 2 }, { name: 'Power', count: 1 }]);
  });
});

describe('outdoor days', () => {
  it('counts each date once, with sessions and climbs', () => {
    const data = sample();
    expect(countOutdoorDays(data, 2026)).toBe(10);
    expect([1, 2, 3, 4, 5, 6, 7].map((n) => countOutdoorDays(data, data.cycles[n]))).toEqual([0, 3, 3, 0, 3, 0, 1]);

    // A climb on a day that is counted already changes nothing; one between cycles counts towards the year.
    const [known] = getOutdoorDays(data);
    data.climbs.a = climb({ days: [{ date: known, sent: true, stoppedBy: null }] });
    expect(countOutdoorDays(data, 2026)).toBe(10);
    data.climbs.b = climb({ days: [{ date: '2026-11-25', sent: true, stoppedBy: null }, { date: null, sent: true, stoppedBy: null }] });
    expect(countOutdoorDays(data, 2026)).toBe(11);
    // Not finished, not counted.
    data.sessions['2026-11-26'] = { ...data.sessions['2026-12-12'], date: '2026-11-26', finished: false };
    expect(countOutdoorDays(data, 2026)).toBe(11);
  });
});

describe('season', () => {
  it('matches the design for cycle 5 and the year', () => {
    const data = sample();
    const lines = (picked: number | null) => getSeasonLines(data, 2026, picked).map(({ value, change }) => `${value} ${change}`);
    expect(lines(5)).toEqual(['+11 kg up 4', '+22 kg up 3', '92 kg up 6', '1 of 4 same', '3.7 up 0.2']);
    expect(lines(null).slice(0, 4)).toEqual(['+15 kg up 11', '+26 kg up 10', '100 kg up 20', '2 of 4 up 2']);
    expect(lines(1)[0]).toBe('+4 kg ');
    expect([1, 2, 3, 5, 7].map((n) => getHardestSend(data, data.cycles[n]))).toEqual([null, '6C', '7A', '7A+', null]);

    const year = getYearMonths(2026).flat();
    const cycles = Object.values(data.cycles);
    expect(year).toHaveLength(365);
    expect(Math.round((getPlanProgress(data, cycles, year, TODAY).share ?? 0) * 100)).toBe(91);
  });

  it('compares the first cycle of a year with the test of the year before', () => {
    const data = sample();
    data.cycles[7].start = '2027-01-10';
    data.sessions['2027-01-10'] = { ...data.sessions['2026-11-30'], date: '2027-01-10' };
    expect(getSeasonLines(data, 2027, 7)[0]).toMatchObject({ value: '+15 kg', change: 'up 3', values: [15], current: 0 });
    expect(getSeasonLines(data, 2027, null)[0].change).toBe('');
  });

  it('has an empty season', () => {
    expect(getYearRange(EMPTY_CLIMBING, TODAY)).toEqual([2026, 2026]);
    expect(getYearRange(sample(), TODAY)).toEqual([2026, 2027]);
    expect(getSeasonLines(EMPTY_CLIMBING, 2026, null)[0]).toMatchObject({ value: 'No test', values: [], current: -1 });
  });
});

describe('exercise table', () => {
  it('lists the sessions with a count after each round', () => {
    const data = sample();
    const columns = getTableColumns(data, data.cycles[7], true);
    expect(columns.slice(0, 7).map((column) => (column.kind === 'day' ? column.type : 'count'))).toEqual([
      'test', 'power', 'strength', 'free', 'power', 'powerEndurance', 'count',
    ]);
    expect(columns.filter(({ kind }) => kind === 'count')).toHaveLength(6);
    expect(getTableColumns(data, data.cycles[7], false).some(({ kind }) => kind === 'count')).toBe(false);
  });

  it('groups the exercises, own ones under the session they are planned in', () => {
    const data = sample();
    data.cycles[7].exercises.power.push({ name: 'My own', sets: 3, amount: 8, kg: 0 });
    data.sessions[TODAY].exercises.push({ name: 'Just once', sets: [{ amount: 1, kg: 0, done: false }] });
    expect(getTableGroups(data, data.cycles[7]).map(({ key, names }) => [key, names])).toEqual([
      ['strength', ['Max hangs', 'Deadlift', 'Weighted pull-up']],
      ['power', ['Limit boulders', 'Campus board', 'My own']],
      ['powerEndurance', ['4x4 boulders', 'Repeaters', 'Circuits']],
      ['other', ['Just once']],
      ['conditioning', ['Core']],
    ]);
  });

  it('tells done, part done, skipped and planned apart', () => {
    const data = sample();
    const state = (date: string, name: string) => getTableCell(data, data.cycles[7], date, name, TODAY).state;
    expect(state('2026-11-30', 'Max hangs')).toBe('done');
    expect(state('2026-12-02', 'Max hangs')).toBe('empty');
    expect(state('2026-12-09', 'Core')).toBe('skipped');
    expect(state('2026-12-15', 'Limit boulders')).toBe('skipped');
    expect(state('2026-12-15', SKILL_ROW)).toBe('skipped');
    expect(state('2026-12-27', 'Max hangs')).toBe('planned');
    expect(getTableCell(data, data.cycles[7], TODAY, 'Max hangs', TODAY)).toEqual({ state: 'part', share: 0.6 });
    expect(state(TODAY, 'Deadlift')).toBe('planned');
  });

  it('does not show an exercise that was taken out as skipped', () => {
    const data = sample();
    const session = data.sessions['2026-12-18'];
    data.sessions['2026-12-18'] = removeExercise(session, session.exercises.findIndex(({ name }) => name === 'Deadlift'));
    expect(getTableCell(data, data.cycles[7], '2026-12-18', 'Deadlift', TODAY).state).toBe('empty');

    // Also if nothing else was logged that day.
    data.sessions['2026-12-27'] = { ...data.sessions['2026-12-18'], fitness: null, finished: false, skillDone: null, exercises: [] };
    expect(getTableCell(data, data.cycles[7], '2026-12-27', 'Deadlift', TODAY).state).toBe('empty');
    expect(getTableCell(data, data.cycles[7], '2026-12-27', 'Max hangs', TODAY).state).toBe('planned');
  });

  it('does not count an exercise added to the plan as skipped in earlier sessions', () => {
    const data = sample();
    data.cycles[7].exercises.strength.push({ name: 'Lock-offs', sets: 4, amount: 8, kg: 0 });
    expect(getTableCell(data, data.cycles[7], '2026-12-09', 'Lock-offs', TODAY).state).toBe('empty');
  });

  it('counts against the target once the round is over', () => {
    const data = sample();
    const cycle = data.cycles[7];
    const count = (round: number, name: string) => countInRound(data, cycle, round, name, TODAY);
    expect(count(0, 'Max hangs')).toEqual({ count: 2, isShort: false });
    expect(count(0, 'Core')).toEqual({ count: 1, isShort: true });
    expect(count(0, 'Circuits')).toEqual({ count: 1, isShort: false });
    expect(count(2, 'Core')).toEqual({ count: 1, isShort: false });
    expect(count(3, 'Core')).toEqual({ count: null, isShort: false });

    expect([getTarget(cycle, 'Core'), getTarget(cycle, 'Repeaters')]).toEqual([2, 1]);
    // With pull-ups in strength only, the plan meets their target.
    expect(countPlanned(cycle, 'Weighted pull-up')).toBe(2);
    expect(countPlanned(cycle, SKILL_ROW)).toBe(4);
    expect([hasSkillBlock('power'), hasSkillBlock('test')]).toEqual([true, false]);
  });
});
