import { Pressable, View } from "react-native";

import { ThemedText } from "@/components/styled-components/themed-text";
import { HOUR_CATEGORIES, HourCategory } from "@/lib/types/hours";
import { cn } from "@/util/ui";
import { HOUR_COLORS } from "./HOUR_COLORS";

type Props = {
  /** The selected category; null is the eraser. */
  brush: HourCategory | null;
  setBrush: (brush: HourCategory | null) => void;
};

/**
 * Picks what a drag paints: one of the categories, or the eraser.
 *
 * @param props - The selected brush and its setter.
 * @returns The row of brush buttons.
 */
const BrushBar = ({ brush, setBrush }: Props) => {
  return (
    <View className="flex-row gap-2">
      {[...HOUR_CATEGORIES, null].map((category) => {
        const isActive = brush === category;
        return (
          <Pressable
            key={category ?? "Erase"}
            onPress={() => setBrush(category)}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            className={cn(
              "h-[60px] flex-1 items-center justify-center gap-[7px] rounded-[18px] bg-hours-surface",
              isActive && (category ? HOUR_COLORS[category] : "bg-hours-text"),
            )}
          >
            <View
              className={cn(
                "size-3.5 rounded",
                category
                  ? isActive ? "bg-hours-ink" : HOUR_COLORS[category]
                  : cn("border-2", isActive ? "border-hours-ink" : "border-hours-muted"),
              )}
            />
            <ThemedText
              type="small"
              numberOfLines={1}
              className={cn("font-semibold", isActive ? "text-hours-ink" : "text-hours-text")}
            >
              {category ?? "Erase"}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
};

export default BrushBar;
