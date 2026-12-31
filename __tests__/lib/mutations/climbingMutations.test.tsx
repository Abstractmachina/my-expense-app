import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { PropsWithChildren } from 'react';

import { sendMessage } from '@/components/informative/sendMessage';
import { useClimbing } from '@/hooks/use-climbing';
import { fetchClimbing } from '@/lib/fetchers/climbingFetchers';
import { useUnsentClimbing } from '@/lib/mutations/climbingMutations';
import { climbingOptions, useClimbingQuery } from '@/lib/queries/climbingQueries';
import { createQueryClient } from '@/lib/queryClient';
import { saveClimbing } from '@/lib/serverActions/climbingActions';
import { ClimbingData, Session } from '@/lib/types/climbing';
import { applyChange, EMPTY_CLIMBING } from '@/util/climbing/changes';

jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-network', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('sonner-native', () => ({ toast: { dismiss: jest.fn() } }));
jest.mock('@/components/informative/sendMessage', () => ({ sendMessage: jest.fn() }));
jest.mock('@/lib/fetchers/climbingFetchers', () => ({ fetchClimbing: jest.fn() }));
jest.mock('@/lib/serverActions/climbingActions', () => ({ saveClimbing: jest.fn() }));

const DAY = '2026-12-22';
const session: Session = {
  date: DAY, type: 'strength', exercises: [], fitness: null, comment: '', skillDone: null, finished: false, removed: [],
};
/** Adds one letter to the comment, so that a lost change shows. */
const addLetter = ({ sessions }: ClimbingData) => ({
  sessions: { [DAY]: { ...session, comment: `${sessions[DAY]?.comment ?? ''}x` } },
});

/** Renders the hooks over a loaded client. */
async function renderClimbing() {
  const client = createQueryClient();
  client.setQueryData(climbingOptions.queryKey, EMPTY_CLIMBING);
  const { result } = await renderHook(
    () => ({ ...useClimbing(), unsent: useUnsentClimbing(), query: useClimbingQuery() }),
    { wrapper: ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider> },
  );
  return result;
}

describe('climbing saves', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(saveClimbing).mockReset().mockResolvedValue();
    jest.mocked(fetchClimbing).mockResolvedValue(EMPTY_CLIMBING);
  });
  afterEach(() => onlineManager.setOnline(true));

  it('builds quick changes on each other and sends them in order', async () => {
    const result = await renderClimbing();
    await act(async () => {
      result.current.save(addLetter);
      result.current.save(addLetter);
    });
    await waitFor(() => expect(result.current.data.sessions[DAY]?.comment).toBe('xx'));
    await waitFor(() => expect(saveClimbing).toHaveBeenCalledTimes(2));
    expect(jest.mocked(saveClimbing).mock.calls.map(([change]) => change.sessions?.[DAY]?.comment)).toEqual(['x', 'xx']);
  });

  it('takes a change back with Undo', async () => {
    const result = await renderClimbing();
    await act(async () => result.current.save(addLetter, 'Saved'));
    const { message, toasterId, action } = jest.mocked(sendMessage).mock.calls[0][0];
    expect([message, toasterId]).toEqual(['Saved', 'climbing']);

    await act(async () => action?.onClick());
    await waitFor(() => expect(result.current.data.sessions[DAY]).toBeUndefined());
    await waitFor(() => expect(saveClimbing).toHaveBeenLastCalledWith(expect.objectContaining({ sessions: { [DAY]: null } })));
  });

  it('keeps an entry through a reload while offline, and sends it later', async () => {
    onlineManager.setOnline(false);
    const result = await renderClimbing();
    await act(async () => result.current.save(addLetter));
    await waitFor(() => expect(result.current.unsent).toBe('offline'));
    expect(saveClimbing).not.toHaveBeenCalled();

    // A slow answer, from before the backend had the entry if it was asked first.
    let stored = EMPTY_CLIMBING;
    jest.mocked(saveClimbing).mockImplementation(async (change) => void (stored = applyChange(stored, change)));
    jest.mocked(fetchClimbing).mockImplementation(async () => {
      const answer = stored;
      await new Promise((resolve) => setTimeout(resolve, 10));
      return answer;
    });
    await act(async () => {
      const reload = result.current.query.refetch();
      onlineManager.setOnline(true);
      await reload;
    });
    await waitFor(() => expect(result.current.data.sessions[DAY]?.comment).toBe('x'));
    await waitFor(() => expect(result.current.unsent).toBeNull());
    expect(saveClimbing).toHaveBeenCalledTimes(1);
  });

  it('tries again when a save fails, and says so', async () => {
    jest.mocked(saveClimbing).mockRejectedValueOnce(new Error('down'));
    const result = await renderClimbing();
    await act(async () => result.current.save(addLetter));
    await waitFor(() => expect(result.current.unsent).toBe('failing'));
    await waitFor(() => expect(result.current.data.sessions[DAY]?.comment).toBe('x'));
    await waitFor(() => expect(result.current.unsent).toBeNull(), { timeout: 3000 });
    expect(saveClimbing).toHaveBeenCalledTimes(2);
  });
});
