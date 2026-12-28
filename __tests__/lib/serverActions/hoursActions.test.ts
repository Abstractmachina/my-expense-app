import { payloadRequest } from '@/lib/payloadRequest';
import { saveHoursDay } from '@/lib/serverActions/hoursActions';
import { emptyDay, fillSlots } from '@/util/hours/slots';

jest.mock('@/lib/payloadRequest', () => ({ payloadRequest: jest.fn() }));

const request = jest.mocked(payloadRequest);
const slots = fillSlots(emptyDay(), 36, 39, 1);
const blocks = [{ start: 540, end: 600, category: 1 }];

describe('saveHoursDay', () => {
  beforeEach(() => request.mockReset());

  it('updates the day by its date', async () => {
    request.mockResolvedValue({ docs: [{ id: 7 }] });
    await saveHoursDay('2026-12-22', slots);
    expect(request).toHaveBeenCalledTimes(1);
    const [path, method, body] = request.mock.calls[0];
    expect(decodeURIComponent(path)).toBe('hours?where[date][equals]=2026-12-22&depth=0');
    expect([method, body]).toEqual(['PATCH', { blocks }]);
  });

  it('creates a day that does not exist yet', async () => {
    request.mockResolvedValue({ docs: [] });
    await saveHoursDay('2026-12-22', slots);
    expect(request).toHaveBeenLastCalledWith('hours?depth=0', 'POST', { date: '2026-12-22', blocks });
  });
});
