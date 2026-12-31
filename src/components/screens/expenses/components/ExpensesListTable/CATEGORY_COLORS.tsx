import { NEON } from "@/lib/theme";
import { Expense } from "@/payload-types";
import { getExpenseCategory } from "@/lib/types/expenseCategories";
import { capitalizeFirstLetter } from "@/util/string/capitalizeFirstLetter";

export type CategoryType = Expense["category"];

/** One color per category, as hex. Set them with `style`, not a class. */
export const CATEGORY_COLORS: Record<CategoryType, string> = {
  personalRecurring: "#2f8fff",
  personalOneOff: "#ffb800",
  investments: "#7dff9b",
  taxes: "#ff2f93",
  business: "#c4a0ff",
  food: "#ff7a2f",
  shelter: "#00c2a8",
  transport: "#8fd3ff",
  health: "#ff6b6b",
  fitness: "#b8e600",
  education: "#7a7aff",
  wife: "#ff9ecf",
  "non-essential": "#d5d5ea",
};

/**
 * Finds the color of a category.
 *
 * @param category - The stored category.
 * @returns Its color as hex, or a neutral one if the app does not know the category.
 */
export function getCategoryColor(category: CategoryType): string {
  return CATEGORY_COLORS[category] ?? NEON.muted;
}

/**
 * Finds the name of a category.
 *
 * @param category - The stored category.
 * @returns E.g. "Personal One-Off".
 */
export function getCategoryLabel(category: CategoryType): string {
  return getExpenseCategory(category)?.label ?? capitalizeFirstLetter(category);
}
