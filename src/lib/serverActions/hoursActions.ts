import * as SecureStore from "expo-secure-store";

import { hoursStorageKey } from "@/lib/fetchers/hoursFetchers";
import { DaySlots } from "@/lib/types/hours";

/**
 * Saves the hours of one day, replacing what was there.
 *
 * @param dateKey - The day as "yyyy-mm-dd".
 * @param slots - The full day.
 * @returns Resolves once the day is stored.
 * @throws If the device storage refuses the write.
 */
export async function saveHoursDay(dateKey: string, slots: DaySlots): Promise<void> {
  // shortcut: hours live on this device only, replace with the Payload request once the collection exists
  await SecureStore.setItemAsync(hoursStorageKey(dateKey), JSON.stringify(slots));
}
