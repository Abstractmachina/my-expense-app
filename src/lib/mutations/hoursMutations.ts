import { mutationOptions, useMutation, useMutationState } from "@tanstack/react-query";

import { sendMessage } from "@/components/informative/sendMessage";
import { PayloadError } from "@/lib/payloadRequest";
import { hoursMonthOptions, SAVE_HOURS_KEY, SaveHoursVariables } from "@/lib/queries/hoursQueries";
import { saveHoursDay } from "@/lib/serverActions/hoursActions";

/**
 * Decides whether a failed save may still work later.
 *
 * @param error - What went wrong.
 * @returns `false` if the backend refused the data or the key, `true` if it was unreachable or had a fault.
 */
export function isTemporaryError(error: Error): boolean {
  return !(error instanceof PayloadError) || error.status >= 500 || error.status === 408 || error.status === 429;
}

/**
 * Settings of the mutation that saves a day. The query client also needs them, to send saves kept from an earlier run.
 */
export const saveHoursDayOptions = mutationOptions({
  mutationKey: SAVE_HOURS_KEY,
  // One at a time, so quick strokes are stored in the order they were painted.
  scope: { id: "hours" },
  networkMode: "online",
  retry: (_count, error: Error) => isTemporaryError(error),
  mutationFn: ({ dateKey, slots }: SaveHoursVariables) => saveHoursDay(dateKey, slots),
  onMutate: ({ dateKey, slots }, { client }) => {
    client.setQueryData(hoursMonthOptions(dateKey).queryKey, (month) => month && { ...month, [dateKey]: slots });
  },
  onError: (error, { dateKey }, _result, { client }) => {
    sendMessage({ message: "Error saving hours", description: error.message });
    // Not awaited: the queue would wait for the reload.
    void client.invalidateQueries({ queryKey: hoursMonthOptions(dateKey).queryKey });
  },
});

/**
 * Mutation that saves one day of hours. The screen shows the new day at once; a refused save reloads the stored one.
 *
 * @returns The react-query mutation object.
 */
export function useSaveHoursDayMutation() {
  return useMutation(saveHoursDayOptions);
}

/**
 * Tells whether saves are stuck on the phone, because it is offline or the backend does not respond.
 *
 * @returns `true` while saves wait for a connection.
 */
export function useHasUnsentHours(): boolean {
  const [isStuck = false] = useMutationState({
    filters: { mutationKey: SAVE_HOURS_KEY, status: "pending" },
    // Only the first counts: those behind it are also paused while it is being sent.
    select: ({ state }) => state.isPaused || state.failureCount > 0,
  });
  return isStuck;
}
