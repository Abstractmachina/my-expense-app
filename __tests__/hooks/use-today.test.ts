import { act, renderHook } from '@testing-library/react-native';

import { useToday } from '@/hooks/use-today';

describe('useToday', () => {
  afterEach(() => jest.useRealTimers());

  it('moves on at midnight', async () => {
    jest.useFakeTimers({ now: new Date(2026, 11, 31, 23, 59, 50) });
    const { result } = await renderHook(() => useToday());
    expect(result.current).toBe('2026-12-31');
    await act(async () => jest.advanceTimersByTime(30_000));
    expect(result.current).toBe('2027-01-01');
  });
});
