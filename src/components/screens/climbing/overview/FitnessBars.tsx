import { View } from "react-native";

import NeonText from "@/components/neon/NeonText";
import { cn } from "@/util/ui";

const STEPS = [5, 4, 3, 2, 1];

type Props = {
  /** The average of each round, null if nothing is logged. */
  averages: (number | null)[];
  /** The running round, or -1. */
  current: number;
};

/**
 * The average fitness of each round as bars of five steps. A step can be filled in part.
 *
 * @param props - The averages and the running round.
 * @returns The bars.
 */
const FitnessBars = ({ averages, current }: Props) => (
  <View
    accessible
    accessibilityRole="image"
    accessibilityLabel={`Average fitness by round: ${averages
      .map((average, i) => `round ${i + 1} ${average === null ? "not logged" : average.toFixed(1)}`)
      .join(", ")}`}
    className="mt-2 flex-row gap-2"
  >
    {averages.map((average, i) => (
      <View key={i} className="flex-1 gap-[3px]">
        <NeonText font="mono" className="h-[18px] text-center text-[13px] leading-[18px]">
          {average?.toFixed(1) ?? ""}
        </NeonText>
        {STEPS.map((step) => {
          const share = Math.max(0, Math.min(1, (average ?? 0) - step + 1));
          return (
            <View key={step} className="h-2 bg-neon-track">
              <View
                className={cn("h-full", i === current ? "bg-neon-accent" : "bg-neon-text")}
                style={{ width: `${Math.round(share * 100)}%` }}
              />
            </View>
          );
        })}
      </View>
    ))}
  </View>
);

export default FitnessBars;
