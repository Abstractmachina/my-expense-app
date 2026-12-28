import { QueryClient, queryOptions, useQueries, useQuery } from "@tanstack/react-query";

import { DaySlots, HoursMonth } from "@/lib/types/hours";
import { emptyDay } from "@/util/hours/slots";
import { fetchHoursMonth } from "../fetchers/hoursFetchers";

/** Marks the mutations that save a day. */
export const SAVE_HOURS_KEY = ["saveHoursDay"];

export type SaveHoursVariables = { dateKey: string; slots: DaySlots };

/**
 * Loads a month and puts the saves that the response may have missed on top, so that a reload never hides a stroke.
 *
 * @param client - The query client holding the saves.
 * @param monthKey - The month as "yyyy-mm".
 * @returns The month as it is once all saves are through.
 * @throws If the request fails.
 */
async function loadMonth(client: QueryClient, monthKey: string): Promise<HoursMonth> {
  const cache = client.getMutationCache();
  const startedAt = Date.now();
  const waiting = cache.findAll({ mutationKey: SAVE_HOURS_KEY, status: "pending" });

  const month = await fetchHoursMonth(monthKey);

  for (const mutation of cache.findAll({ mutationKey: SAVE_HOURS_KEY })) {
    const { status, submittedAt, variables } = mutation.state;
    if (status === "error" || !(waiting.includes(mutation) || submittedAt >= startedAt)) continue;
    const { dateKey, slots } = variables as SaveHoursVariables;
    if (dateKey.startsWith(monthKey)) month[dateKey] = slots;
  }
  return month;
}

/**
 * Query settings for the month of a day, shared by all views so they read the same cache entry.
 *
 * @param dateKey - Any day of the month, as "yyyy-mm-dd".
 * @returns The react-query options.
 */
export function hoursMonthOptions(dateKey: string) {
  const monthKey = dateKey.slice(0, 7);
  return queryOptions({
    queryKey: ["hours", monthKey],
    queryFn: ({ client }) => loadMonth(client, monthKey),
  });
}

/**
 * Loads the hours of one day.
 *
 * @param dateKey - The day as "yyyy-mm-dd".
 * @returns The day's slots once known, and why they are missing otherwise.
 */
export function useHoursDayQuery(dateKey: string): { data?: DaySlots; isError: boolean; isOffline: boolean } {
  const { data: month, isError, isPaused } = useQuery(hoursMonthOptions(dateKey));
  const day = month && (dateKey in month ? month[dateKey] : emptyDay());
  return { data: day ?? undefined, isError: day === null || (!month && isError), isOffline: !month && isPaused };
}

/**
 * Loads the hours of several days.
 *
 * @param dateKeys - The days as "yyyy-mm-dd".
 * @returns The days in the same order, empty where unknown, and whether any of them could not be loaded.
 */
export function useHoursDaysQuery(dateKeys: string[]): {
  days: { dateKey: string; slots: DaySlots }[];
  isIncomplete: boolean;
} {
  // One day per month is enough to load it.
  const months = [...new Map(dateKeys.map((dateKey) => [dateKey.slice(0, 7), dateKey])).values()];
  const queries = useQueries({ queries: months.map(hoursMonthOptions) });
  const loaded: HoursMonth = Object.assign({}, ...queries.map((query) => query.data));

  return {
    days: dateKeys.map((dateKey) => ({ dateKey, slots: loaded[dateKey] ?? emptyDay() })),
    isIncomplete:
      queries.some((query) => !query.data && (query.isError || query.isPaused)) ||
      dateKeys.some((dateKey) => loaded[dateKey] === null),
  };
}
