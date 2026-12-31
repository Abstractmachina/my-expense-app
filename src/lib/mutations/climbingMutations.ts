import { mutationOptions, useMutation, useMutationState, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner-native";

import { sendMessage } from "@/components/informative/sendMessage";
import { climbingOptions, SAVE_CLIMBING_KEY } from "@/lib/queries/climbingQueries";
import { saveClimbing } from "@/lib/serverActions/climbingActions";
import { ClimbingChange, ClimbingData } from "@/lib/types/climbing";
import { applyChange, EMPTY_CLIMBING, invertChange } from "@/util/climbing/changes";

/** The Toaster of the Climbing section. */
export const CLIMBING_TOASTER = "climbing";
const UNDO_MS = 6_000;

/** Settings of the mutation that saves climbing data. The query client also needs them, to send saves kept from an earlier run. */
export const saveClimbingOptions = mutationOptions({
  mutationKey: SAVE_CLIMBING_KEY,
  // One at a time, so that they are stored in the order they were made.
  scope: { id: "climbing" },
  networkMode: "online",
  // Never given up, not even if the backend refuses: a training entry must not get lost.
  retry: true,
  mutationFn: (change: ClimbingChange) => saveClimbing(change),
});

/**
 * Gives a function that changes the climbing data. Screens show the change at once; it is sent in the background.
 *
 * @returns The function. It gets the latest data and returns the change; with a message, that is shown with Undo.
 */
export function useSaveClimbing(): (
  makeChange: (data: ClimbingData) => ClimbingChange,
  message?: string,
) => void {
  const client = useQueryClient();
  const { mutate } = useMutation(saveClimbingOptions);

  const save = (change: ClimbingChange) => {
    // Written here and not in onMutate, which runs later: two quick taps must build on each other.
    client.setQueryData(climbingOptions.queryKey, (data) => data && applyChange(data, change));
    mutate(change);
  };

  return (makeChange, message) => {
    const data = client.getQueryData(climbingOptions.queryKey) ?? EMPTY_CLIMBING;
    const change = makeChange(data);
    const undo = invertChange(data, change);
    // An older Undo would also take back what is saved now.
    toast.dismiss();
    save(change);
    if (message) {
      sendMessage({
        message,
        duration: UNDO_MS,
        toasterId: CLIMBING_TOASTER,
        action: {
          label: "Undo",
          onClick: () => {
            toast.dismiss();
            save(undo);
          },
        },
      });
    }
  };
}

/**
 * Tells whether saves are stuck on the phone.
 *
 * @returns Why, or null if everything is sent.
 */
export function useUnsentClimbing(): "offline" | "failing" | null {
  const [first = null] = useMutationState({
    filters: { mutationKey: SAVE_CLIMBING_KEY, status: "pending" },
    // Only the first counts: those behind it are also paused while it is being sent.
    select: ({ state }) => (state.failureCount > 0 ? ("failing" as const) : state.isPaused ? ("offline" as const) : null),
  });
  return first;
}
