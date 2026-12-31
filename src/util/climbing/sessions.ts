import { ClimbingData, Cycle, Session, SessionExercise, SessionType, WorkSet } from "@/lib/types/climbing";
import { daysBetween } from "@/util/hours/dates";
import { TEST_EXERCISES } from "./constants";
import { createDraft, isInCycle, listCycles, PlanDraft } from "./cycles";
import { formatAmount, formatWeight, getBestSet, getLibraryExercise, toSessionExercise } from "./exercises";

/**
 * Finds the cycle a day lies in.
 *
 * @param data - The climbing data.
 * @param date - The day.
 * @returns The cycle, or undefined between cycles.
 */
export function getCycleOf(data: ClimbingData, date: string): Cycle | undefined {
  return listCycles(data).find((cycle) => isInCycle(cycle, date));
}

/**
 * Finds the plan that applies on a day: that of its cycle, else of the last cycle before it, else the default one.
 *
 * @param data - The climbing data.
 * @param date - The day.
 * @returns The plan.
 */
export function getPlanFor(data: ClimbingData, date: string): PlanDraft {
  return listCycles(data).findLast((cycle) => cycle.start <= date) ?? createDraft(undefined, date);
}

/**
 * Checks whether a day lies in a last round with half the sets.
 *
 * @param cycle - The plan of the day.
 * @param date - The day.
 * @returns `true` if the sets are halved.
 */
export function isEasyDay(cycle: PlanDraft, date: string): boolean {
  return (
    cycle.easyLastRound &&
    isInCycle(cycle, date) &&
    daysBetween(cycle.start, date) >= (cycle.rounds - 1) * cycle.roundDays.length
  );
}

/**
 * Lists the finished sessions before a day.
 *
 * @param data - The climbing data.
 * @param date - The day, not included.
 * @returns The sessions, latest first.
 */
function getFinishedBefore(data: ClimbingData, date: string): Session[] {
  return Object.values(data.sessions)
    .filter((session) => session.finished && session.date < date)
    .sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Reads the results of a test: the best set of each exercise.
 *
 * @param session - The session, if any.
 * @returns The best sets by exercise. Empty if it is not a finished test.
 */
export function getTestResults(session: Session | undefined): Record<string, WorkSet> {
  if (session?.type !== "test" || !session.finished) return {};
  return Object.fromEntries(
    session.exercises.flatMap((exercise) => {
      const best = getBestSet(exercise);
      return best ? [[exercise.name, best]] : [];
    }),
  );
}

/**
 * Lists the exercises a session starts with.
 *
 * @param data - The climbing data.
 * @param date - The day of the session.
 * @param type - The session type.
 * @returns The exercises from the plan; on a test day the test, starting from the last results.
 */
export function buildExercises(data: ClimbingData, date: string, type: SessionType | null): SessionExercise[] {
  if (type === "test") {
    const last = getFinishedBefore(data, date).map(getTestResults).find((results) => Object.keys(results).length > 0);
    return TEST_EXERCISES.map((test) => {
      const { amount, kg } = last?.[test.name] ?? test;
      return toSessionExercise({ ...test, amount, kg });
    });
  }
  if (type !== "strength" && type !== "power" && type !== "powerEndurance") return [];

  const plan = getPlanFor(data, date);
  const isEasy = isEasyDay(plan, date);
  return plan.exercises[type].map((exercise) =>
    toSessionExercise({ ...exercise, sets: isEasy ? Math.ceil(exercise.sets / 2) : exercise.sets }),
  );
}

/**
 * Reads the session of a day, or makes the one that is planned.
 *
 * @param data - The climbing data.
 * @param date - The day.
 * @returns The session.
 */
export function getSession(data: ClimbingData, date: string): Session {
  const saved = data.sessions[date];
  if (saved) return saved;
  const type = getCycleOf(data, date)?.planned[date] ?? null;
  return {
    date,
    type,
    exercises: buildExercises(data, date, type),
    fitness: null,
    comment: "",
    skillDone: null,
    finished: false,
    removed: [],
  };
}

/**
 * Changes parts of a session. Without a type or a fitness score it is no longer finished.
 *
 * @param session - The session.
 * @param update - The new parts.
 * @returns The changed session.
 */
export function updateSession(session: Session, update: Partial<Session>): Session {
  const next = { ...session, ...update };
  return { ...next, finished: next.finished && next.type !== null && next.fitness !== null };
}

/**
 * Changes the type of a session and loads the exercises of that type, unless sets are ticked already.
 *
 * @param data - The climbing data.
 * @param session - The session.
 * @param type - The new type.
 * @returns The changed session.
 */
export function changeType(data: ClimbingData, session: Session, type: SessionType): Session {
  const hasTicked = session.exercises.some(({ sets }) => sets.some(({ done }) => done));
  if (hasTicked) return updateSession(session, { type });
  return updateSession(session, { type, exercises: buildExercises(data, session.date, type), removed: [] });
}

/**
 * Takes an exercise out of a session and remembers it, so that it does not count as skipped.
 *
 * @param session - The session.
 * @param index - The exercise.
 * @returns The changed session.
 */
export function removeExercise(session: Session, index: number): Session {
  return {
    ...session,
    exercises: session.exercises.filter((_, i) => i !== index),
    removed: [...session.removed, session.exercises[index].name],
  };
}

/**
 * Describes the last time an exercise was done. Tests only compare with tests, and other days never with tests.
 *
 * @param data - The climbing data.
 * @param session - The session to compare.
 * @param name - The exercise.
 * @returns E.g. "Last time 5 × 10 s, +15 kg", "Last test 5 reps, 95 kg" or "First time".
 */
export function describeLastTime(data: ClimbingData, session: Session, name: string): string {
  const isTest = session.type === "test";
  for (const earlier of getFinishedBefore(data, session.date)) {
    if ((earlier.type === "test") !== isTest) continue;
    const exercise = earlier.exercises.find((other) => other.name === name);
    const done = exercise?.sets.filter((set) => set.done) ?? [];
    if (done.length === 0) continue;

    if (!isTest) return `Last time ${done.length} × ${formatAmount(name, done[0].amount)}, ${formatWeight(name, done[0].kg)}`;
    const { amount, kg } = getBestSet(exercise) ?? done[0];
    const hasWeight = kg !== 0 || !getLibraryExercise(name).addsToBodyweight;
    return `Last test ${formatAmount(name, amount)}${hasWeight ? `, ${formatWeight(name, kg)}` : ""}`;
  }
  return "First time";
}

/**
 * Counts how often the skill focus was practised in the cycle of a day.
 *
 * @param data - The climbing data.
 * @param date - The day; its own session counts as soon as it is ticked.
 * @param focus - The skill.
 * @returns The number of sessions.
 */
export function countSkillSessions(data: ClimbingData, date: string, focus: string): number {
  const cycle = getCycleOf(data, date);
  return Object.values(data.sessions).filter(
    (session) =>
      session.skillDone === focus &&
      (session.date === date || (session.finished && !!cycle && isInCycle(cycle, session.date))),
  ).length;
}
