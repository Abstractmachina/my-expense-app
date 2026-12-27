import { HourCategory } from "@/lib/types/hours";

// Full Tailwind background class per category. Classes must stay literal so Tailwind generates them.
export const HOUR_COLORS: Record<HourCategory, string> = {
  PhD: "bg-hours-phd",
  Coding: "bg-hours-coding",
  Reading: "bg-hours-reading",
  Admin: "bg-hours-admin",
};
