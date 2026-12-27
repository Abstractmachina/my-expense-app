import * as SecureStore from 'expo-secure-store';

import { fetchHoursDay, hoursStorageKey } from '@/lib/fetchers/hoursFetchers';
import { emptyDay, fillSlots } from '@/util/hours/slots';

jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn() }));

const getItem = jest.mocked(SecureStore.getItemAsync);

describe('fetchHoursDay', () => {
  it('uses a key SecureStore accepts', () => {
    expect(hoursStorageKey('2026-12-22')).toMatch(/^[\w.-]+$/);
  });

  it('returns an empty day when nothing was saved', async () => {
    getItem.mockResolvedValue(null);
    expect(await fetchHoursDay('2026-12-22')).toEqual(emptyDay());
    expect(getItem).toHaveBeenCalledWith('hours_2026-12-22');
  });

  it('returns the saved day', async () => {
    const day = fillSlots(emptyDay(), 36, 39, 'PhD');
    getItem.mockResolvedValue(JSON.stringify(day));
    expect(await fetchHoursDay('2026-12-22')).toEqual(day);
  });

  it.each(['not json', '[]'])('throws on damaged data: %s', async (saved) => {
    getItem.mockResolvedValue(saved);
    await expect(fetchHoursDay('2026-12-22')).rejects.toThrow();
  });
});
