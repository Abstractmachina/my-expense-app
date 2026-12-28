import { PayloadError, payloadRequest } from '@/lib/payloadRequest';

jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn(async () => 'secret-key') }));

describe('payloadRequest', () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    process.env.EXPO_PUBLIC_BACKEND_URL = 'https://payload.test';
    fetchMock.mockReset();
    global.fetch = fetchMock;
  });

  it('sends the body with the stored key and returns the response', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ docs: [] }) });

    expect(await payloadRequest('hours', 'PATCH', { blocks: [] })).toEqual({ docs: [] });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://payload.test/api/hours',
      expect.objectContaining({
        method: 'PATCH',
        body: '{"blocks":[]}',
        headers: expect.objectContaining({ Authorization: 'users API-Key secret-key' }),
      }),
    );
  });

  it('throws the status the backend answered with', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 403, statusText: 'Forbidden' });
    const error = await payloadRequest('hours').catch((e) => e);
    expect(error).toBeInstanceOf(PayloadError);
    expect(error).toMatchObject({ status: 403, message: 'The server answered 403 Forbidden' });
  });

  it('gives up on a request without an answer', async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementation(
      (_url, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted')))),
    );
    const result = expect(payloadRequest('hours')).rejects.toThrow('aborted');
    await jest.advanceTimersByTimeAsync(30_000);
    await result;
    jest.useRealTimers();
  });
});
