import {
  CATEGORY_COLORS,
  getCategoryColor,
  getCategoryLabel,
} from '@/components/screens/expenses/components/ExpensesListTable/CATEGORY_COLORS';
import { NEON } from '@/lib/theme';

describe('category colors and names', () => {
  it('gives every category a color of its own', () => {
    const colors = Object.values(CATEGORY_COLORS);
    expect(new Set(colors).size).toBe(colors.length);
  });

  it('falls back to a neutral color for an unknown category', () => {
    expect(getCategoryColor('taxes')).toBe('#ff2f93');
    expect(getCategoryColor('new')).toBe(NEON.muted);
  });

  it('names categories, also those that cannot be picked', () => {
    expect(getCategoryLabel('personalOneOff')).toBe('Personal One-Off');
    expect(getCategoryLabel('food')).toBe('Food');
  });
});
