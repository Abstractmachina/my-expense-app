import { Pressable, ScrollView, View } from "react-native";

import { ThemedText } from "@/components/styled-components/themed-text";
import { HourCategory } from "@/payload-types";
import { needsWhiteText } from "@/util/hours/colors";
import { cn } from "@/util/ui";

const BUTTON = "h-[60px] min-w-14 items-center justify-center gap-[7px] rounded-[18px] bg-hours-surface px-1";

type Props = {
  /** The categories that can be painted. */
  categories: HourCategory[];
  /** The id of the selected category; null is the eraser, undefined is nothing. */
  brush: number | null | undefined;
  setBrush: (brush: number | null) => void;
};

/**
 * Picks what a drag paints: one of the categories, or the eraser. The categories scroll sideways if they do not fit.
 *
 * @param props - The categories, the selected brush and its setter.
 * @returns The row of brush buttons.
 */
const BrushBar = ({ categories, brush, setBrush }: Props) => {
  const isErasing = brush === null;
  return (
    <View className="h-[60px] flex-row gap-2">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="flex-1"
        contentContainerClassName="grow gap-2"
      >
        {categories.map(({ id, label, color }) => {
          const isActive = brush === id;
          const isWhite = isActive && needsWhiteText(color);
          return (
            <Pressable
              key={id}
              onPress={() => setBrush(id)}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              className={cn(BUTTON, "max-w-32 grow basis-0")}
              style={isActive && { backgroundColor: color }}
            >
              <View
                className={cn("size-3.5 rounded", isWhite ? "bg-white" : "bg-hours-ink")}
                style={!isActive && { backgroundColor: color }}
              />
              <ThemedText
                type="small"
                numberOfLines={1}
                className={cn(
                  "font-semibold",
                  isWhite ? "text-white" : isActive ? "text-hours-ink" : "text-hours-text",
                )}
              >
                {label}
              </ThemedText>
            </Pressable>
          );
        })}
      </ScrollView>
      <Pressable
        onPress={() => setBrush(null)}
        accessibilityRole="button"
        accessibilityState={{ selected: isErasing }}
        className={cn(BUTTON, isErasing && "bg-hours-text")}
      >
        <View className={cn("size-3.5 rounded border-2", isErasing ? "border-hours-ink" : "border-hours-muted")} />
        <ThemedText type="small" className={cn("font-semibold", isErasing ? "text-hours-ink" : "text-hours-text")}>
          Erase
        </ThemedText>
      </Pressable>
    </View>
  );
};

export default BrushBar;
