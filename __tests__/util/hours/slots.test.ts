import { DaySlots } from '@/lib/types/hours';
import { HourCategory } from '@/payload-types';
import {
  blocksToSlots,
  countByCategory,
  countLogged,
  describeAverage,
  describeDrag,
  emptyDay,
  fillSlots,
  formatSlotDuration,
  formatSlotTime,
  getBlockLabels,
  getListedCategories,
  slotsToBlocks,
} from '@/util/hours/slots';

const [CODING, PHD, READING, ADMIN] = [2, 1, 3, 4];
const category = (id: number, label: string, archived = false): HourCategory => ({
  id,
  label,
  color: '#3b82f6',
  order: 0,
  archived,
  updatedAt: '',
  createdAt: '',
});
const CATEGORIES = [category(PHD, 'PhD'), category(CODING, 'Coding'), category(READING, 'Reading'), category(ADMIN, 'Admin')];

const paint = (...blocks: [number, number, DaySlots[number]][]) =>
  blocks.reduce((day, [from, to, category]) => fillSlots(day, from, to, category), emptyDay());

describe('blocksToSlots and slotsToBlocks', () => {
  it('converts a day both ways, up to midnight', () => {
    const blocks = [
      { start: 0, end: 15, category: PHD },
      { start: 540, end: 600, category: PHD },
      { start: 600, end: 630, category: CODING },
      { start: 1425, end: 1440, category: PHD },
    ];
    const day = paint([0, 0, PHD], [36, 39, PHD], [40, 41, CODING], [95, 95, PHD]);
    expect(blocksToSlots(blocks)).toEqual(day);
    expect(slotsToBlocks(day)).toEqual(blocks);
  });

  it('handles an empty day and a populated category', () => {
    expect(blocksToSlots([])).toEqual(emptyDay());
    expect(slotsToBlocks(emptyDay())).toEqual([]);
    expect(blocksToSlots([{ start: 0, end: 15, category: CATEGORIES[0] }])?.[0]).toBe(PHD);
  });

  it('refuses times off the quarter hour', () => {
    expect(blocksToSlots([{ start: 5, end: 30, category: PHD }])).toBeNull();
    expect(blocksToSlots([{ start: 0, end: 20, category: PHD }])).toBeNull();
  });
});

describe('getListedCategories', () => {
  it('leaves out archived categories without hours', () => {
    const [old, unused] = [category(8, 'Old', true), category(9, 'Unused', true)];
    expect(getListedCategories([CATEGORIES[0], old, unused], [paint([0, 0, 8])])).toEqual([CATEGORIES[0], old]);
  });
});

describe('fillSlots', () => {
  it('paints both ends in either direction and leaves the input alone', () => {
    const base = emptyDay();
    expect(countLogged(fillSlots(base, 5, 2, PHD))).toBe(4);
    expect(fillSlots(base, 5, 2, PHD)).toEqual(fillSlots(base, 2, 5, PHD));
    expect(countLogged(base)).toBe(0);
  });

  it('erases with null', () => {
    expect(countLogged(fillSlots(paint([0, 7, PHD]), 0, 3, null))).toBe(4);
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
    expect(countByCategory([paint([0, 3, PHD]), paint([0, 0, PHD], [1, 2, ADMIN])])).toEqual({
      [PHD]: 5,
      [ADMIN]: 2,
    });
  });
});

describe('describeAverage', () => {
  it('counts empty days, rounds to a quarter hour and handles no days', () => {
    expect(describeAverage([paint([0, 7, PHD]), emptyDay()], false)).toBe('1h 00m a day on average');
    expect(describeAverage([paint([0, 4, PHD]), emptyDay()], true)).toBe('45m a day on average, before today');
    expect(describeAverage([], true)).toBe('No full day yet');
  });
});

describe('describeDrag', () => {
  const base = paint([36, 39, PHD]);

  it('names the range and what it replaces', () => {
    expect(describeDrag(base, 41, 38, CODING, CATEGORIES)).toEqual({
      range: '09:30 to 10:30',
      change: 'Coding 1h 00m, replaces 30m PhD',
    });
  });

  it('does not count repainting the same category as a replacement', () => {
    expect(describeDrag(base, 36, 37, PHD, CATEGORIES).change).toBe('PhD 30m');
  });

  it('says what the eraser clears', () => {
    expect(describeDrag(base, 36, 37, null, CATEGORIES).change).toBe('Clears 30m PhD');
    expect(describeDrag(base, 0, 1, null, CATEGORIES).change).toBe('Nothing to clear');
  });
});

describe('getBlockLabels', () => {
  it('labels a block once, on its longest row, with its full duration', () => {
    // 09:30 to 11:15: two slots, four slots, one slot.
    expect(getBlockLabels(paint([38, 44, PHD]), 7, 10, CATEGORIES)).toEqual([{ slot: 40, span: 4, text: 'PhD 1h 45m', color: '#3b82f6' }]);
  });

  it('leaves the duration off a single slot', () => {
    expect(getBlockLabels(paint([40, 40, ADMIN]), 7, 10, CATEGORIES)).toEqual([{ slot: 40, span: 1, text: 'Admin', color: '#3b82f6' }]);
  });

  it('only labels the visible part', () => {
    expect(getBlockLabels(paint([0, 29, PHD]), 7, 10, CATEGORIES)).toEqual([{ slot: 28, span: 2, text: 'PhD 7h 30m', color: '#3b82f6' }]);
    expect(getBlockLabels(paint([0, 3, PHD]), 7, 10, CATEGORIES)).toEqual([]);
  });
});
