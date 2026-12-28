import { fetchHourCategories } from '@/lib/fetchers/hourCategoriesFetchers';
import { payloadRequest } from '@/lib/payloadRequest';

jest.mock('@/lib/payloadRequest', () => ({ payloadRequest: jest.fn() }));

describe('fetchHourCategories', () => {
  it('returns all categories in display order', async () => {
    const docs = [{ id: 1, label: 'PhD' }];
    jest.mocked(payloadRequest).mockResolvedValue({ docs });
    expect(await fetchHourCategories()).toBe(docs);
    expect(payloadRequest).toHaveBeenCalledWith('hourCategories?sort=order&depth=0&pagination=false');
  });
});
