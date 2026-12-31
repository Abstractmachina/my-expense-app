import { Stack } from "expo-router";

import NeonToaster from "@/components/neon/NeonToaster";
import ClimbingGate from "@/components/screens/climbing/ClimbingGate";
import { CLIMBING_TOASTER } from "@/lib/mutations/climbingMutations";
import { NEON } from "@/lib/theme";

// Opening a screen by link still leads back to the overview.
export const unstable_settings = { anchor: "index" };

/**
 * Layout for the Climbing section: its screens open on top of each other, inside the tab.
 *
 * @returns The stack, once the data is loaded, and the messages with Undo.
 */
export default function ClimbingLayout() {
  return (
    <>
      <ClimbingGate>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: NEON.page } }} />
      </ClimbingGate>
      <NeonToaster id={CLIMBING_TOASTER} position="bottom-center" offset={8} />
    </>
  );
}
