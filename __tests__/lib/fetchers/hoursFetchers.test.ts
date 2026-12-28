import { fetchHoursMonth } from '@/lib/fetchers/hoursFetchers';
import { payloadRequest } from '@/lib/payloadRequest';
import { emptyDay, fillSlots } from '@/util/hours/slots';

jest.mock('@/lib/payloadRequest', () => ({ payloadRequest: jest.fn() }));

describe('fetchHoursMonth', () => {
  it('asks for the whole month and returns its days, with null for one it cannot show', async () => {
    jest.mocked(payloadRequest).mockResolvedValue({
      docs: [
        { date: '2026-12-22', blocks: [{ start: 540, end: 600, category: 1 }] },
        { date: '2026-12-21', blocks: null },
        { date: '2026-12-20', blocks: [{ start: 541, end: 600, category: 1 }] },
      ],
    });

    expect(await fetchHoursMonth('2026-12')).toEqual({
      '2026-12-22': fillSlots(emptyDay(), 36, 39, 1),
      '2026-12-21': emptyDay(),
      '2026-12-20': null,
    });

    const query = new URLSearchParams(jest.mocked(payloadRequest).mock.calls[0][0].replace('hours?', ''));
    expect(Object.fromEntries(query)).toEqual({
      'where[date][greater_than_equal]': '2026-12-01',
      'where[date][less_than_equal]': '2026-12-31',
      depth: '0',
      pagination: 'false',
    });
  });
});
