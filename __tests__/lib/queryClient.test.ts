import { onlineManager, QueryClient } from '@tanstack/react-query';
import { persistQueryClientRestore, persistQueryClientSave } from '@tanstack/react-query-persist-client';
import { addNetworkStateListener, getNetworkStateAsync } from 'expo-network';

import { saveClimbingOptions } from '@/lib/mutations/climbingMutations';
import { saveHoursDayOptions } from '@/lib/mutations/hoursMutations';
import { createQueryClient, persistOptions, resumeSaves, watchConnection } from '@/lib/queryClient';
import { climbingOptions } from '@/lib/queries/climbingQueries';
import { hoursMonthOptions } from '@/lib/queries/hoursQueries';
import { saveClimbing } from '@/lib/serverActions/climbingActions';
import { saveHoursDay } from '@/lib/serverActions/hoursActions';
import { EMPTY_CLIMBING } from '@/util/climbing/changes';
import { emptyDay, fillSlots } from '@/util/hours/slots';

jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-network', () => ({
  NetworkStateType: { NONE: 'NONE' },
  getNetworkStateAsync: jest.fn(),
  addNetworkStateListener: jest.fn(),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/components/informative/sendMessage', () => ({ sendMessage: jest.fn() }));
jest.mock('sonner-native', () => ({}));
jest.mock('@/lib/serverActions/climbingActions', () => ({ saveClimbing: jest.fn(async () => undefined) }));
jest.mock('@/lib/serverActions/hoursActions', () => ({ saveHoursDay: jest.fn() }));

const DAY = '2026-12-22';
const strokes = [1, 2].map((id) => fillSlots(emptyDay(), 36, 39, id));

/**
 * Paints both strokes, then reopens the app: stores the client and restores it into a new one.
 *
 * @returns The new client.
 */
async function paintAndReopen(): Promise<QueryClient> {
  const before = createQueryClient();
  before.setQueryData(hoursMonthOptions(DAY).queryKey, {});
  before.setQueryData(['expenses'], ['private']);
  for (const slots of strokes) {
    before.getMutationCache().build(before, before.defaultMutationOptions(saveHoursDayOptions)).execute({ dateKey: DAY, slots }).catch(() => {});
  }
  await new Promise((resolve) => setTimeout(resolve, 0));
  await persistQueryClientSave({ queryClient: before, ...persistOptions });

  const after = createQueryClient();
  await persistQueryClientRestore({ queryClient: after, ...persistOptions });
  return after;
}

describe('query client', () => {
  beforeEach(() => jest.mocked(saveHoursDay).mockReset().mockResolvedValue());
  afterEach(() => onlineManager.setOnline(true));

  it('keeps unsent hours over a restart and sends them in order once online', async () => {
    onlineManager.setOnline(false);
    const client = await paintAndReopen();

    expect(client.getQueryData(hoursMonthOptions(DAY).queryKey)).toEqual({ [DAY]: strokes[1] });
    expect(client.getQueryData(['expenses'])).toBeUndefined();

    client.mount();
    resumeSaves(client);
    expect(saveHoursDay).not.toHaveBeenCalled();

    onlineManager.setOnline(true);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(jest.mocked(saveHoursDay).mock.calls).toEqual(strokes.map((slots) => [DAY, slots]));
    expect(client.isMutating()).toBe(0);
    client.unmount();
  });

  it('sends a save again that was cut off by closing the app', async () => {
    jest.mocked(saveHoursDay).mockReturnValueOnce(new Promise(() => {}));
    const client = await paintAndReopen();
    jest.mocked(saveHoursDay).mockClear();

    resumeSaves(client);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(jest.mocked(saveHoursDay).mock.calls).toEqual(strokes.map((slots) => [DAY, slots]));
  });

  it('keeps climbing entries over a restart and sends them once online', async () => {
    onlineManager.setOnline(false);
    const change = { sessions: { [DAY]: null } };
    const before = createQueryClient();
    before.setQueryData(climbingOptions.queryKey, EMPTY_CLIMBING);
    before.getMutationCache().build(before, before.defaultMutationOptions(saveClimbingOptions)).execute(change).catch(() => {});
    await new Promise((resolve) => setTimeout(resolve, 0));
    await persistQueryClientSave({ queryClient: before, ...persistOptions });

    const after = createQueryClient();
    await persistQueryClientRestore({ queryClient: after, ...persistOptions });
    expect(after.getQueryData(climbingOptions.queryKey)).toEqual(EMPTY_CLIMBING);
    after.mount();
    resumeSaves(after);
    expect(saveClimbing).not.toHaveBeenCalled();
    onlineManager.setOnline(true);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(saveClimbing).toHaveBeenCalledWith(change);
    after.unmount();
  });

  it('only lets hours wait for a connection', () => {
    const client = createQueryClient();
    expect(client.defaultQueryOptions({ queryKey: ['expenses', 2026, 11] }).networkMode).toBe('always');
    expect(client.defaultMutationOptions({})).toMatchObject({ networkMode: 'always' });
    expect(client.defaultQueryOptions(hoursMonthOptions(DAY))).toMatchObject({ networkMode: 'online', gcTime: Infinity });
  });

  it('follows the connection of the phone', async () => {
    const remove = jest.fn();
    jest.mocked(getNetworkStateAsync).mockResolvedValue({ type: 'NONE' } as never);
    jest.mocked(addNetworkStateListener).mockReturnValue({ remove });

    watchConnection();
    await Promise.resolve();
    await Promise.resolve();
    expect(onlineManager.isOnline()).toBe(false);

    jest.mocked(addNetworkStateListener).mock.calls[0][0]({ type: 'UNKNOWN' } as never);
    expect(onlineManager.isOnline()).toBe(true);
  });
});
