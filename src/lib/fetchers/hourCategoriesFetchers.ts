import { payloadRequest } from "@/lib/payloadRequest";
import { HourCategory } from "@/payload-types";

/**
 * Loads all hour categories from Payload, archived ones included, because old hours still use them.
 *
 * @returns The categories in display order.
 * @throws If the request fails.
 */
export async function fetchHourCategories(): Promise<HourCategory[]> {
  const { docs } = await payloadRequest<{ docs: HourCategory[] }>("hourCategories?sort=order&depth=0&pagination=false");
  return docs;
}
