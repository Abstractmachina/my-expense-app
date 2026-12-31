import { PlanExercise, SessionExercise, WorkSet } from "@/lib/types/climbing";
import { EXERCISES, MAX_SETS, OWN_EXERCISE, SLOPER_BENCHMARKS, SLOPER_BOULDERS } from "./constants";

const MIN_ADDED_KG = -60;

/**
 * Looks up an exercise.
 *
 * @param name - The exercise.
 * @returns Its unit and defaults; those of an own exercise if it is not in the library.
 */
export function getLibraryExercise(name: string) {
  return EXERCISES[name] ?? OWN_EXERCISE;
}

/**
 * Makes a plan entry with the default sets, amount and weight.
 *
 * @param name - The exercise.
 * @returns The plan entry.
 */
export function createPlanExercise(name: string): PlanExercise {
  const { sets, amount, kg } = getLibraryExercise(name);
  return { name, sets, amount, kg };
}

/**
 * Turns a plan entry into an exercise to tick off.
 *
 * @param plan - The plan entry.
 * @returns The exercise with none of its sets done.
 */
export function toSessionExercise({ name, sets, amount, kg }: PlanExercise): SessionExercise {
  return { name, sets: Array.from({ length: sets }, () => ({ amount, kg, done: false })) };
}

/**
 * Formats an amount with the unit of its exercise.
 *
 * @param name - The exercise.
 * @param amount - Seconds, reps, moves and so on.
 * @returns E.g. "10 s".
 */
export function formatAmount(name: string, amount: number): string {
  return `${amount} ${getLibraryExercise(name).unit}`;
}

/**
 * Formats a weight. Weight on top of bodyweight has a sign.
 *
 * @param name - The exercise.
 * @param kg - The weight.
 * @returns E.g. "+15 kg", "100 kg" or "no weight".
 */
export function formatWeight(name: string, kg: number): string {
  if (!getLibraryExercise(name).addsToBodyweight) return `${kg} kg`;
  if (kg === 0) return "no weight";
  return `${kg > 0 ? "+" : "−"}${Math.abs(kg)} kg`;
}

/**
 * Sums up a plan entry in one line.
 *
 * @param plan - The plan entry.
 * @returns E.g. "5 × 10 s, +15 kg".
 */
export function formatPlanExercise({ name, sets, amount, kg }: PlanExercise): string {
  return `${sets} × ${formatAmount(name, amount)}${kg ? `, ${formatWeight(name, kg)}` : ""}`;
}

/**
 * Keeps an amount or a weight within what the exercise allows.
 *
 * @param name - The exercise.
 * @param field - Which of the two it is.
 * @param value - The wanted value.
 * @returns The nearest allowed value.
 */
export function clampValue(name: string, field: "amount" | "kg", value: number): number {
  // Slopers count boulders sent, so zero is a result and weight makes no sense.
  if (name === SLOPER_BENCHMARKS) return field === "kg" ? 0 : Math.max(0, Math.min(SLOPER_BOULDERS, value));
  if (field === "amount") return Math.max(1, value);
  return Math.max(getLibraryExercise(name).addsToBodyweight ? MIN_ADDED_KG : 0, value);
}

/**
 * Changes the amount or weight of a set, and of all later ones that are not done yet.
 *
 * @param exercise - The exercise.
 * @param index - The selected set.
 * @param field - What to change.
 * @param by - How much to add.
 * @returns The changed exercise.
 */
export function changeSets(exercise: SessionExercise, index: number, field: "amount" | "kg", by: number): SessionExercise {
  const value = clampValue(exercise.name, field, exercise.sets[index][field] + by);
  return {
    ...exercise,
    sets: exercise.sets.map((set, i) => (i === index || (i > index && !set.done) ? { ...set, [field]: value } : set)),
  };
}

/**
 * Ticks or unticks a set.
 *
 * @param exercise - The exercise.
 * @param index - The set.
 * @returns The changed exercise.
 */
export function toggleSet(exercise: SessionExercise, index: number): SessionExercise {
  return { ...exercise, sets: exercise.sets.map((set, i) => (i === index ? { ...set, done: !set.done } : set)) };
}

/**
 * Adds a set like the last one, up to the maximum.
 *
 * @param exercise - The exercise.
 * @returns The changed exercise.
 */
export function addSet(exercise: SessionExercise): SessionExercise {
  if (exercise.sets.length >= MAX_SETS) return exercise;
  return { ...exercise, sets: [...exercise.sets, { ...exercise.sets[exercise.sets.length - 1], done: false }] };
}

/**
 * Finds the result of an exercise: its heaviest set marked done, and of equally heavy ones that with most reps.
 *
 * @param exercise - The exercise, if it was in the session.
 * @returns The best set, or undefined if none is done.
 */
export function getBestSet(exercise: SessionExercise | undefined): WorkSet | undefined {
  return exercise?.sets.filter((set) => set.done).sort((a, b) => b.kg - a.kg || b.amount - a.amount)[0];
}
