import AsyncStorage from '@react-native-async-storage/async-storage';

import { fetchClimbing } from '@/lib/fetchers/climbingFetchers';
import { createClimbingSample } from '@/lib/mocks/climbingSample';
import { payloadRequest } from '@/lib/payloadRequest';
import { saveClimbing } from '@/lib/serverActions/climbingActions';
import { getCurrentCycle, listCycles } from '@/util/climbing/cycles';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/lib/payloadRequest', () => ({ payloadRequest: jest.fn() }));

describe('climbing sample data', () => {
  it('moves along with today', () => {
    for (const today of ['2026-12-22', '2027-03-10']) {
      const data = createClimbingSample(today);
      expect(getCurrentCycle(listCycles(data), today)?.number).toBe(7);
      expect(data.sessions[today]).toMatchObject({ type: 'strength', finished: false });
    }
  });

  it('is kept on the phone and never reaches the backend', async () => {
    await AsyncStorage.clear();
    const [send] = Object.values((await fetchClimbing()).climbs);
    await saveClimbing({ climbs: { [send.key]: null } });
    const { climbs } = await fetchClimbing();
    expect(climbs[send.key]).toBeUndefined();
    expect(Object.keys(climbs)).toHaveLength(14);
    expect(payloadRequest).not.toHaveBeenCalled();
  });
});
