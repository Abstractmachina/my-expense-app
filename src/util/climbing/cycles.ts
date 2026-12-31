import dateFormat from "dateformat";

import { ClimbingChange, ClimbingData, Cycle, Session, SessionType } from "@/lib/types/climbing";
import { addDays, daysBetween, fromDateKey } from "@/util/hours/dates";
import {
  DEFAULT_ROUND,
  DEFAULT_ROUNDS,
  DEFAULT_SESSIONS,
  DEFAULT_TARGETS,
  MAX_ROUNDS,
  MIN_ROUNDS,
  REST_DAYS,
  SESSION_TYPES,
  SKILL_FOCUSES,
} from "./constants";
import { createPlanExercise } from "./exercises";

/** The part of a cycle that is edited in the plan. The planned days follow from it. */
export type PlanDraft = Omit<Cycle, "planned">;

/**
 * Formats a day without its weekday.
 *
 * @param date - The day as "yyyy-mm-dd".
 * @returns E.g. "30 Nov".
 */
export function formatShortDay(date: string): string {
  return dateFormat(fromDateKey(date), "d mmm");
}

/**
 * Formats a day with its weekday.
 *
 * @param date - The day as "yyyy-mm-dd".
 * @returns E.g. "Mon 30 Nov".
 */
export function formatDay(date: string): string {
  return dateFormat(fromDateKey(date), "ddd d mmm");
}

/**
 * Counts the days of a cycle.
 *
 * @param cycle - The cycle.
 * @returns Its length in days.
 */
export function getCycleLength({ rounds, roundDays }: PlanDraft): number {
  return rounds * roundDays.length;
}

/**
 * Finds the last day of a cycle.
 *
 * @param cycle - The cycle.
 * @returns The day as "yyyy-mm-dd".
 */
export function getCycleEnd(cycle: PlanDraft): string {
  return addDays(cycle.start, getCycleLength(cycle) - 1);
}

/**
 * Finds the first day the next cycle may start, after the free days.
 *
 * @param cycle - The cycle before it.
 * @returns The day as "yyyy-mm-dd".
 */
export function getEarliestNextStart(cycle: PlanDraft): string {
  return addDays(getCycleEnd(cycle), REST_DAYS + 1);
}

/**
 * Lists the days of a cycle.
 *
 * @param cycle - The cycle.
 * @returns The day keys, first to last.
 */
export function getCycleDays(cycle: PlanDraft): string[] {
  return Array.from({ length: getCycleLength(cycle) }, (_, i) => addDays(cycle.start, i));
}

/**
 * Checks whether a day lies in a cycle.
 *
 * @param cycle - The cycle.
 * @param date - The day.
 * @returns `true` if it does.
 */
export function isInCycle(cycle: PlanDraft, date: string): boolean {
  return date >= cycle.start && date <= getCycleEnd(cycle);
}

/**
 * Lists all cycles in order.
 *
 * @param data - The climbing data.
 * @returns The cycles, first to last.
 */
export function listCycles(data: ClimbingData): Cycle[] {
  return Object.values(data.cycles).sort((a, b) => a.number - b.number);
}

/**
 * Finds the cycle to open with: the running one, else the next, else the last.
 *
 * @param cycles - All cycles in order.
 * @param today - Today's day key.
 * @returns The cycle, or undefined if there is none.
 */
export function getCurrentCycle(cycles: Cycle[], today: string): Cycle | undefined {
  return cycles.find((cycle) => today <= getCycleEnd(cycle)) ?? cycles[cycles.length - 1];
}

/**
 * Checks whether training has begun: something is ticked, rated, noted or finished.
 *
 * @param session - The session of a day, if any.
 * @returns `true` if there is something that must not get lost.
 */
export function isStarted(session: Session | undefined): boolean {
  return (
    !!session &&
    (session.finished ||
      session.fitness !== null ||
      session.comment !== "" ||
      session.skillDone !== null ||
      session.exercises.some(({ sets }) => sets.some(({ done }) => done)))
  );
}

