import { Pressable, View } from "react-native";

import { chunkArray } from "@/util/arrays/chunkArray";
import { cn } from "@/util/ui";
import NeonText from "./NeonText";

type Props = {
  options: readonly string[];
  /** The selected option, if any. */
  value?: string | null;
  onChange: (value: string) => void;
  columns: number;
  isLeftAligned?: boolean;
};

/**
 * Option buttons in rows, as used inside a sheet.
 *
 * @param props - The options, the selected one and the setter.
 * @returns The grid.
 */
const ChoiceGrid = ({ options, value, onChange, columns, isLeftAligned }: Props) => (
  <View className="gap-1.5">
    {chunkArray([...options], columns).map((row) => (
      <View key={row[0]} className="flex-row gap-1.5">
        {row.map((option) => {
          const isSelected = option === value;
          return (
            <Pressable
              key={option}
              onPress={() => onChange(option)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              className={cn(
                "h-11 flex-1 items-center justify-center rounded-sharp bg-neon-option active:opacity-60",
                isLeftAligned && "items-start",
                isSelected && "bg-neon-accent/[0.16]",
              )}
            >
              <NeonText numberOfLines={1} className={cn("text-[17px]", isLeftAligned && "px-3.5", isSelected && "text-neon-accent")}>
                {option}
              </NeonText>
            </Pressable>
          );
        })}
        {/* Keeps the last row in line with the others. */}
        {Array.from({ length: columns - row.length }, (_, i) => (
          <View key={i} className="flex-1" />
        ))}
      </View>
    ))}
  </View>
);

export default ChoiceGrid;
