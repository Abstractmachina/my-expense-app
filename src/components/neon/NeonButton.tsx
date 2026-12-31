import { Pressable } from "react-native";

import { cn } from "@/util/ui";
import NeonText from "./NeonText";

type Props = {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  /** The main button of a sheet. */
  isPrimary?: boolean;
  className?: string;
};

/**
 * A plain outlined button.
 *
 * @param props - The label and what it does.
 * @returns The button.
 */
const NeonButton = ({ label, onPress, accessibilityLabel, isPrimary, className }: Props) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    className={cn(
      "h-11 items-center justify-center rounded-sharp border border-neon-accent/[0.22] px-3.5 active:bg-neon-option",
      isPrimary && "h-12 border-neon-accent bg-neon-accent/[0.1]",
      className,
    )}
  >
    <NeonText font={isPrimary ? "bold" : "semibold"} className={isPrimary ? "text-[17px] text-neon-accent" : "text-[16px]"}>
      {label}
    </NeonText>
  </Pressable>
);

export default NeonButton;