/**
 * Finds the session type of a day: what was trained, else what is planned.
 *
 * @param data - The climbing data.
 * @param cycle - The cycle the day lies in, if any.
 * @param date - The day.
 * @returns The type, or null on a rest day.
 */
export function getDayType(data: ClimbingData, cycle: Cycle | undefined, date: string): SessionType | null {
  const session = data.sessions[date];
  return isStarted(session) ? session.type : (cycle?.planned[date] ?? null);
}

/**
 * Checks whether a type counts towards the plan. Free and outdoor days never do, so they are never missed.
 *
 * @param type - The planned type, if any.
 * @returns `true` if skipping it means missing a session.
 */
export function isBinding(type: SessionType | null | undefined): boolean {
  return !!type && type !== "free" && type !== "outdoor";
}

/**
 * Checks whether a planned session was missed. Today is never missed.
 *
 * @param data - The climbing data.
 * @param cycle - The cycle the day lies in.
 * @param date - The day.
 * @param today - Today's day key.
 * @returns `true` if it was planned before today and not finished.
 */
export function isMissed(data: ClimbingData, cycle: Cycle, date: string, today: string): boolean {
  return date < today && isBinding(cycle.planned[date]) && !data.sessions[date]?.finished;
}

/**
 * Averages the fitness scores of finished sessions.
 *
 * @param data - The climbing data.
 * @param dates - The days to look at.
 * @returns The average, or null if there is none.
 */
export function getAverageFitness(data: ClimbingData, dates: string[]): number | null {
  const scores = dates.flatMap((date) => {
    const session = data.sessions[date];
    return session?.finished && session.fitness ? [session.fitness] : [];
  });
  return scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null;
}

/**
 * Compares what was trained with what was planned.
 *
 * @param data - The climbing data.
 * @param cycles - The cycles the days lie in.
 * @param dates - The days to look at.
 * @param today - Today's day key.
 * @returns The finished sessions, the missed ones, and the share of the plan done so far (null if nothing is due).
 */
export function getPlanProgress(
  data: ClimbingData,
  cycles: Cycle[],
  dates: string[],
  today: string,
): { done: number; missed: number; share: number | null } {
  const planned: Record<string, SessionType> = Object.assign({}, ...cycles.map((cycle) => cycle.planned));
  const isDone = (date: string) => !!data.sessions[date]?.finished;
  const due = dates.filter((date) => isBinding(planned[date]) && (isDone(date) || date < today));
  const kept = due.filter(isDone).length;
  return { done: dates.filter(isDone).length, missed: due.length - kept, share: due.length ? kept / due.length : null };
}

/**
 * Fills in the days of a cycle from its round. Day 1 is always a test.
 *
 * @param cycle - The cycle.
 * @returns The planned sessions by day.
 */
export function buildPlannedDays(cycle: PlanDraft): Record<string, SessionType> {
  const planned: Record<string, SessionType> = {};
  getCycleDays(cycle).forEach((date, i) => {
    const type = i === 0 ? "test" : cycle.roundDays[i % cycle.roundDays.length];
    if (type) planned[date] = type;
  });
  return planned;
}

/**
 * Makes the draft of a cycle that does not exist yet, with the plan of the one before it.
 *
 * @param previous - The last cycle, if any.
 * @param today - Today's day key.
 * @returns The draft, starting on the first allowed day.
 */
export function createDraft(previous: Cycle | undefined, today: string): PlanDraft {
  if (previous) {
    const { planned, ...plan } = previous;
    const earliest = getEarliestNextStart(previous);
    return { ...plan, number: previous.number + 1, rounds: DEFAULT_ROUNDS, start: earliest > today ? earliest : today };
  }
  return {
    number: 1,
    start: today,
    rounds: DEFAULT_ROUNDS,
    roundDays: DEFAULT_ROUND,
    easyLastRound: true,
    skillFocus: SKILL_FOCUSES[0],
    exercises: {
      strength: DEFAULT_SESSIONS.strength.map(createPlanExercise),
      power: DEFAULT_SESSIONS.power.map(createPlanExercise),
      powerEndurance: DEFAULT_SESSIONS.powerEndurance.map(createPlanExercise),
    },
    targets: DEFAULT_TARGETS,
  };
}

