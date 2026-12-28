import { DaySlots } from '@/lib/types/hours';
import {
  countByCategory,
  countLogged,
  describeAverage,
  describeDrag,
  emptyDay,
  fillSlots,
  formatSlotDuration,
  formatSlotTime,
  getBlockLabels,
  isDaySlots,
} from '@/util/hours/slots';

const paint = (...blocks: [number, number, DaySlots[number]][]) =>
  blocks.reduce((day, [from, to, category]) => fillSlots(day, from, to, category), emptyDay());

describe('isDaySlots', () => {
  it('accepts a full day and rejects anything else', () => {
    expect(isDaySlots(paint([0, 3, 'PhD']))).toBe(true);
    expect(isDaySlots([])).toBe(false);
    expect(isDaySlots({ length: 96 })).toBe(false);
    expect(isDaySlots(Array(96).fill('Gaming'))).toBe(false);
  });
});

describe('fillSlots', () => {
  it('paints both ends in either direction and leaves the input alone', () => {
    const base = emptyDay();
    expect(countLogged(fillSlots(base, 5, 2, 'PhD'))).toBe(4);
    expect(fillSlots(base, 5, 2, 'PhD')).toEqual(fillSlots(base, 2, 5, 'PhD'));
    expect(countLogged(base)).toBe(0);
  });

  it('erases with null', () => {
    expect(countLogged(fillSlots(paint([0, 7, 'PhD']), 0, 3, null))).toBe(4);
  });
});

describe('formatting', () => {
  it('formats times and durations', () => {
    expect(formatSlotTime(37)).toBe('09:15');
    expect(formatSlotTime(96)).toBe('24:00');
    expect(formatSlotDuration(0)).toBe('0m');
    expect(formatSlotDuration(3)).toBe('45m');
    expect(formatSlotDuration(4)).toBe('1h 00m');
  });
});

describe('countByCategory', () => {
  it('adds up several days', () => {
    expect(countByCategory([paint([0, 3, 'PhD']), paint([0, 0, 'PhD'], [1, 2, 'Admin'])])).toEqual({
      PhD: 5,
      Coding: 0,
      Reading: 0,
      Admin: 2,
    });
  });
});

describe('describeAverage', () => {
  it('counts empty days, rounds to a quarter hour and handles no days', () => {
    expect(describeAverage([paint([0, 7, 'PhD']), emptyDay()], false)).toBe('1h 00m a day on average');
    expect(describeAverage([paint([0, 4, 'PhD']), emptyDay()], true)).toBe('45m a day on average, before today');
    expect(describeAverage([], true)).toBe('No full day yet');
  });
});

describe('describeDrag', () => {
  const base = paint([36, 39, 'PhD']);

  it('names the range and what it replaces', () => {
    expect(describeDrag(base, 41, 38, 'Coding')).toEqual({
      range: '09:30 to 10:30',
      change: 'Coding 1h 00m, replaces 30m PhD',
    });
  });

  it('does not count repainting the same category as a replacement', () => {
    expect(describeDrag(base, 36, 37, 'PhD').change).toBe('PhD 30m');
  });

  it('says what the eraser clears', () => {
    expect(describeDrag(base, 36, 37, null).change).toBe('Clears 30m PhD');
    expect(describeDrag(base, 0, 1, null).change).toBe('Nothing to clear');
  });
});

describe('getBlockLabels', () => {
  it('labels a block once, on its longest row, with its full duration', () => {
    // 09:30 to 11:15: two slots, four slots, one slot.
    expect(getBlockLabels(paint([38, 44, 'PhD']), 7, 10)).toEqual([{ slot: 40, span: 4, text: 'PhD 1h 45m' }]);
  });

  it('leaves the duration off a single slot', () => {
    expect(getBlockLabels(paint([40, 40, 'Admin']), 7, 10)).toEqual([{ slot: 40, span: 1, text: 'Admin' }]);
  });

  it('only labels the visible part', () => {
    expect(getBlockLabels(paint([0, 29, 'PhD']), 7, 10)).toEqual([{ slot: 28, span: 2, text: 'PhD 7h 30m' }]);
    expect(getBlockLabels(paint([0, 3, 'PhD']), 7, 10)).toEqual([]);
  });
});
