import qs from "qs";

import { payloadRequest } from "@/lib/payloadRequest";
import { DaySlots } from "@/lib/types/hours";
import { Hour } from "@/payload-types";
import { slotsToBlocks } from "@/util/hours/slots";

/**
 * Saves the hours of one day in Payload, replacing what was there. Safe to repeat.
 *
 * @param dateKey - The day as "yyyy-mm-dd".
 * @param slots - The full day.
 * @returns Resolves once the day is stored.
 * @throws If a request fails.
 */
export async function saveHoursDay(dateKey: string, slots: DaySlots): Promise<void> {
  const blocks = slotsToBlocks(slots);
  const query = qs.stringify({ where: { date: { equals: dateKey } }, depth: 0 }, { addQueryPrefix: true });

  const { docs } = await payloadRequest<{ docs: Hour[] }>(`hours${query}`, "PATCH", { blocks });
  if (docs.length === 0) await payloadRequest("hours?depth=0", "POST", { date: dateKey, blocks });
}