/**
 * Lists the cycles that can be planned: the running one and the next. Finished cycles stay as they are.
 *
 * @param data - The climbing data.
 * @param today - Today's day key.
 * @returns One or two drafts.
 */
export function getDrafts(data: ClimbingData, today: string): PlanDraft[] {
  const cycles = listCycles(data);
  const open = cycles.filter((cycle) => getCycleEnd(cycle) >= today).slice(0, 2);
  const hasNext = open.some((cycle) => cycle.start > today);
  return hasNext ? open : [...open, createDraft(cycles[cycles.length - 1], today)];
}

/**
 * Counts the rounds a cycle needs at least, so that it does not end before today.
 *
 * @param start - Its first day.
 * @param roundLength - The days of a round.
 * @param today - Today's day key.
 * @returns The number of rounds. Above the maximum, the start is not possible.
 */
export function getMinRounds(start: string, roundLength: number, today: string): number {
  return Math.max(MIN_ROUNDS, Math.floor(daysBetween(start, today) / roundLength) + 1);
}

/**
 * Finds between which days a cycle may start.
 *
 * @param data - The climbing data.
 * @param draft - The cycle being planned.
 * @param today - Today's day key.
 * @returns The first and last allowed day, undefined where there is no limit, and a line saying why.
 */
export function getStartLimits(
  data: ClimbingData,
  draft: PlanDraft,
  today: string,
): { min?: string; max?: string; note: string } {
  const saved = data.cycles[draft.number];
  const previous = listCycles(data).findLast((cycle) => cycle.number < draft.number);
  const min = previous && getEarliestNextStart(previous);

  if (!saved || saved.start > today) {
    if (!previous) return { note: "Day 1 is a test day." };
    const verb = getCycleEnd(previous) < today ? "ended" : "ends";
    return {
      min,
      note: `Cycle ${previous.number} ${verb} ${formatDay(getCycleEnd(previous))}. With a week of rest, the earliest start is ${formatDay(getEarliestNextStart(previous))}.`,
    };
  }

  const firstLogged = getCycleDays(saved).find((date) => isStarted(data.sessions[date]));
  const notes = [
    previous && `Cycle ${previous.number} ended ${formatDay(getCycleEnd(previous))}, then a week of rest.`,
    firstLogged && `Your first logged session was ${formatDay(firstLogged)}, so the start can’t be later.`,
    "Logged sessions keep their dates.",
  ];
  return { min, max: firstLogged && firstLogged < today ? firstLogged : today, note: notes.filter(Boolean).join(" ") };
}

/**
 * Checks whether a cycle may start on a day.
 *
 * @param data - The climbing data.
 * @param draft - The cycle being planned.
 * @param date - The wanted first day.
 * @param today - Today's day key.
 * @returns `true` if it may.
 */
export function isStartAllowed(data: ClimbingData, draft: PlanDraft, date: string, today: string): boolean {
  const { min, max } = getStartLimits(data, draft, today);
  if ((min && date < min) || (max && date > max)) return false;
  return getMinRounds(date, draft.roundDays.length, today) <= MAX_ROUNDS;
}

/**
 * Moves a cycle that has not begun to another start, with its planned days.
 *
 * @param cycle - The cycle.
 * @param start - Its new first day.
 * @returns The moved cycle.
 */
function shiftCycle(cycle: Cycle, start: string): Cycle {
  const by = daysBetween(cycle.start, start);
  const planned = Object.entries(cycle.planned).map(([date, type]) => [addDays(date, by), type]);
  return { ...cycle, start, planned: Object.fromEntries(planned) };
}

