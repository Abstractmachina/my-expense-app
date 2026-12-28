import { needsWhiteText } from '@/util/hours/colors';

describe('needsWhiteText', () => {
  it.each([
    ['#000000', true],
    ['#1E3A8A', true],
    ['#3b82f6', false],
    ['#ffffff', false],
  ])('%s: %s', (color, expected) => {
    expect(needsWhiteText(color)).toBe(expected);
  });
});
