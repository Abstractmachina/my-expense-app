import { LucideIcon } from "lucide-react-native";
import { Pressable } from "react-native";

import { Icon } from "@/components/rnr/icon";
import { cn } from "@/util/ui";
import NeonText from "./NeonText";

type Props = {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  /** Shown before the label. */
  icon?: LucideIcon;
  disabled?: boolean;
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
const NeonButton = ({ label, onPress, accessibilityLabel, icon, disabled, isPrimary, className }: Props) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    className={cn(
      "h-11 flex-row items-center justify-center gap-1.5 rounded-sharp border border-neon-accent/[0.22] px-3.5 active:bg-neon-option",
      isPrimary && "h-12 border-neon-accent bg-neon-accent/[0.1]",
      disabled && "opacity-35",
      className,
    )}
  >
    {icon && <Icon as={icon} size={16} strokeWidth={2.4} className="text-neon-text" />}
    <NeonText font={isPrimary ? "bold" : "semibold"} className={isPrimary ? "text-[17px] text-neon-accent" : "text-[16px]"}>
      {label}
    </NeonText>
  </Pressable>
);

export default NeonButton;
