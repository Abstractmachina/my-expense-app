import { useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import Svg, { Path } from "react-native-svg";

import { NEON } from "@/lib/theme";
import { cn } from "@/util/ui";
import NeonText from "./NeonText";

const CUT = 14;

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  className?: string;
};

/**
 * The main button of a screen, with two corners cut off.
 *
 * @param props - The label and what it does.
 * @returns The button.
 */
const CutButton = ({ label, onPress, disabled, className }: Props) => {
  const [{ width: w, height: h }, setSize] = useState({ width: 0, height: 0 });
  const color = disabled ? NEON.muted : NEON.accent;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onLayout={(event) => setSize(event.nativeEvent.layout)}
      accessibilityRole="button"
      className={cn("h-[52px] items-center justify-center px-4 active:opacity-60", className)}
    >
      {w > 0 && (
        <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
          <Path
            d={`M0 0H${w - CUT}L${w} ${CUT}V${h}H${CUT}L0 ${h - CUT}Z`}
            fill={disabled ? NEON.control : NEON.accent}
            fillOpacity={disabled ? 1 : 0.1}
          />
          <Path
            d={`M${w - CUT} 0.5H0.5V${h - CUT}M${CUT} ${h - 0.5}H${w - 0.5}V${CUT}`}
            fill="none"
            stroke={color}
          />
        </Svg>
      )}
      <NeonText
        font="bold"
        numberOfLines={1}
        adjustsFontSizeToFit
        className={cn("text-[18px] uppercase tracking-[1.4px]", disabled ? "text-neon-muted" : "text-neon-accent")}
      >
        {label}
      </NeonText>
    </Pressable>
  );
};

export default CutButton;
