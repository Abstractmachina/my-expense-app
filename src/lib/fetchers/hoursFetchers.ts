import qs from "qs";

import { payloadRequest } from "@/lib/payloadRequest";
import { HoursMonth } from "@/lib/types/hours";
import { Hour } from "@/payload-types";
import { blocksToSlots } from "@/util/hours/slots";

/**
 * Loads the hours logged in one month from Payload.
 *
 * @param monthKey - The month as "yyyy-mm".
 * @returns The logged days. A day with times off the quarter hour is null, so that it is not overwritten.
 * @throws If the request fails.
 */
export async function fetchHoursMonth(monthKey: string): Promise<HoursMonth> {
  const query = qs.stringify(
    {
      // Days are text in Payload, so "-31" is a safe end for every month.
      where: { date: { greater_than_equal: `${monthKey}-01`, less_than_equal: `${monthKey}-31` } },
      depth: 0,
      pagination: false,
    },
    { addQueryPrefix: true },
  );
  const { docs } = await payloadRequest<{ docs: Hour[] }>(`hours${query}`);
  return Object.fromEntries(docs.map((day) => [day.date, blocksToSlots(day.blocks ?? [])]));
}
