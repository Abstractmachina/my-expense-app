import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React, { PropsWithChildren } from 'react';

import { fetchHourCategories } from '@/lib/fetchers/hourCategoriesFetchers';
import { useHourCategoriesQuery } from '@/lib/queries/hourCategoriesQueries';

jest.mock('@/lib/fetchers/hourCategoriesFetchers', () => ({ fetchHourCategories: jest.fn() }));

describe('useHourCategoriesQuery', () => {
  it('returns the categories', async () => {
    jest.mocked(fetchHourCategories).mockResolvedValue([]);
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    const { result } = await renderHook(() => useHourCategoriesQuery(), {
      wrapper: ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    });
    await waitFor(() => expect(result.current.data).toEqual([]));
  });
});
