import { DaySlots, HOUR_CATEGORIES, HourCategory } from "@/lib/types/hours";

export const SLOT_MINUTES = 15;
export const SLOTS_PER_HOUR = 4;
export const SLOTS_PER_DAY = 96;

/**
 * Creates a day with nothing logged.
 *
 * @returns 96 empty slots.
 */
export function emptyDay(): DaySlots {
  return Array(SLOTS_PER_DAY).fill(null);
}

/**
 * Checks that a stored value is a complete, valid day.
 *
 * @param value - The parsed value to check.
 * @returns `true` if it holds 96 slots, each null or a known category.
 */
export function isDaySlots(value: unknown): value is DaySlots {
  return (
    Array.isArray(value) &&
    value.length === SLOTS_PER_DAY &&
    value.every((slot) => slot === null || HOUR_CATEGORIES.includes(slot))
  );
}

/**
 * Paints every slot between two slots, both included, in either order.
 *
 * @param slots - The day to start from. It is not changed.
 * @param from - The slot where the drag started.
 * @param to - The slot where the drag is now.
 * @param category - The category to paint, or null to erase.
 * @returns The painted copy.
 */
export function fillSlots(slots: DaySlots, from: number, to: number, category: HourCategory | null): DaySlots {
  return slots.slice().fill(category, Math.min(from, to), Math.max(from, to) + 1);
}

/**
 * Formats a slot as its start time.
 *
 * @param slot - The slot index; 96 gives "24:00".
 * @returns The time, e.g. "09:15".
 */
export function formatSlotTime(slot: number): string {
  const minutes = slot * SLOT_MINUTES;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/**
 * Formats a number of slots as a duration.
 *
 * @param count - How many slots.
 * @returns The duration, e.g. "2h 15m" or "45m".
 */
export function formatSlotDuration(count: number): string {
  const minutes = count * SLOT_MINUTES;
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

/**
 * Counts the slots logged for each category.
 *
 * @param days - The days to add up.
 * @returns The slot count per category, 0 included.
 */
export function countByCategory(days: DaySlots[]): Record<HourCategory, number> {
  const counts: Record<HourCategory, number> = { PhD: 0, Coding: 0, Reading: 0, Admin: 0 };
  for (const slot of days.flat()) if (slot) counts[slot]++;
  return counts;
}

/**
 * Counts all logged slots of a day.
 *
 * @param slots - The day to count.
 * @returns The number of slots that have a category.
 */
export function countLogged(slots: DaySlots): number {
  return slots.filter(Boolean).length;
}

/**
 * Describes the average day of a week or month.
 *
 * @param fullDays - The finished days, those with nothing logged included.
 * @param isCurrent - Whether the period is still running, so that today is left out.
 * @returns E.g. "5h 15m a day on average, before today".
 */
export function describeAverage(fullDays: DaySlots[], isCurrent: boolean): string {
  if (fullDays.length === 0) return "No full day yet";
  const average = Math.round(countLogged(fullDays.flat()) / fullDays.length);
  return `${formatSlotDuration(average)} a day on average${isCurrent ? ", before today" : ""}`;
}

/**
 * Describes a drag in progress: what it paints and what it overwrites.
 *
 * @param base - The day as it was before the drag.
 * @param from - The slot where the drag started.
 * @param to - The slot where the drag is now.
 * @param category - The category being painted, or null when erasing.
 * @returns The time range and a line about the change.
 */
export function describeDrag(
  base: DaySlots,
  from: number,
  to: number,
  category: HourCategory | null,
): { range: string; change: string } {
  const start = Math.min(from, to);
  const end = Math.max(from, to) + 1;
  const counts = countByCategory([base.slice(start, end)]);
  const lost = HOUR_CATEGORIES.filter((name) => name !== category && counts[name] > 0)
    .map((name) => `${formatSlotDuration(counts[name])} ${name}`)
    .join(", ");

  const range = `${formatSlotTime(start)} to ${formatSlotTime(end)}`;
  if (!category) return { range, change: lost ? `Clears ${lost}` : "Nothing to clear" };
  return { range, change: `${category} ${formatSlotDuration(end - start)}${lost ? `, replaces ${lost}` : ""}` };
}

export type BlockLabel = { slot: number; span: number; text: string };

/**
 * Places one label per painted block, on the block's longest visible row.
 *
 * @param slots - The day to label.
 * @param startHour - The first visible hour.
 * @param hourCount - How many hours are visible.
 * @returns Each label with the slot it starts at and how many slots it can span.
 */
export function getBlockLabels(slots: DaySlots, startHour: number, hourCount: number): BlockLabel[] {
  const labels: BlockLabel[] = [];
  const firstSlot = startHour * SLOTS_PER_HOUR;
  const lastSlot = firstSlot + hourCount * SLOTS_PER_HOUR;

  for (let start = 0; start < slots.length; ) {
    const category = slots[start];
    let end = start;
    while (end < slots.length && slots[end] === category) end++;

    if (category) {
      let best = { slot: -1, span: 0 };
      for (let slot = Math.max(start, firstSlot); slot < Math.min(end, lastSlot); ) {
        const rowEnd = Math.min(end, (Math.floor(slot / SLOTS_PER_HOUR) + 1) * SLOTS_PER_HOUR);
        if (rowEnd - slot > best.span) best = { slot, span: rowEnd - slot };
        slot = rowEnd;
      }
      // A single slot is too narrow for the duration.
      const text = best.span > 1 ? `${category} ${formatSlotDuration(end - start)}` : category;
      if (best.span > 0) labels.push({ ...best, text });
    }
    start = end;
  }
  return labels;
}
