import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React, { PropsWithChildren } from 'react';

import { sendMessage } from '@/components/informative/sendMessage';
import { fetchHoursMonth } from '@/lib/fetchers/hoursFetchers';
import { isTemporaryError, useHasUnsentHours, useSaveHoursDayMutation } from '@/lib/mutations/hoursMutations';
import { PayloadError } from '@/lib/payloadRequest';
import { useHoursDayQuery } from '@/lib/queries/hoursQueries';
import { saveHoursDay } from '@/lib/serverActions/hoursActions';
import { emptyDay, fillSlots } from '@/util/hours/slots';

jest.mock('expo-secure-store', () => ({}));
jest.mock('@/components/informative/sendMessage', () => ({ sendMessage: jest.fn() }));
jest.mock('@/lib/fetchers/hoursFetchers', () => ({ fetchHoursMonth: jest.fn() }));
jest.mock('@/lib/serverActions/hoursActions', () => ({ saveHoursDay: jest.fn() }));

const painted = fillSlots(emptyDay(), 36, 39, 1);

/**
 * Renders the mutation next to the day it changes.
 *
 * @returns The hook result.
 */
async function renderMutation() {
  // Like a real request, never answered within the same tick.
  jest.mocked(fetchHoursMonth).mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve({}), 0)));
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } } });
  const { result } = await renderHook(
    () => ({ day: useHoursDayQuery('2026-12-22'), save: useSaveHoursDayMutation(), hasUnsent: useHasUnsentHours() }),
    {
      wrapper: ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    },
  );
  await waitFor(() => expect(result.current.day.data).toBeDefined());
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

  it('reports a refused save and goes back to the stored day', async () => {
    jest.mocked(saveHoursDay).mockRejectedValue(new PayloadError('refused', 400));
    const result = await renderMutation();

    await act(async () => result.current.save.mutate({ dateKey: '2026-12-22', slots: painted }));

    await waitFor(() => expect(result.current.save.isError).toBe(true));
    await waitFor(() => expect(result.current.day.data).toEqual(emptyDay()));
    expect(sendMessage).toHaveBeenCalledWith({ message: 'Error saving hours', description: 'refused' });
  });

  it('keeps the day and tries again when the backend is unreachable', async () => {
    jest.mocked(saveHoursDay).mockRejectedValueOnce(new Error('Network request failed')).mockResolvedValue();
    const result = await renderMutation();

    await act(async () => result.current.save.mutate({ dateKey: '2026-12-22', slots: painted }));

    await waitFor(() => expect(result.current.hasUnsent).toBe(true));
    expect(result.current.day.data).toEqual(painted);
    await waitFor(() => expect(result.current.save.isSuccess).toBe(true), { timeout: 3000 });
    expect(result.current.hasUnsent).toBe(false);
  });
});

describe('isTemporaryError', () => {
  it('only gives up when the backend refuses', () => {
    expect(isTemporaryError(new Error('Network request failed'))).toBe(true);
    for (const status of [408, 429, 500, 503]) expect(isTemporaryError(new PayloadError('', status))).toBe(true);
    for (const status of [400, 401, 403, 404]) expect(isTemporaryError(new PayloadError('', status))).toBe(false);
  });
});
