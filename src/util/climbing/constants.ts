import { PlannedType, PlanExercise, SessionType } from "@/lib/types/climbing";

export const SESSION_TYPES: Record<SessionType, { name: string; short: string; color: string }> = {
  strength: { name: "Strength", short: "S", color: "#2f8fff" },
  power: { name: "Power", short: "P", color: "#ffb800" },
  powerEndurance: { name: "Pow end", short: "PE", color: "#ff2f93" },
  test: { name: "Test", short: "T", color: "#c4a0ff" },
  free: { name: "Free", short: "F", color: "#d5d5ea" },
  outdoor: { name: "Outdoor", short: "O", color: "#7dff9b" },
};

export const SESSION_TYPE_KEYS = Object.keys(SESSION_TYPES) as SessionType[];
export const PLANNED_TYPES: PlannedType[] = ["strength", "power", "powerEndurance"];

export const MIN_ROUNDS = 4;
export const MAX_ROUNDS = 8;
export const DEFAULT_ROUNDS = 6;
export const MIN_ROUND_DAYS = 5;
export const MAX_ROUND_DAYS = 10;
/** Free days between two cycles, at least. */
export const REST_DAYS = 7;
export const MAX_SETS = 10;

export const DEFAULT_ROUND: (SessionType | null)[] = [
  "strength", null, "power", null, "strength", null, "power", null, "powerEndurance",
];

/** Times a round an exercise is meant to come up, unless the cycle says otherwise. */
export const DEFAULT_TARGET = 2;
export const DEFAULT_TARGETS: Record<string, number> = { "4x4 boulders": 1, Repeaters: 1, Circuits: 1 };

export const SLOPER_BENCHMARKS = "Sloper benchmarks";
export const SLOPER_BOULDERS = 4;

type LibraryExercise = Omit<PlanExercise, "name"> & { unit: string; addsToBodyweight: boolean };

export const EXERCISES: Record<string, LibraryExercise> = {
  "Max hangs": { unit: "s", sets: 5, amount: 10, kg: 15, addsToBodyweight: true },
  "Campus board": { unit: "moves", sets: 5, amount: 6, kg: 0, addsToBodyweight: true },
  "Limit boulders": { unit: "tries", sets: 6, amount: 4, kg: 0, addsToBodyweight: true },
  Deadlift: { unit: "reps", sets: 4, amount: 5, kg: 100, addsToBodyweight: false },
  "Weighted pull-up": { unit: "reps", sets: 4, amount: 5, kg: 20, addsToBodyweight: true },
  "Bench press": { unit: "reps", sets: 4, amount: 5, kg: 60, addsToBodyweight: false },
  "Lock-offs": { unit: "s", sets: 4, amount: 8, kg: 0, addsToBodyweight: true },
  Repeaters: { unit: "s", sets: 6, amount: 42, kg: 0, addsToBodyweight: true },
  "4x4 boulders": { unit: "climbs", sets: 4, amount: 4, kg: 0, addsToBodyweight: true },
  Circuits: { unit: "moves", sets: 4, amount: 30, kg: 0, addsToBodyweight: true },
  [SLOPER_BENCHMARKS]: { unit: `of ${SLOPER_BOULDERS} sent`, sets: 1, amount: 1, kg: 0, addsToBodyweight: true },
  Core: { unit: "reps", sets: 3, amount: 12, kg: 0, addsToBodyweight: true },
  Antagonists: { unit: "reps", sets: 3, amount: 15, kg: 0, addsToBodyweight: true },
};

/** What an exercise that is not in the library starts with. */
export const OWN_EXERCISE: LibraryExercise = { unit: "reps", sets: 3, amount: 8, kg: 0, addsToBodyweight: true };

export const DEFAULT_SESSIONS: Record<PlannedType, string[]> = {
  strength: ["Max hangs", "Deadlift", "Weighted pull-up", "Core"],
  power: ["Limit boulders", "Campus board"],
  powerEndurance: ["4x4 boulders", "Repeaters", "Circuits"],
};

/** The test on day 1 of every cycle, with the weights of the very first one. */
export const TEST_EXERCISES: PlanExercise[] = [
  { name: "Max hangs", sets: 3, amount: 10, kg: 0 },
  { name: "Weighted pull-up", sets: 3, amount: 3, kg: 10 },
  { name: "Deadlift", sets: 2, amount: 5, kg: 70 },
  { name: SLOPER_BENCHMARKS, sets: 1, amount: 1, kg: 0 },
];

export type ExerciseGroup = PlannedType | "other" | "conditioning";

/** The headings of the exercise table, top to bottom. */
export const EXERCISE_GROUPS: { key: ExerciseGroup; title: string; color: string }[] = [
  { key: "strength", title: "Strength", color: SESSION_TYPES.strength.color },
  { key: "power", title: "Power", color: SESSION_TYPES.power.color },
  { key: "powerEndurance", title: "Power endurance", color: SESSION_TYPES.powerEndurance.color },
  { key: "other", title: "Other", color: "#a3a3c0" },
  { key: "conditioning", title: "Conditioning", color: "#e0e0ec" },
];

/** The group of each library exercise. Own exercises follow the session they are planned in. */
export const GROUP_OF: Record<string, ExerciseGroup> = {
  Core: "conditioning",
  Antagonists: "conditioning",
  "Max hangs": "strength",
  Deadlift: "strength",
  "Weighted pull-up": "strength",
  "Bench press": "strength",
  "Lock-offs": "strength",
  "Limit boulders": "power",
  "Campus board": "power",
  "4x4 boulders": "powerEndurance",
  Repeaters: "powerEndurance",
  Circuits: "powerEndurance",
};

export const SKILL_FOCUSES = [
  "Slopers", "Keeping feet on", "Hip movement", "Body tension", "Heel and toe hooks", "Dynamic timing", "Reading the moves",
];

export const FITNESS_WORDS = ["Drained", "Tired", "Okay", "Good", "Fresh"];

/** Outdoor grades up to the goal, easiest first, with how many sends make a solid base at each. */
export const PYRAMID = [
  { grade: "6C", needed: 9 },
  { grade: "6C+", needed: 3 },
  { grade: "7A", needed: 7 },
  { grade: "7A+", needed: 6 },
  { grade: "7B", needed: 5 },
  { grade: "7B+", needed: 4 },
  { grade: "7C", needed: 3 },
  { grade: "7C+", needed: 2 },
  { grade: "8A", needed: 1 },
];
export const GRADES = PYRAMID.map(({ grade }) => grade);

export const ANGLES = ["Steep", "Vertical", "Slab"];
export const HOLD_TYPES = ["Crimps", "Slopers", "Pinches", "Pockets"];
export const STOPPERS = ["Fingers", "Power", "Endurance", "Skill", "Head", "Conditions"];
