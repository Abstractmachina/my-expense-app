import { ComponentProps } from "react";

import { Toaster } from "@/components/rnr/sonner";
import { NEON } from "@/lib/theme";

/**
 * Shows the messages of a neon screen.
 *
 * @param props - Toaster props, e.g. its id and position.
 * @returns The toaster.
 */
const NeonToaster = (props: ComponentProps<typeof Toaster>) => (
  <Toaster
    theme="dark"
    toastOptions={{
      style: { backgroundColor: NEON.sheet, borderColor: NEON.text, borderWidth: 1, borderRadius: 2 },
      titleStyle: { color: NEON.text, fontFamily: "Rajdhani-SemiBold", fontSize: 16, fontWeight: "normal" },
      descriptionStyle: { color: NEON.muted, fontFamily: "Rajdhani-Medium", fontSize: 15, fontWeight: "normal" },
      actionButtonStyle: { backgroundColor: NEON.text, borderRadius: 2, height: 44, paddingHorizontal: 16 },
      actionButtonTextStyle: { color: NEON.page, fontFamily: "Rajdhani-Bold", fontSize: 16, fontWeight: "normal" },
    }}
    {...props}
  />
);

export default NeonToaster;
