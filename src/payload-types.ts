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
