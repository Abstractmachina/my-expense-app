import { Pressable } from "react-native";

import NeonText from "@/components/neon/NeonText";
import { NEON } from "@/lib/theme";
import { cn } from "@/util/ui";

type Props = {
  name: string;
  short: string;
  color: string;
  isSelected: boolean;
  onPress: () => void;
  disabled?: boolean;
  /** Puts the short form above the name. */
  isStacked?: boolean;
  /** Share of the row, for names of different length. */
  flex?: number;
};

/**
 * A button for a session type, filled in its color once selected.
 *
 * @param props - The type and whether it is selected.
 * @returns The button.
 */
const TypeButton = ({ name, short, color, isSelected, onPress, disabled, isStacked, flex = 1 }: Props) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityLabel={name}
    accessibilityState={{ selected: isSelected, disabled: !!disabled }}
    className={cn(
      "items-center justify-center gap-1.5 rounded-sharp border border-neon-accent/[0.22] bg-neon-control",
      isStacked ? "h-[50px]" : "h-11 flex-row",
    )}
    style={[{ flex }, isSelected && { backgroundColor: color, borderColor: color }]}
  >
    <NeonText font="mono" className="text-[13px] leading-[15px]" style={{ color: isSelected ? NEON.page : color }}>
      {short}
    </NeonText>
    <NeonText
      numberOfLines={1}
      className={cn(isStacked ? "text-[14px] leading-[18px]" : "text-[15px]", isSelected && "text-neon-page")}
    >
      {name}
    </NeonText>
  </Pressable>
);

export default TypeButton;
