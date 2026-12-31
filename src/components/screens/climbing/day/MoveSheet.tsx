import { Pressable, View } from "react-native";

import NeonText from "@/components/neon/NeonText";
import Sheet from "@/components/neon/Sheet";
import { ClimbingData, Cycle } from "@/lib/types/climbing";
import { chunkArray } from "@/util/arrays/chunkArray";
import { SESSION_TYPES } from "@/util/climbing/constants";
import { formatDay, getCycleDays, getDayType, getMoveProblem } from "@/util/climbing/cycles";
import { cn } from "@/util/ui";

type Props = {
  data: ClimbingData;
  cycle: Cycle;
  date: string;
  today: string;
  onMove: (to: string) => void;
  onClose: () => void;
};

/**
 * A sheet to move a session to another day by tapping, for those who cannot or do not want to drag it.
 *
 * @param props - The day to move and what picking another one does.
 * @returns The sheet.
 */
const MoveSheet = ({ data, cycle, date, today, onMove, onClose }: Props) => (
  <Sheet title="Move to which day?" onClose={onClose}>
    <View className="gap-1">
      {chunkArray(getCycleDays(cycle), cycle.roundDays.length).map((days) => (
        <View key={days[0]} className="flex-row gap-1">
          {days.map((to) => {
            const type = getDayType(data, cycle, to);
            const isDisabled = to === date || getMoveProblem(data, date, to, today) !== null;
            return (
              <Pressable
                key={to}
                onPress={() => onMove(to)}
                disabled={isDisabled}
                accessibilityRole="button"
                accessibilityLabel={`${formatDay(to)}, ${type ? `swap with ${SESSION_TYPES[type].name}` : "rest day"}`}
                accessibilityState={{ selected: to === date, disabled: isDisabled }}
                className={cn(
                  "h-11 flex-1 items-center justify-center rounded-sharp bg-neon-option",
                  isDisabled && "opacity-35",
                  to === date && "border border-neon-accent opacity-100",
                )}
              >
                <NeonText font="mono" className="text-[15px] leading-[18px]">
                  {Number(to.slice(8))}
                </NeonText>
                <NeonText font="mono" className="h-[15px] text-[12px] leading-[15px]" style={type && { color: SESSION_TYPES[type].color }}>
                  {type ? SESSION_TYPES[type].short : ""}
                </NeonText>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
    <NeonText font="medium" className="text-[15px] leading-[20px] text-neon-muted">
      If the day has a session, the two swap.
    </NeonText>
  </Sheet>
);

export default MoveSheet;
