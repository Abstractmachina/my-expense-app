import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React, { PropsWithChildren } from 'react';

import { fetchHoursDay } from '@/lib/fetchers/hoursFetchers';
import { hoursDayOptions, useHoursDayQuery, useHoursDaysQuery } from '@/lib/queries/hoursQueries';
import { emptyDay } from '@/util/hours/slots';

jest.mock('@/lib/fetchers/hoursFetchers', () => ({ fetchHoursDay: jest.fn() }));

describe('hours queries', () => {
  it('loads days and shares one cache entry per day', async () => {
    jest.mocked(fetchHoursDay).mockResolvedValue(emptyDay());
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } } });
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = await renderHook(
      () => ({ day: useHoursDayQuery('2026-12-22'), days: useHoursDaysQuery(['2026-12-21', '2026-12-22']) }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.days.every((query) => query.isSuccess)).toBe(true));
    expect(result.current.day.data).toEqual(emptyDay());
    expect(fetchHoursDay).toHaveBeenCalledTimes(2);
    expect(client.getQueryData(hoursDayOptions('2026-12-21').queryKey)).toEqual(emptyDay());
  });
});
