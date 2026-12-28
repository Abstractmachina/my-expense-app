import { DaySlots } from "@/lib/types/hours";
import { Hour, HourCategory } from "@/payload-types";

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
 * Turns the blocks Payload stores into slots.
 *
 * @param blocks - The blocks of one day, in minutes since midnight.
 * @returns The day, or null if a block does not start and end on a quarter hour.
 */
export function blocksToSlots(blocks: NonNullable<Hour["blocks"]>): DaySlots | null {
  const slots = emptyDay();
  for (const { start, end, category } of blocks) {
    if (start % SLOT_MINUTES !== 0 || end % SLOT_MINUTES !== 0) return null;
    slots.fill(typeof category === "object" ? category.id : category, start / SLOT_MINUTES, end / SLOT_MINUTES);
  }
  return slots;
}

/**
 * Turns slots into the blocks Payload stores, one per run of the same category.
 *
 * @param slots - The full day.
 * @returns The blocks in order, in minutes since midnight.
 */
export function slotsToBlocks(slots: DaySlots): { start: number; end: number; category: number }[] {
  const blocks: { start: number; end: number; category: number }[] = [];
  slots.forEach((category, slot) => {
    if (category === null) return;
    const start = slot * SLOT_MINUTES;
    const last = blocks[blocks.length - 1];
    if (last?.end === start && last.category === category) last.end += SLOT_MINUTES;
    else blocks.push({ start, end: start + SLOT_MINUTES, category });
  });
  return blocks;
}

/**
 * Paints every slot between two slots, both included, in either order.
 *
 * @param slots - The day to start from. It is not changed.
 * @param from - The slot where the drag started.
 * @param to - The slot where the drag is now.
 * @param category - The id of the category to paint, or null to erase.
 * @returns The painted copy.
 */
export function fillSlots(slots: DaySlots, from: number, to: number, category: number | null): DaySlots {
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
 * @returns The slot count by category id. Categories without hours are left out.
 */
export function countByCategory(days: DaySlots[]): Partial<Record<number, number>> {
  const counts: Partial<Record<number, number>> = {};
  for (const slot of days.flat()) if (slot !== null) counts[slot] = (counts[slot] ?? 0) + 1;
  return counts;
}

/**
 * Picks the categories to list for a period: those in use, and archived ones only if they have hours in it.
 *
 * @param categories - All categories.
 * @param days - The days of the period.
 * @returns The categories to list, in the same order.
 */
export function getListedCategories(categories: HourCategory[], days: DaySlots[]): HourCategory[] {
  const counts = countByCategory(days);
  return categories.filter(({ id, archived }) => !archived || counts[id]);
}

/**
 * Counts all logged slots of a day.
 *
 * @param slots - The day to count.
 * @returns The number of slots that have a category.
 */
export function countLogged(slots: DaySlots): number {
  return slots.filter((slot) => slot !== null).length;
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
 * @param category - The id of the category being painted, or null when erasing.
 * @param categories - All categories, for their labels.
 * @returns The time range and a line about the change.
 */
export function describeDrag(
  base: DaySlots,
  from: number,
  to: number,
  category: number | null,
  categories: HourCategory[],
): { range: string; change: string } {
  const start = Math.min(from, to);
  const end = Math.max(from, to) + 1;
  const counts = countByCategory([base.slice(start, end)]);
  const lost = categories
    .filter(({ id }) => id !== category && counts[id])
    .map(({ id, label }) => `${formatSlotDuration(counts[id] ?? 0)} ${label}`)
    .join(", ");
  const painted = categories.find(({ id }) => id === category)?.label;

  const range = `${formatSlotTime(start)} to ${formatSlotTime(end)}`;
  if (category === null) return { range, change: lost ? `Clears ${lost}` : "Nothing to clear" };
  return { range, change: `${painted} ${formatSlotDuration(end - start)}${lost ? `, replaces ${lost}` : ""}` };
}

export type BlockLabel = { slot: number; span: number; text: string; color: string };

/**
 * Places one label per painted block, on the block's longest visible row.
 *
 * @param slots - The day to label.
 * @param startHour - The first visible hour.
 * @param hourCount - How many hours are visible.
 * @param categories - All categories, for their labels and colors.
 * @returns Each label with the slot it starts at, how many slots it can span and the color behind it.
 */
export function getBlockLabels(
  slots: DaySlots,
  startHour: number,
  hourCount: number,
  categories: HourCategory[],
): BlockLabel[] {
  const labels: BlockLabel[] = [];
  const firstSlot = startHour * SLOTS_PER_HOUR;
  const lastSlot = firstSlot + hourCount * SLOTS_PER_HOUR;

  for (let start = 0; start < slots.length; ) {
    const category = categories.find(({ id }) => id === slots[start]);
    let end = start;
    while (end < slots.length && slots[end] === slots[start]) end++;

    if (category) {
      let best = { slot: -1, span: 0 };
      for (let slot = Math.max(start, firstSlot); slot < Math.min(end, lastSlot); ) {
        const rowEnd = Math.min(end, (Math.floor(slot / SLOTS_PER_HOUR) + 1) * SLOTS_PER_HOUR);
        if (rowEnd - slot > best.span) best = { slot, span: rowEnd - slot };
        slot = rowEnd;
      }
      // A single slot is too narrow for the duration.
      const text = best.span > 1 ? `${category.label} ${formatSlotDuration(end - start)}` : category.label;
      if (best.span > 0) labels.push({ ...best, text, color: category.color });
    }
    start = end;
  }
  return labels;
}
