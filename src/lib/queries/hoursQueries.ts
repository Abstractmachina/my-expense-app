import { queryOptions, useQueries, useQuery } from "@tanstack/react-query";

import { fetchHoursDay } from "../fetchers/hoursFetchers";

/**
 * Query settings for one day, shared by the day, week and month views so all read the same cache entry.
 *
 * @param dateKey - The day as "yyyy-mm-dd".
 * @returns The react-query options.
 */
export function hoursDayOptions(dateKey: string) {
  return queryOptions({
    queryKey: ["hours", dateKey],
    queryFn: () => fetchHoursDay(dateKey),
    // Only this app writes hours, and saving updates the cache, so a reload could only race with a save.
    staleTime: Infinity,
  });
}

/**
 * Loads the hours of one day.
 *
 * @param dateKey - The day as "yyyy-mm-dd".
 * @returns The react-query result holding the day's slots.
 */
export function useHoursDayQuery(dateKey: string) {
  return useQuery(hoursDayOptions(dateKey));
}

/**
 * Loads the hours of several days.
 *
 * @param dateKeys - The days as "yyyy-mm-dd".
 * @returns One react-query result per day, in the same order.
 */
export function useHoursDaysQuery(dateKeys: string[]) {
  return useQueries({ queries: dateKeys.map(hoursDayOptions) });
}