/**
 * Works out what saving a plan changes. Only today and later follow the new plan: past days and days with something
 * logged keep what they had. If the cycle gets longer, the one after it moves back to keep the free days.
 *
 * @param data - The climbing data.
 * @param draft - The edited plan.
 * @param today - Today's day key.
 * @returns The changed cycles.
 */
export function savePlan(data: ClimbingData, draft: PlanDraft, today: string): ClimbingChange {
  const saved = data.cycles[draft.number];
  // The cycle before may have got longer since the draft was made.
  const previous = listCycles(data).findLast((cycle) => cycle.number < draft.number);
  const hasBegun = !!saved && saved.start <= today;
  if (previous && !hasBegun && draft.start < getEarliestNextStart(previous)) {
    draft = { ...draft, start: getEarliestNextStart(previous) };
  }

  // Kept as they are too, because days may have been moved by hand.
  const isSamePlan = saved?.start === draft.start && saved.roundDays.join() === draft.roundDays.join();

  const fresh = buildPlannedDays(draft);
  const planned: Record<string, SessionType> = {};
  for (const date of getCycleDays(draft)) {
    const isKept = saved && isInCycle(saved, date) && (date < today || isSamePlan || isStarted(data.sessions[date]));
    const type = isKept ? saved.planned[date] : date < today ? undefined : fresh[date];
    if (type) planned[date] = type;
  }

  const cycles: Record<string, Cycle> = { [draft.number]: { ...draft, planned } };
  const next = listCycles(data).find((cycle) => cycle.number > draft.number);
  const earliest = getEarliestNextStart(draft);
  if (next && next.start < earliest) cycles[next.number] = shiftCycle(next, earliest);
  return { cycles };
}

/**
 * Finds out why a day cannot move to another one.
 *
 * @param data - The climbing data.
 * @param from - The day to move.
 * @param to - Where to.
 * @param today - Today's day key.
 * @returns The reason, or null if it can.
 */
export function getMoveProblem(data: ClimbingData, from: string, to: string, today: string): string | null {
  if (isStarted(data.sessions[from]) && to > today) return "Already trained, so it can’t move ahead";
  if (isStarted(data.sessions[to]) && from > today) return "That day is already trained";
  return null;
}

/**
 * Swaps two days of a cycle, with what is planned and logged. An empty day simply becomes the rest day.
 *
 * @param data - The climbing data.
 * @param cycle - The cycle.
 * @param from - The day to move.
 * @param to - Where to.
 * @returns The changed cycle and sessions.
 */
export function moveDay(data: ClimbingData, cycle: Cycle, from: string, to: string): ClimbingChange {
  const { [from]: fromType, [to]: toType, ...planned } = cycle.planned;
  if (fromType) planned[to] = fromType;
  if (toType) planned[from] = toType;

  const change: ClimbingChange = { cycles: { [cycle.number]: { ...cycle, planned } } };
  const [fromSession, toSession] = [data.sessions[from], data.sessions[to]];
  if (fromSession || toSession) {
    change.sessions = {
      [to]: fromSession ? { ...fromSession, date: to } : null,
      [from]: toSession ? { ...toSession, date: from } : null,
    };
  }
  return change;
}

/**
 * Describes what moving a day does.
 *
 * @param data - The climbing data.
 * @param cycle - The cycle.
 * @param from - The day to move.
 * @param to - Where to.
 * @returns E.g. "Strength swaps with power" or "Strength to Wed 23 Dec".
 */
export function describeMove(data: ClimbingData, cycle: Cycle, from: string, to: string): string {
  const type = getDayType(data, cycle, from);
  const other = getDayType(data, cycle, to);
  const name = type ? SESSION_TYPES[type].name : "Rest day";
  return other ? `${name} swaps with ${SESSION_TYPES[other].name.toLowerCase()}` : `${name} to ${formatDay(to)}`;
}
