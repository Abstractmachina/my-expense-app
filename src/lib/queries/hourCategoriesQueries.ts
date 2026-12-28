import { useQuery } from "@tanstack/react-query";

import { fetchHourCategories } from "../fetchers/hourCategoriesFetchers";

/**
 * Loads all hour categories, archived ones included.
 *
 * @returns The react-query result holding the categories in display order.
 */
export function useHourCategoriesQuery() {
  return useQuery({ queryKey: ["hourCategories"], queryFn: fetchHourCategories });
}
