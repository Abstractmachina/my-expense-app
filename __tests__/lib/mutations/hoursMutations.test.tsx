import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React, { PropsWithChildren } from 'react';

import { sendMessage } from '@/components/informative/sendMessage';
import { fetchHoursDay } from '@/lib/fetchers/hoursFetchers';
import { useSaveHoursDayMutation } from '@/lib/mutations/hoursMutations';
import { useHoursDayQuery } from '@/lib/queries/hoursQueries';
import { saveHoursDay } from '@/lib/serverActions/hoursActions';
import { emptyDay, fillSlots } from '@/util/hours/slots';

jest.mock('@/components/informative/sendMessage', () => ({ sendMessage: jest.fn() }));
jest.mock('@/lib/fetchers/hoursFetchers', () => ({ fetchHoursDay: jest.fn() }));
jest.mock('@/lib/serverActions/hoursActions', () => ({ saveHoursDay: jest.fn() }));

const painted = fillSlots(emptyDay(), 36, 39, 'PhD');

/**
 * Renders the mutation next to the day it changes.
 *
 * @returns The hook result.
 */
async function renderMutation() {
  jest.mocked(fetchHoursDay).mockResolvedValue(emptyDay());
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } } });
  const { result } = await renderHook(
    () => ({ day: useHoursDayQuery('2026-12-22'), save: useSaveHoursDayMutation() }),
    {
      wrapper: ({ children }: PropsWithChildren) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
  await waitFor(() => expect(result.current.day.isSuccess).toBe(true));
  return result;
}

describe('useSaveHoursDayMutation', () => {
  it('saves the day and shows it', async () => {
    jest.mocked(saveHoursDay).mockResolvedValue();
    const result = await renderMutation();

    await act(async () => result.current.save.mutate({ dateKey: '2026-12-22', slots: painted }));

    await waitFor(() => expect(result.current.day.data).toEqual(painted));
    expect(saveHoursDay).toHaveBeenCalledWith('2026-12-22', painted);
  });

  it('reports a failed save and goes back to the stored day', async () => {
    jest.mocked(saveHoursDay).mockRejectedValue(new Error('disk full'));
    const result = await renderMutation();

    await act(async () => result.current.save.mutate({ dateKey: '2026-12-22', slots: painted }));

    await waitFor(() => expect(result.current.save.isError).toBe(true));
    await waitFor(() => expect(result.current.day.data).toEqual(emptyDay()));
    expect(sendMessage).toHaveBeenCalledWith({ message: 'Error saving hours', description: 'disk full' });
  });
});
