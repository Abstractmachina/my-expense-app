import { Pressable, ScrollView, View } from "react-native";

import NeonText from "@/components/neon/NeonText";
import { HourCategory } from "@/payload-types";
import { needsWhiteText } from "@/util/hours/colors";
import { cn } from "@/util/ui";

const BUTTON = "h-14 min-w-[60px] items-center justify-center gap-1.5 rounded-sharp border border-neon-accent/[0.22] bg-neon-control px-1";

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
    <View className="h-14 flex-row gap-1.5">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="flex-1"
        contentContainerClassName="grow gap-1.5"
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
                className={cn("size-3 rounded-[1px]", isWhite ? "bg-white" : "bg-neon-page")}
                style={!isActive && { backgroundColor: color }}
              />
              <NeonText
                numberOfLines={1}
                className={cn("text-[16px] leading-[18px]", isWhite ? "text-white" : isActive && "text-neon-page")}
              >
                {label}
              </NeonText>
            </Pressable>
          );
        })}
      </ScrollView>
      <Pressable
        onPress={() => setBrush(null)}
        accessibilityRole="button"
        accessibilityState={{ selected: isErasing }}
        className={cn(BUTTON, "w-[65px]", isErasing && "bg-neon-text")}
      >
        <View className={cn("size-3 rounded-[1px] border-2", isErasing ? "border-neon-page" : "border-neon-muted")} />
        <NeonText className={cn("text-[16px] leading-[18px]", isErasing && "text-neon-page")}>Erase</NeonText>
      </Pressable>
    </View>
  );
};

export default BrushBar;
