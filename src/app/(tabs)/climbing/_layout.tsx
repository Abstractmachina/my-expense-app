import { Stack } from "expo-router";

import { Toaster } from "@/components/rnr/sonner";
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
      <Toaster
        id={CLIMBING_TOASTER}
        theme="dark"
        position="bottom-center"
        offset={8}
        toastOptions={{
          style: { backgroundColor: NEON.sheet, borderColor: NEON.text, borderWidth: 1, borderRadius: 2 },
          titleStyle: { color: NEON.text, fontFamily: "Rajdhani-SemiBold", fontSize: 16, fontWeight: "normal" },
          actionButtonStyle: { backgroundColor: NEON.text, borderRadius: 2, height: 44, paddingHorizontal: 16 },
          actionButtonTextStyle: { color: NEON.page, fontFamily: "Rajdhani-Bold", fontSize: 16, fontWeight: "normal" },
        }}
      />
    </>
  );
}
