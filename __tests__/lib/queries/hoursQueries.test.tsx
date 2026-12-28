import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React, { PropsWithChildren } from 'react';

import { fetchHoursMonth } from '@/lib/fetchers/hoursFetchers';
import { hoursMonthOptions, SAVE_HOURS_KEY, useHoursDayQuery, useHoursDaysQuery } from '@/lib/queries/hoursQueries';
import { HoursMonth } from '@/lib/types/hours';
import { emptyDay, fillSlots } from '@/util/hours/slots';

jest.mock('@/lib/fetchers/hoursFetchers', () => ({ fetchHoursMonth: jest.fn() }));

const DAY = '2026-12-22';
const painted = fillSlots(emptyDay(), 36, 39, 1);
const newClient = () =>
  new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false }, mutations: { gcTime: Infinity } } });

/**
 * Renders a hook with its own query client.
 *
 * @param hook - The hook to call.
 * @returns The hook result.
 */
async function renderQuery<T>(hook: () => T) {
  const client = newClient();
  const { result } = await renderHook(hook, {
    wrapper: ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  return result;
}

describe('hours queries', () => {
  beforeEach(() => jest.mocked(fetchHoursMonth).mockReset());

  it('loads each month once and fills in days without hours', async () => {
    jest.mocked(fetchHoursMonth).mockImplementation(async (month): Promise<HoursMonth> => (month === '2026-12' ? { [DAY]: painted } : {}));
    const result = await renderQuery(() => ({
      day: useHoursDayQuery(DAY),
      days: useHoursDaysQuery(['2026-11-30', '2026-12-01', DAY]),
    }));

    await waitFor(() => expect(result.current.day.data).toEqual(painted));
    expect(result.current.days).toEqual({
      days: [
        { dateKey: '2026-11-30', slots: emptyDay() },
        { dateKey: '2026-12-01', slots: emptyDay() },
        { dateKey: DAY, slots: painted },
      ],
      isIncomplete: false,
    });
    expect(jest.mocked(fetchHoursMonth).mock.calls).toEqual(expect.arrayContaining([['2026-11'], ['2026-12']]));
    expect(fetchHoursMonth).toHaveBeenCalledTimes(2);
  });

  it('reports a day it cannot show, without data', async () => {
    jest.mocked(fetchHoursMonth).mockResolvedValue({ [DAY]: null });
    const result = await renderQuery(() => ({ day: useHoursDayQuery(DAY), days: useHoursDaysQuery([DAY]) }));
    await waitFor(() => expect(result.current.day).toEqual({ data: undefined, isError: true, isOffline: false }));
    expect(result.current.days.isIncomplete).toBe(true);
  });

  it('reports a month it cannot load', async () => {
    jest.mocked(fetchHoursMonth).mockRejectedValue(new Error('down'));
    const result = await renderQuery(() => ({ day: useHoursDayQuery(DAY), days: useHoursDaysQuery([DAY]) }));
    await waitFor(() => expect(result.current.day.isError).toBe(true));
    expect(result.current.days.isIncomplete).toBe(true);
  });

  it('keeps saves on top of a reload that started before they were through', async () => {
    const client = newClient();
    const save = (dateKey: string, mutationFn: () => Promise<void>) =>
      client
        .getMutationCache()
        .build(client, { mutationKey: SAVE_HOURS_KEY, mutationFn })
        .execute({ dateKey, slots: painted } as never)
        .catch(() => {});

    let finish = () => {};
    const waiting = save('2026-12-01', () => new Promise<void>((resolve) => (finish = resolve)));
    void save('2026-11-01', () => new Promise(() => {}));
    let respond = (_: Record<string, never>) => {};
    jest.mocked(fetchHoursMonth).mockReturnValue(new Promise((resolve) => (respond = resolve)));

    // Both saves have to be under way first.
    await new Promise((resolve) => setTimeout(resolve, 0));
    const loading = client.fetchQuery(hoursMonthOptions(DAY));
    finish();
    await waiting;
    await save('2026-12-02', async () => {});
    await save('2026-12-03', async () => {
      throw new Error('refused');
    });
    respond({});

    expect(Object.keys(await loading)).toEqual(['2026-12-01', '2026-12-02']);
  });
});
