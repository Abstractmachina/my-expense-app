import qs from "qs";

import { CLIMBING_SOURCE } from "@/lib/climbingSource";
import { saveClimbingMock } from "@/lib/mocks/climbingMock";
import { payloadRequest } from "@/lib/payloadRequest";
import { ClimbingChange, Cycle } from "@/lib/types/climbing";
import { PLANNED_TYPES } from "@/util/climbing/constants";

/**
 * Turns a cycle into the form Payload stores.
 *
 * @param cycle - The cycle.
 * @returns The fields of the document.
 */
export function toCycleFields({ roundDays, exercises, targets, planned, ...cycle }: Cycle) {
  return {
    ...cycle,
    roundDays: roundDays.map((type) => ({ type })),
    exercises: PLANNED_TYPES.flatMap((session) => exercises[session].map((exercise) => ({ session, ...exercise }))),
    targets: Object.entries(targets).map(([name, perRound]) => ({ name, perRound })),
    plannedDays: Object.entries(planned)
      .sort()
      .map(([date, type]) => ({ date, type })),
  };
}

/**
 * Stores or deletes one document, found by a field of its own. Safe to repeat.
 *
 * @param slug - The Payload collection.
 * @param field - The unique field.
 * @param key - Its value.
 * @param fields - The whole document, or null to delete it.
 * @returns Resolves once it is stored.
 * @throws If a request fails.
 */
async function put(slug: string, field: string, key: string, fields: object | null): Promise<void> {
  const path = `${slug}${qs.stringify({ where: { [field]: { equals: key } }, depth: 0 }, { addQueryPrefix: true })}`;
  if (!fields) {
    await payloadRequest(path, "DELETE");
    return;
  }
  const { docs } = await payloadRequest<{ docs: unknown[] }>(path, "PATCH", fields);
  if (docs.length === 0) await payloadRequest(`${slug}?depth=0`, "POST", fields);
}

/**
 * Saves a change of the climbing data. Safe to repeat, since every entry is stored as a whole.
 *
 * @param change - The entries to store or delete.
 * @returns Resolves once all are stored.
 * @throws If a request fails.
 */
export async function saveClimbing(change: ClimbingChange): Promise<void> {
  if (CLIMBING_SOURCE === "mock") return saveClimbingMock(change);

  for (const [number, cycle] of Object.entries(change.cycles ?? {})) {
    await put("climbCycles", "number", number, cycle && toCycleFields(cycle));
  }
  for (const [date, session] of Object.entries(change.sessions ?? {})) {
    await put("climbSessions", "date", date, session && { ...session, removed: session.removed.map((name) => ({ name })) });
  }
  for (const [key, climb] of Object.entries(change.climbs ?? {})) await put("climbs", "key", key, climb);
}
