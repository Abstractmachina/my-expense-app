import { fetchClimbing } from '@/lib/fetchers/climbingFetchers';
import { createClimbingSample } from '@/lib/mocks/climbingSample';
import { payloadRequest } from '@/lib/payloadRequest';
import { saveClimbing } from '@/lib/serverActions/climbingActions';

jest.mock('@/lib/climbingSource', () => ({ CLIMBING_SOURCE: 'live' }));
jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('@/lib/payloadRequest', () => ({ payloadRequest: jest.fn() }));

/** What the fake backend holds, by collection and by the unique field. */
let store: Record<string, Record<string, unknown>>;

/** Answers like Payload: lists a collection, and updates, creates or deletes a document. */
async function fakeBackend(path: string, method = 'GET', body?: Record<string, unknown>) {
  const { pathname, searchParams } = new URL(path, 'https://backend.test');
  const collection = (store[pathname.slice(1)] ??= {});
  if (method === 'GET') return { docs: Object.values(collection) };
  if (method === 'POST') {
    collection[String(body?.number ?? body?.date ?? body?.key)] = body;
    return { doc: body };
  }
  const [[, key]] = [...searchParams].filter(([name]) => name.startsWith('where'));
  const docs = key in collection ? [collection[key]] : [];
  if (method === 'DELETE') delete collection[key];
  else if (docs.length > 0) collection[key] = body;
  return { docs };
}

describe('climbing in Payload', () => {
  beforeEach(() => {
    store = {};
    jest.mocked(payloadRequest).mockReset().mockImplementation(fakeBackend as never);
  });

  it('reads back exactly what it stored', async () => {
    const sample = createClimbingSample('2026-12-22');
    await saveClimbing(sample);
    expect(await fetchClimbing()).toEqual(sample);
  });

  it('updates an entry instead of adding a second, and deletes it', async () => {
    const [climb] = Object.values(createClimbingSample('2026-12-22').climbs);
    await saveClimbing({ climbs: { [climb.key]: climb } });
    await saveClimbing({ climbs: { [climb.key]: { ...climb, name: 'Slab' } } });
    expect(Object.values((await fetchClimbing()).climbs)).toEqual([{ ...climb, name: 'Slab' }]);
    expect(jest.mocked(payloadRequest).mock.calls.filter(([, method]) => method === 'POST')).toHaveLength(1);

    await saveClimbing({ climbs: { [climb.key]: null } });
    expect((await fetchClimbing()).climbs).toEqual({});
  });

  it('fails if a request fails', async () => {
    jest.mocked(payloadRequest).mockRejectedValue(new Error('down'));
    await expect(fetchClimbing()).rejects.toThrow('down');
    await expect(saveClimbing({ climbs: { a: null } })).rejects.toThrow('down');
  });
});
