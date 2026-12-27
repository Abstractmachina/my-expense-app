import * as SecureStore from "expo-secure-store";

import { DaySlots } from "@/lib/types/hours";
import { emptyDay, isDaySlots } from "@/util/hours/slots";

/**
 * Names the SecureStore entry that holds one day of hours.
 *
 * @param dateKey - The day as "yyyy-mm-dd".
 * @returns The storage key.
 */
export function hoursStorageKey(dateKey: string): string {
  return `hours_${dateKey}`;
}

/**
 * Loads the hours logged on one day.
 *
 * @param dateKey - The day as "yyyy-mm-dd".
 * @returns The day's slots, all empty if nothing was saved.
 * @throws If the saved day cannot be read, so that it is not overwritten as if it were empty.
 */
export async function fetchHoursDay(dateKey: string): Promise<DaySlots> {
  // shortcut: hours live on this device only, replace with the Payload request once the collection exists
  const saved = await SecureStore.getItemAsync(hoursStorageKey(dateKey));
  if (saved === null) return emptyDay();

  const slots: unknown = JSON.parse(saved);
  if (!isDaySlots(slots)) throw new Error(`Saved hours for ${dateKey} are not valid`);
  return slots;
}
