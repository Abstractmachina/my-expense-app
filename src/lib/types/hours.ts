/** One day, midnight to midnight, as 96 quarter hours, each holding a category id. null = nothing logged. */
export type DaySlots = (number | null)[];

/** The logged days of a month by "yyyy-mm-dd". A missing day has nothing logged; null is a day the grid cannot show. */
export type HoursMonth = Record<string, DaySlots | null>;
