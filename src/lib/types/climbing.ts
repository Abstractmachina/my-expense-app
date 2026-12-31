export type SessionType = "strength" | "power" | "powerEndurance" | "test" | "free" | "outdoor";

/** The session types that have a list of exercises in the plan. */
export type PlannedType = "strength" | "power" | "powerEndurance";

export type PlanExercise = { name: string; sets: number; amount: number; kg: number };

/** A numbered training block. All days are "yyyy-mm-dd". */
export type Cycle = {
  number: number;
  start: string;
  rounds: number;
  /** The session type of each day of a round, null for rest. Its length is the length of a round. */
  roundDays: (SessionType | null)[];
  easyLastRound: boolean;
  skillFocus: string;
  exercises: Record<PlannedType, PlanExercise[]>;
  /** Times a round by exercise. An exercise that is not listed has the default target. */
  targets: Record<string, number>;
  /** The planned sessions by day. Days without one are rest days. */
  planned: Record<string, SessionType>;
};

export type WorkSet = { amount: number; kg: number; done: boolean };

export type SessionExercise = { name: string; sets: WorkSet[] };

/** What was trained on one day. Tied to its date only, so it can lie outside of every cycle. */
export type Session = {
  date: string;
  type: SessionType | null;
  exercises: SessionExercise[];
  /** 1 to 5, null until given. */
  fitness: number | null;
  comment: string;
  /** The skill focus that was practised, if any. */
  skillDone: string | null;
  finished: boolean;
  /** Exercises taken out that day, so that they do not count as skipped. */
  removed: string[];
};

export type ClimbDay = { date: string | null; sent: boolean; stoppedBy: string | null };

export type Climb = {
  /** Made on the phone, so that a climb can be logged offline. */
  key: string;
  name: string;
  grade: string;
  angle: string | null;
  holdType: string | null;
  sent: boolean;
  days: ClimbDay[];
};

/** Everything of the Climbing section: cycles by number, sessions by date and climbs by key. */
export type ClimbingData = {
  cycles: Record<string, Cycle>;
  sessions: Record<string, Session>;
  climbs: Record<string, Climb>;
};

/** Entries to store as a whole, or to delete where null. */
export type ClimbingChange = {
  [K in keyof ClimbingData]?: Record<string, ClimbingData[K][string] | null>;
};
