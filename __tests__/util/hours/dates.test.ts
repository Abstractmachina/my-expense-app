import { addDays, formatDayTitle, formatWeekTitle, fromDateKey, getWeekDays, toDateKey } from '@/util/hours/dates';

describe('day keys', () => {
  it('uses the local day, up to the last minute', () => {
    expect(toDateKey(new Date(2026, 11, 22, 23, 59))).toBe('2026-12-22');
    expect(toDateKey(fromDateKey('2026-01-05'))).toBe('2026-01-05');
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
