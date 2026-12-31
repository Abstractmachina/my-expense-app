import { Pressable, View } from "react-native";

import { cn } from "@/util/ui";
import NeonText from "./NeonText";

type Props<T> = {
  options: { value: T; label: string; accessibilityLabel?: string; disabled?: boolean }[];
  value: T;
  onChange: (value: T) => void;
};

/**
 * A row of options, one of them selected.
 *
 * @param props - The options, the selected one and the setter.
 * @returns The control.
 */
const Segmented = <T extends string | number>({ options, value, onChange }: Props<T>) => (
  <View className="flex-row rounded-sharp border border-neon-accent/[0.22] p-0.5">
    {options.map((option) => {
      const isSelected = option.value === value;
      return (
        <Pressable
          key={option.value}
          onPress={() => onChange(option.value)}
          disabled={option.disabled}
          accessibilityRole="button"
          accessibilityLabel={option.accessibilityLabel}
          accessibilityState={{ selected: isSelected, disabled: !!option.disabled }}
          className={cn("h-11 flex-1 items-center justify-center rounded-sharp", isSelected && "bg-neon-accent/[0.16]")}
        >
          <NeonText
            className={cn(
              "text-[16px] text-neon-muted",
              option.disabled && "text-neon-disabled",
              isSelected && "text-neon-accent",
            )}
          >
            {option.label}
          </NeonText>
        </Pressable>
      );
    })}
  </View>
);

export default Segmented;
