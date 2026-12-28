import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/rnr/icon";
import { ThemedText } from "@/components/styled-components/themed-text";
import { cn } from "@/util/ui";

type Props = {
  title: string;
  total: string;
  note: string;
  /** What the arrows step through, for their screen reader labels. */
  period: "week" | "month";
  /** Whether this is the running period, which has no next one yet. */
  isCurrent: boolean;
  /** Called with -1 for the previous period and 1 for the next. */
  onStep: (offset: number) => void;
};

/**
 * The headline card of the week and month views, with arrows to other periods.
 *
 * @param props - The texts to show and the step handler.
 * @returns The card.
 */
const SummaryCard = ({ title, total, note, period, isCurrent, onStep }: Props) => {
  return (
    <View className="gap-1.5 rounded-[26px] bg-hours-accent pb-5 pl-5 pr-2 pt-2">
      <View className="flex-row items-center justify-between">
        <ThemedText className="text-[15px] font-semibold text-hours-ink">{title}</ThemedText>
        <View className="flex-row gap-1">
          <Pressable
            onPress={() => onStep(-1)}
            accessibilityRole="button"
            accessibilityLabel={`Previous ${period}`}
            className="size-11 items-center justify-center rounded-full bg-black/10"
          >
            <Icon as={ChevronLeft} size={18} strokeWidth={2.4} className="text-hours-ink" />
          </Pressable>
          <Pressable
            onPress={() => onStep(1)}
            disabled={isCurrent}
            accessibilityRole="button"
            accessibilityLabel={`Next ${period}`}
            className={cn("size-11 items-center justify-center rounded-full bg-black/10", isCurrent && "opacity-45")}
          >
            <Icon as={ChevronRight} size={18} strokeWidth={2.4} className="text-hours-ink" />
          </Pressable>
        </View>
      </View>
      <ThemedText className="text-[56px] font-bold leading-[60px] tracking-tighter text-hours-ink">{total}</ThemedText>
      <ThemedText className="text-[15px] text-hours-ink">{note}</ThemedText>
    </View>
  );
};

export default SummaryCard;
