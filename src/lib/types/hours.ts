/** What an hour can be spent on, in display order. */
export const HOUR_CATEGORIES = ["PhD", "Coding", "Reading", "Admin"] as const;

export type HourCategory = (typeof HOUR_CATEGORIES)[number];

/** One day, midnight to midnight, as 96 quarter hours. null = nothing logged. */
export type DaySlots = (HourCategory | null)[];
