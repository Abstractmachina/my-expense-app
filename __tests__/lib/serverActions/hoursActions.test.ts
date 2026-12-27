import * as SecureStore from 'expo-secure-store';

import { saveHoursDay } from '@/lib/serverActions/hoursActions';
import { emptyDay, fillSlots } from '@/util/hours/slots';

jest.mock('expo-secure-store', () => ({ setItemAsync: jest.fn() }));

describe('saveHoursDay', () => {
  it('stores the day under its date, within the 2048 bytes SecureStore is safe for', async () => {
    const day = fillSlots(emptyDay(), 0, 95, 'Reading');
    await saveHoursDay('2026-12-22', day);

    const [key, value] = jest.mocked(SecureStore.setItemAsync).mock.calls[0];
    expect(key).toBe('hours_2026-12-22');
    expect(JSON.parse(value)).toEqual(day);
    expect(value.length).toBeLessThan(2048);
  });
});
