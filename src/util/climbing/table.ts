import { ClimbingData, Cycle, Session, SessionType } from "@/lib/types/climbing";
import { daysBetween } from "@/util/hours/dates";
import {
  DEFAULT_TARGET,
  EXERCISE_GROUPS,
  ExerciseGroup,
  GROUP_OF,
  PLANNED_TYPES,
  SLOPER_BENCHMARKS,
  TEST_EXERCISES,
} from "./constants";
import { getCycleDays, getDayType, isStarted, PlanDraft } from "./cycles";

/** The row of the skill block, and its name in the targets. */
export const SKILL_ROW = "Skill";

export type TableColumn =
  | { kind: "day"; date: string; round: number; type: SessionType; isFirst: boolean }
  | { kind: "count"; round: number };

export type TableCell = { state: "done" | "part" | "skipped" | "planned" | "empty"; share: number };

/**
 * Checks whether a session type starts with the skill block.
 *
 * @param type - The session type, if any.
 * @returns `true` for strength and power.
 */
export function hasSkillBlock(type: SessionType | null | undefined): boolean {
  return type === "strength" || type === "power";
}

/**
 * Finds how often an exercise is meant to come up in a round.
 *
 * @param plan - The plan of the cycle.
 * @param name - The exercise, or SKILL_ROW.
 * @returns The target; 0 for none.
 */
export function getTarget(plan: PlanDraft, name: string): number {
  return plan.targets[name] ?? DEFAULT_TARGET;
}

/**
 * Checks whether a planned session includes an exercise.
 *
 * @param plan - The plan of the cycle.
 * @param type - The session type, if any.
 * @param name - The exercise, or SKILL_ROW.
 * @returns `true` if it does.
 */
function isPlannedIn(plan: PlanDraft, type: SessionType | null | undefined, name: string): boolean {
  if (name === SKILL_ROW) return hasSkillBlock(type);
  if (type === "test") return TEST_EXERCISES.some((exercise) => exercise.name === name);
  if (type !== "strength" && type !== "power" && type !== "powerEndurance") return false;
  return plan.exercises[type].some((exercise) => exercise.name === name);
}

/**
 * Counts how often the plan has an exercise in a round.
 *
 * @param plan - The plan of the cycle.
 * @param name - The exercise, or SKILL_ROW.
 * @returns The number of sessions.
 */
export function countPlanned(plan: PlanDraft, name: string): number {
  return plan.roundDays.filter((type) => isPlannedIn(plan, type, name)).length;
}

/**
 * Lists the columns of the exercise table: the sessions, and after each round its count.
 *
 * @param data - The climbing data.
 * @param cycle - The cycle.
 * @param hasCounts - Whether to add the counts.
 * @returns The columns, left to right.
 */
export function getTableColumns(data: ClimbingData, cycle: Cycle, hasCounts: boolean): TableColumn[] {
  const days = getCycleDays(cycle);
  return Array.from({ length: cycle.rounds }, (_, round) => {
    const length = cycle.roundDays.length;
    const sessions = days.slice(round * length, (round + 1) * length).flatMap((date) => {
      const type = getDayType(data, cycle, date);
      return type ? [{ date, type }] : [];
    });
    const columns: TableColumn[] = sessions.map((session, i) => ({ kind: "day", round, isFirst: i === 0, ...session }));
    return hasCounts && columns.length > 0 ? [...columns, { kind: "count" as const, round }] : columns;
  }).flat();
}

/**
 * Lists the rows of the exercise table by group. Conditioning comes last.
 *
 * @param data - The climbing data.
 * @param cycle - The cycle.
 * @returns The groups that have exercises.
 */
export function getTableGroups(
  data: ClimbingData,
  cycle: Cycle,
): { key: ExerciseGroup; title: string; color: string; names: string[] }[] {
  const planned = PLANNED_TYPES.flatMap((type) => cycle.exercises[type].map(({ name }) => name));
  const logged = getCycleDays(cycle).flatMap((date) => data.sessions[date]?.exercises.map(({ name }) => name) ?? []);
  const names = [...new Set([...planned, ...logged])].filter((name) => name !== SLOPER_BENCHMARKS);

  const groupOf = (name: string): ExerciseGroup =>
    GROUP_OF[name] ?? PLANNED_TYPES.find((type) => isPlannedIn(cycle, type, name)) ?? "other";
  return EXERCISE_GROUPS.map((group) => ({ ...group, names: names.filter((name) => groupOf(name) === group.key) })).filter(
    (group) => group.names.length > 0,
  );
}

/**
 * Finds which share of an exercise was done in a session.
 *
 * @param session - The session, if any.
 * @param name - The exercise, or SKILL_ROW.
 * @param focus - The skill focus of the cycle.
 * @returns 0 to 1.
 */
function getShare(session: Session | undefined, name: string, focus: string): number {
  if (name === SKILL_ROW) return session?.skillDone === focus ? 1 : 0;
  const sets = session?.exercises.find((exercise) => exercise.name === name)?.sets ?? [];
  return sets.length ? sets.filter((set) => set.done).length / sets.length : 0;
}

/**
 * Finds the state of an exercise on a day.
 *
 * @param data - The climbing data.
 * @param cycle - The cycle.
 * @param date - The day.
 * @param name - The exercise, or SKILL_ROW.
 * @param today - Today's day key.
 * @returns The state and the share of sets done.
 */
export function getTableCell(data: ClimbingData, cycle: Cycle, date: string, name: string, today: string): TableCell {
  const session = data.sessions[date];
  const share = getShare(session, name, cycle.skillFocus);
  if (share > 0) return { state: share === 1 ? "done" : "part", share };

  // Once training has begun, the session says what belonged to it: the plan may have changed since.
  const isWanted = isStarted(session)
    ? name === SKILL_ROW
      ? hasSkillBlock(session.type)
      : session.exercises.some((exercise) => exercise.name === name)
    : isPlannedIn(cycle, cycle.planned[date], name) && !session?.removed.includes(name);
  if (!isWanted) return { state: "empty", share };
  return { state: session?.finished || date < today ? "skipped" : "planned", share };
}

/**
 * Counts how often an exercise was done in a round.
 *
 * @param data - The climbing data.
 * @param cycle - The cycle.
 * @param round - The round, from 0.
 * @param name - The exercise, or SKILL_ROW.
 * @param today - Today's day key.
 * @returns The count (null if the round has not begun), and whether the round is over and below target.
 */
export function countInRound(
  data: ClimbingData,
  cycle: Cycle,
  round: number,
  name: string,
  today: string,
): { count: number | null; isShort: boolean } {
  const length = cycle.roundDays.length;
  const elapsed = daysBetween(cycle.start, today);
  if (elapsed < round * length) return { count: null, isShort: false };
  const count = getCycleDays(cycle)
    .slice(round * length, (round + 1) * length)
    .filter((date) => getShare(data.sessions[date], name, cycle.skillFocus) > 0).length;
  return { count, isShort: elapsed >= (round + 1) * length && count < getTarget(cycle, name) };
}
