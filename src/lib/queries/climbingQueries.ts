import { QueryClient, queryOptions, useQuery } from "@tanstack/react-query";

import { CLIMBING_SOURCE } from "@/lib/climbingSource";
import { ClimbingChange, ClimbingData } from "@/lib/types/climbing";
import { applyChange } from "@/util/climbing/changes";
import { fetchClimbing } from "../fetchers/climbingFetchers";

/** Marks the mutations that save climbing data. */
export const SAVE_CLIMBING_KEY = ["saveClimbing", CLIMBING_SOURCE];

/**
 * Loads the data and puts the saves that the response may have missed on top, so that a reload never hides an entry.
 *
 * @param client - The query client holding the saves.
 * @returns The data as it is once all saves are through.
 * @throws If a request fails.
 */
async function loadClimbing(client: QueryClient): Promise<ClimbingData> {
  const cache = client.getMutationCache();
  const startedAt = Date.now();
  const waiting = cache.findAll({ mutationKey: SAVE_CLIMBING_KEY, status: "pending" });

  const data = await fetchClimbing();

  return cache
    .findAll({ mutationKey: SAVE_CLIMBING_KEY })
    .filter((mutation) => waiting.includes(mutation) || mutation.state.submittedAt >= startedAt)
    .reduce((result, mutation) => applyChange(result, mutation.state.variables as ClimbingChange), data);
}

/** Query settings of the climbing data, one entry for all screens. */
export const climbingOptions = queryOptions({
  queryKey: ["climbing", CLIMBING_SOURCE],
  queryFn: ({ client }) => loadClimbing(client),
});

/**
 * Loads all climbing data.
 *
 * @returns The react-query result.
 */
export function useClimbingQuery() {
  return useQuery(climbingOptions);
}
