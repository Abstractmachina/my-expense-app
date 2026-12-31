/**
 * Placeholder for the Payload-generated types. Replace with the real generated file
 * once it is copied over from the Payload project.
 */

export interface ExpenseTag {
  id: string;
  name: string;
  category?: string[] | null;
}

export interface Expense {
  id?: string;
  amount?: number | null;
  category: string;
  tag?: string | ExpenseTag | null;
  date: string;
  comment?: string | null;
  updatedAt?: string;
}

export interface Hour {
  id: number;
  /** One entry per day, as yyyy-mm-dd. */
  date: string;
  blocks?:
    | {
        /** Minutes since midnight. */
        start: number;
        /** Minutes since midnight, not included. */
        end: number;
        category: number | HourCategory;
        id?: string | null;
      }[]
    | null;
  updatedAt: string;
  createdAt: string;
}

export interface HourCategory {
  id: number;
  label: string;
  /** Hex color, e.g. #3b82f6. */
  color: string;
  /** Lower numbers come first. */
  order: number;
  /** Not offered for new hours. Hours already logged keep it. */
  archived?: boolean | null;
  updatedAt: string;
  createdAt: string;
}

export interface ClimbCycle {
  id: number;
  number: number;
  /** First day, as yyyy-mm-dd. */
  start: string;
  rounds: number;
  /** One row per day of a round. No type means rest. */
  roundDays?: { type?: ClimbSessionType | null; id?: string | null }[] | null;
  easyLastRound?: boolean | null;
  skillFocus: string;
  exercises?:
    | {
        session: 'strength' | 'power' | 'powerEndurance';
        name: string;
        sets: number;
        amount: number;
        kg: number;
        id?: string | null;
      }[]
    | null;
  targets?: { name: string; perRound: number; id?: string | null }[] | null;
  plannedDays?: { date: string; type: ClimbSessionType; id?: string | null }[] | null;
  updatedAt: string;
  createdAt: string;
}

type ClimbSessionType = 'strength' | 'power' | 'powerEndurance' | 'test' | 'free' | 'outdoor';

export interface ClimbSession {
  id: number;
  /** One entry per day, as yyyy-mm-dd. */
  date: string;
  type?: ClimbSessionType | null;
  exercises?:
    | {
        name: string;
        sets?: { amount: number; kg: number; done?: boolean | null; id?: string | null }[] | null;
        id?: string | null;
      }[]
    | null;
  fitness?: number | null;
  comment?: string | null;
  skillDone?: string | null;
  finished?: boolean | null;
  removed?: { name: string; id?: string | null }[] | null;
  updatedAt: string;
  createdAt: string;
}

export interface Climb {
  id: number;
  /** Made by the app. */
  key: string;
  name?: string | null;
  grade: string;
  angle?: string | null;
  holdType?: string | null;
  sent?: boolean | null;
  days?: { date?: string | null; sent?: boolean | null; stoppedBy?: string | null; id?: string | null }[] | null;
  updatedAt: string;
  createdAt: string;
}
