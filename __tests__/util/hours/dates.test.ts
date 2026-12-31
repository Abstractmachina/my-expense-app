import {
  addDays,
  addMonths,
  daysBetween,
  formatDayTitle,
  formatMonthTitle,
  formatWeekTitle,
  fromDateKey,
  getMonthDays,
  getWeekDays,
  getWeekdayIndex,
  toDateKey,
} from '@/util/hours/dates';

describe('day keys', () => {
  it('uses the local day, up to the last minute', () => {
    expect(toDateKey(new Date(2026, 11, 22, 23, 59))).toBe('2026-12-22');
    expect(toDateKey(fromDateKey('2026-01-05'))).toBe('2026-01-05');
  });

  it('counts days across clock changes', () => {
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
    expect(daysBetween('2027-03-28', '2027-03-27')).toBe(-1);
  });

  it('moves across months, years and clock changes', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-10-25', 1)).toBe('2026-10-26');
  });
});

describe('getWeekDays', () => {
  it('runs Monday to Sunday, also from a Sunday', () => {
    const week = getWeekDays('2026-12-27');
    expect(week[0]).toBe('2026-12-21');
    expect(week[6]).toBe('2026-12-27');
    expect(getWeekDays('2026-12-21')).toEqual(week);
  });
});

describe('months', () => {
  it('lists every day, leap years included', () => {
    expect(getMonthDays('2026-12-22')).toHaveLength(31);
    expect(getMonthDays('2026-02-10')).toHaveLength(28);
    const leap = getMonthDays('2028-02-29');
    expect([leap[0], leap[28], leap.length]).toEqual(['2028-02-01', '2028-02-29', 29]);
  });

  it('steps across years, and from a 31st into a shorter month', () => {
    expect(addMonths('2026-12-31', 1)).toBe('2027-01-01');
    expect(addMonths('2026-01-15', -1)).toBe('2025-12-01');
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-01');
  });

  it('starts the week on Monday', () => {
    expect(getWeekdayIndex('2026-12-21')).toBe(0);
    expect(getWeekdayIndex('2026-12-27')).toBe(6);
  });

  it('names the month', () => {
    expect(formatMonthTitle('2026-12-22')).toBe('December 2026');
  });
});

describe('titles', () => {
  it('names today and yesterday', () => {
    expect(formatDayTitle('2026-12-22', '2026-12-22')).toBe('Today, Tue 22 Dec');
    expect(formatDayTitle('2026-12-21', '2026-12-22')).toBe('Yesterday, Mon 21 Dec');
    expect(formatDayTitle('2026-12-20', '2026-12-22')).toBe('Sun 20 Dec');
  });

  it('names this and last week, and both months when a week spans two', () => {
    expect(formatWeekTitle(getWeekDays('2026-12-22'), '2026-12-22')).toBe('This week, 21 to 27 Dec');
    expect(formatWeekTitle(getWeekDays('2026-12-15'), '2026-12-22')).toBe('Last week, 14 to 20 Dec');
    expect(formatWeekTitle(getWeekDays('2026-10-01'), '2026-12-22')).toBe('28 Sep to 4 Oct');
  });
});
