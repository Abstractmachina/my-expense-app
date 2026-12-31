import { useSaveClimbing } from "@/lib/mutations/climbingMutations";
import { useClimbingQuery } from "@/lib/queries/climbingQueries";
import { ClimbingData } from "@/lib/types/climbing";
import { EMPTY_CLIMBING } from "@/util/climbing/changes";
import { useToday } from "./use-today";

/**
 * Gives a climbing screen its data. The Climbing layout only shows screens once the data is loaded.
 *
 * @returns The data, today's day key, and the function that saves changes.
 */
export function useClimbing(): { data: ClimbingData; today: string; save: ReturnType<typeof useSaveClimbing> } {
  const { data = EMPTY_CLIMBING } = useClimbingQuery();
  return { data, today: useToday(), save: useSaveClimbing() };
}
