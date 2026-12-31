import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { defaultShouldDehydrateQuery, onlineManager, QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProviderProps } from "@tanstack/react-query-persist-client";
import { addNetworkStateListener, getNetworkStateAsync, NetworkState, NetworkStateType } from "expo-network";

import { saveClimbingOptions } from "@/lib/mutations/climbingMutations";
import { saveHoursDayOptions } from "@/lib/mutations/hoursMutations";
import { SAVE_CLIMBING_KEY } from "@/lib/queries/climbingQueries";
import { SAVE_HOURS_KEY } from "@/lib/queries/hoursQueries";

// The queries that also work offline, by the first part of their key.
const OFFLINE_QUERIES = ["hours", "hourCategories", "climbing"];
// The saves that are kept until they are through.
const OFFLINE_SAVES = [SAVE_HOURS_KEY, SAVE_CLIMBING_KEY];

/**
 * Creates the app's query client. Hours and climbing work offline; everything else fails right away without a connection.
 *
 * @returns The client.
 */
export function createQueryClient(): QueryClient {
  const client = new QueryClient({
    defaultOptions: { queries: { networkMode: "always" }, mutations: { networkMode: "always" } },
  });
  for (const key of OFFLINE_QUERIES) {
    // Never dropped from memory, because that would drop them from the phone's storage too.
    client.setQueryDefaults([key], { networkMode: "online", gcTime: Infinity });
  }
  // Functions cannot be stored, so restored saves get theirs from here.
  client.setMutationDefaults(SAVE_HOURS_KEY, saveHoursDayOptions);
  client.setMutationDefaults(SAVE_CLIMBING_KEY, saveClimbingOptions);
  return client;
}

/** What is kept on the phone: loaded hours, their categories, climbing data and the saves that are not through yet. */
export const persistOptions: PersistQueryClientProviderProps["persistOptions"] = {
  persister: createAsyncStoragePersister({ storage: AsyncStorage, throttleTime: 100 }),
  // Unsent saves must not expire.
  maxAge: Infinity,
  dehydrateOptions: {
    shouldDehydrateQuery: (query) =>
      defaultShouldDehydrateQuery(query) && OFFLINE_QUERIES.includes(String(query.queryKey[0])),
    // Also those being sent right now, since the app may be closed before the answer.
    shouldDehydrateMutation: ({ options, state }) =>
      OFFLINE_SAVES.some((key) => key[0] === options.mutationKey?.[0]) && state.status === "pending",
  },
};

/**
 * Sends the saves restored from an earlier run, or queues them until there is a connection.
 *
 * @param client - The client they were restored into.
 * @returns Nothing; the saves report their own errors.
 */
export function resumeSaves(client: QueryClient): void {
  for (const mutationKey of OFFLINE_SAVES) {
    for (const mutation of client.getMutationCache().findAll({ mutationKey, status: "pending" })) {
      mutation.continue().catch(() => {});
    }
  }
}

/**
 * Tells react-query whether the phone has a connection, which it cannot detect itself in React Native.
 *
 * @returns Nothing.
 */
export function watchConnection(): void {
  onlineManager.setEventListener((setOnline) => {
    // An unknown connection counts as online: a failing request is retried, but a wrong "offline" would never end.
    const update = ({ type }: NetworkState) => setOnline(type !== NetworkStateType.NONE);
    getNetworkStateAsync().then(update).catch(() => {});
    const subscription = addNetworkStateListener(update);
    return () => subscription.remove();
  });
}
