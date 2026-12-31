import { ClimbingChange, ClimbingData } from "@/lib/types/climbing";

const PARTS = ["cycles", "sessions", "climbs"] as const;

export const EMPTY_CLIMBING: ClimbingData = { cycles: {}, sessions: {}, climbs: {} };

/**
 * Puts a change on top of the data.
 *
 * @param data - The data before; it is not modified.
 * @param change - The entries to store or delete.
 * @returns The data after.
 */
export function applyChange(data: ClimbingData, change: ClimbingChange): ClimbingData {
  const merge = (part: (typeof PARTS)[number]) =>
    Object.fromEntries(Object.entries({ ...data[part], ...change[part] }).filter(([, entry]) => entry !== null));
  // The entries keep their own type, which fromEntries cannot express.
  return { cycles: merge("cycles"), sessions: merge("sessions"), climbs: merge("climbs") } as ClimbingData;
}

/**
 * Makes the change that takes another one back.
 *
 * @param data - The data before the change.
 * @param change - The change to take back.
 * @returns The opposite change.
 */
export function invertChange(data: ClimbingData, change: ClimbingChange): ClimbingChange {
  const before = (part: (typeof PARTS)[number]) =>
    Object.fromEntries(Object.keys(change[part] ?? {}).map((key) => [key, data[part][key] ?? null]));
  return { cycles: before("cycles"), sessions: before("sessions"), climbs: before("climbs") } as ClimbingChange;
}
