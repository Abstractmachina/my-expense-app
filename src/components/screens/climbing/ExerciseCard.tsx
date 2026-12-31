import { PropsWithChildren } from "react";
import { Pressable, View } from "react-native";

import NeonText from "@/components/neon/NeonText";
import Stepper from "@/components/neon/Stepper";
import { formatAmount, formatWeight } from "@/util/climbing/exercises";

type RowProps = { name: string; summary: string; onPress?: () => void };

/**
 * A closed exercise in a list.
 *
 * @param props - The exercise, its summary and what a tap does.
 * @returns The row.
 */
export const ExerciseRow = ({ name, summary, onPress }: RowProps) => (
  <Pressable
    onPress={onPress}
    disabled={!onPress}
    accessibilityRole="button"
    accessibilityLabel={`${name}, ${summary}`}
    accessibilityState={onPress && { expanded: false }}
    className="h-11 flex-row items-center gap-2.5 rounded-sharp border border-neon-accent/[0.22] bg-neon-control px-3.5"
  >
    <NeonText numberOfLines={1} className="flex-1 text-[18px]">
      {name}
    </NeonText>
    <NeonText font="medium" className="text-[16px] text-neon-muted">
      {summary}
    </NeonText>
  </Pressable>
);

type CardProps = PropsWithChildren<{
  name: string;
  hint: string;
  setCount: number;
  amount: number;
  kg: number;
  /** Closes the card, by a tap on its label. */
  onClose: () => void;
  /** Adds or takes away one set. Taking away the last one removes the exercise. */
  onSets: (by: 1 | -1) => void;
  onAmount: (by: 1 | -1) => void;
  onWeight: (by: 1 | -1) => void;
}>;

/**
 * An open exercise, with steppers for its sets, amount and weight.
 *
 * @param props - The values and what the steppers do. The children go between them.
 * @returns The card.
 */
export const ExerciseCard = ({ name, hint, setCount, amount, kg, onClose, onSets, onAmount, onWeight, children }: CardProps) => (
  <View className="gap-2 rounded-sharp border border-neon-accent/[0.65] bg-neon-control pb-2 pl-3.5 pr-1.5 pt-1.5">
    <View className="flex-row items-center">
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={hint ? `${name}, ${hint}` : name}
        accessibilityState={{ expanded: true }}
        className="min-h-11 flex-1 justify-center"
      >
        <NeonText numberOfLines={1} className="text-[19px] leading-[24px]">
          {name}
        </NeonText>
        <NeonText font="medium" numberOfLines={1} className="text-[15px] leading-[19px] text-neon-muted">
          {hint}
        </NeonText>
      </Pressable>
      <Stepper
        value={`${setCount} ${setCount === 1 ? "set" : "sets"}`}
        lessLabel={setCount > 1 ? "One set fewer" : `Remove ${name}`}
        moreLabel="One more set"
        onLess={() => onSets(-1)}
        onMore={() => onSets(1)}
        textClassName="font-neon-semibold text-[16px]"
      />
    </View>
    {children}
    <View className="flex-row gap-2 pr-0.5">
      <Stepper
        isFilled
        className="flex-1"
        value={formatAmount(name, amount)}
        lessLabel="Less"
        moreLabel="More"
        onLess={() => onAmount(-1)}
        onMore={() => onAmount(1)}
      />
      <Stepper
        isFilled
        className="flex-1"
        value={formatWeight(name, kg)}
        lessLabel="1 kg lighter"
        moreLabel="1 kg heavier"
        onLess={() => onWeight(-1)}
        onMore={() => onWeight(1)}
      />
    </View>
  </View>
);
