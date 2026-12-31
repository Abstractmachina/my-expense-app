import { ClimbingData, Cycle, WorkSet } from "@/lib/types/climbing";
import { getMonthDays } from "@/util/hours/dates";
import { getOutdoorDays, getTopGrade } from "./climbs";
import { GRADES, SLOPER_BENCHMARKS, SLOPER_BOULDERS } from "./constants";
import { getAverageFitness, getCycleDays, getCycleEnd, isInCycle, listCycles } from "./cycles";
import { formatWeight } from "./exercises";
import { getTestResults } from "./sessions";

export type SeasonLine = {
  name: string;
  /** The value of the picked cycle, else the latest one. */
  value: string;
  /** Compared with the test before it, or with the first test of the year if no cycle is picked. */
  change: string;
  /** One value per cycle of the year, null without a test. */
  values: (number | null)[];
  /** The cycle whose value is shown, as its place in `values`, or -1. */
  current: number;
};

/**
 * Lists the days of a year by month.
 *
 * @param year - The year.
 * @returns Twelve lists of day keys.
 */
export function getYearMonths(year: number): string[][] {
  return Array.from({ length: 12 }, (_, month) => getMonthDays(`${year}-${String(month + 1).padStart(2, "0")}-01`));
}

/**
 * Finds the first and last year there is something to see.
 *
 * @param data - The climbing data.
 * @param today - Today's day key; its year is always included.
 * @returns The two years.
 */
export function getYearRange(data: ClimbingData, today: string): [number, number] {
  const days = [
    today,
    ...listCycles(data).flatMap((cycle) => [cycle.start, getCycleEnd(cycle)]),
    ...Object.keys(data.sessions),
    ...getOutdoorDays(data),
  ].sort();
  return [Number(days[0].slice(0, 4)), Number(days[days.length - 1].slice(0, 4))];
}

/**
 * Counts the outdoor days of a cycle or a year.
 *
 * @param data - The climbing data.
 * @param within - The cycle or the year.
 * @returns The number of days.
 */
export function countOutdoorDays(data: ClimbingData, within: Cycle | number): number {
  return getOutdoorDays(data).filter((date) =>
    typeof within === "number" ? date.startsWith(`${within}-`) : isInCycle(within, date),
  ).length;
}

/**
 * Finds the hardest send of a cycle.
 *
 * @param data - The climbing data.
 * @param cycle - The cycle.
 * @returns The grade, or null without a dated send.
 */
export function getHardestSend(data: ClimbingData, cycle: Cycle): string | null {
  const sent = Object.values(data.climbs).filter((climb) =>
    climb.days.some((day) => day.sent && day.date !== null && isInCycle(cycle, day.date)),
  );
  return GRADES[getTopGrade(sent)] ?? null;
}

/**
 * Follows the test results and the fitness over the cycles of a year.
 *
 * @param data - The climbing data.
 * @param year - The year; a cycle belongs to the year it starts in.
 * @param picked - The number of the picked cycle, or null for the whole year.
 * @returns One line per result.
 */
export function getSeasonLines(data: ClimbingData, year: number, picked: number | null): SeasonLine[] {
  const cycles = listCycles(data);
  const results = cycles.map(
    (cycle): Record<string, WorkSet> =>
      getCycleDays(cycle)
        .map((date) => getTestResults(data.sessions[date]))
        .find((result) => Object.keys(result).length > 0) ?? {},
  );
  const isShown = cycles.map((cycle) => cycle.start.startsWith(`${year}-`));

  const line = (name: string, all: (number | null)[], format: (value: number) => string, digits = 0): SeasonLine => {
    const values = all.filter((_, i) => isShown[i]);
    const shown = cycles.filter((_, i) => isShown[i]);
    const current = picked === null ? values.findLastIndex((value) => value !== null) : shown.findIndex((cycle) => cycle.number === picked);
    const value = values[current] ?? null;
    if (value === null) return { name, value: "No test", change: "", values, current: -1 };

    // The test before the first cycle of a year is in the year before.
    const reference =
      picked === null
        ? values.findIndex((other) => other !== null) !== current
          ? values.find((other) => other !== null)
          : undefined
        : all.slice(0, cycles.findIndex((cycle) => cycle.number === picked)).findLast((other) => other !== null);
    const difference = reference == null ? null : Number((value - reference).toFixed(digits));
    const change =
      difference === null ? "" : difference > 0 ? `up ${difference}` : difference < 0 ? `down ${-difference}` : "same";
    return { name, value: format(value), change, values, current };
  };

  const read = (name: string, field: "kg" | "amount") => results.map((result) => result[name]?.[field] ?? null);
  const added = (kg: number) => (kg === 0 ? "0 kg" : formatWeight("Max hangs", kg));
  return [
    line("Max hangs", read("Max hangs", "kg"), added),
    line("Weighted pull-up", read("Weighted pull-up", "kg"), added),
    line("Deadlift, 5 reps", read("Deadlift", "kg"), (kg) => `${kg} kg`),
    line("Slopers", read(SLOPER_BENCHMARKS, "amount"), (sent) => `${sent} of ${SLOPER_BOULDERS}`),
    line("Average fitness", cycles.map((cycle) => getAverageFitness(data, getCycleDays(cycle))), (v) => v.toFixed(1), 1),
  ];
}
