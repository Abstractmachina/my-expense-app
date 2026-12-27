import { useMutation, useQueryClient } from "@tanstack/react-query";

import { sendMessage } from "@/components/informative/sendMessage";
import { hoursDayOptions } from "@/lib/queries/hoursQueries";
import { saveHoursDay } from "@/lib/serverActions/hoursActions";
import { DaySlots } from "@/lib/types/hours";

/**
 * Mutation that saves one day of hours. The screen shows the new day at once; a failed save reloads the stored one.
 *
 * @returns The react-query mutation object.
 */
export function useSaveHoursDayMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    // One at a time, so quick strokes are stored in the order they were painted.
    scope: { id: "hours" },
    mutationFn: ({ dateKey, slots }: { dateKey: string; slots: DaySlots }) => saveHoursDay(dateKey, slots),
    onMutate: ({ dateKey, slots }) => {
      queryClient.setQueryData(hoursDayOptions(dateKey).queryKey, slots);
    },
    onError: (error: Error, { dateKey }) => {
      sendMessage({ message: "Error saving hours", description: error.message });
      return queryClient.invalidateQueries({ queryKey: hoursDayOptions(dateKey).queryKey });
    },
  });
}
