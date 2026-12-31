import { LucideIcon } from "lucide-react-native";
import { Pressable } from "react-native";

import { Icon } from "@/components/rnr/icon";
import { cn } from "@/util/ui";

type Props = {
  icon: LucideIcon;
  /** Read out by screen readers. */
  label: string;
  onPress: () => void;
  disabled?: boolean;
  size?: number;
  className?: string;
};

/**
 * A button with only an icon.
 *
 * @param props - The icon, its label and what it does.
 * @returns The button.
 */
const IconButton = ({ icon, label, onPress, disabled, size = 20, className }: Props) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityLabel={label}
    className={cn("size-11 items-center justify-center active:opacity-60", disabled && "opacity-35", className)}
  >
    <Icon as={icon} size={size} strokeWidth={2.4} className="text-neon-text" />
  </Pressable>
);

export default IconButton;
