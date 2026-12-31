import { useState } from "react";
import { Pressable, View } from "react-native";

import NeonText from "@/components/neon/NeonText";
import Pager from "@/components/neon/Pager";
import Sheet from "@/components/neon/Sheet";
import { ClimbingData } from "@/lib/types/climbing";
import { chunkArray } from "@/util/arrays/chunkArray";
import { formatDay, getStartLimits, isInCycle, isStartAllowed, PlanDraft } from "@/util/climbing/cycles";
import { addMonths, formatMonthTitle, getMonthDays, getWeekdayIndex, WEEKDAYS } from "@/util/hours/dates";
import { cn } from "@/util/ui";

type Props = {
  data: ClimbingData;
  draft: PlanDraft;
  today: string;
  onPick: (start: string) => void;
  onClose: () => void;
};

/**
 * A month calendar to pick the first day of a cycle. Days that are not allowed are greyed out.
 *
 * @param props - The cycle being planned and what picking a day does.
 * @returns The sheet.
 */
const StartSheet = ({ data, draft, today, onPick, onClose }: Props) => {
  const [month, setMonth] = useState(draft.start);
  const days = getMonthDays(month);
  const cells: (string | null)[] = [...Array<null>(getWeekdayIndex(days[0])).fill(null), ...days];
  while (cells.length % 7) cells.push(null);

  return (
    <Sheet title={`When does cycle ${draft.number} start?`} onClose={onClose}>
      <Pager
        title={formatMonthTitle(month)}
        unit="month"
        onPrevious={() => setMonth(addMonths(month, -1))}
        onNext={() => setMonth(addMonths(month, 1))}
      />
      <View>
        <View className="flex-row" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {WEEKDAYS.map((name) => (
            <NeonText key={name} font="medium" className="flex-1 text-center text-[14px] text-neon-muted">
              {name}
            </NeonText>
          ))}
        </View>
        {chunkArray(cells, 7).map((week, i) => (
          <View key={i} className="flex-row">
            {week.map((date, j) => {
              if (!date) return <View key={j} className="h-11 flex-1" />;
              const isStart = date === draft.start;
              const isAllowed = isStartAllowed(data, draft, date, today);
              const isInside = isInCycle(draft, date);
              return (
                <Pressable
                  key={date}
                  onPress={() => onPick(date)}
                  disabled={!isAllowed}
                  accessibilityRole="button"
                  accessibilityLabel={`${formatDay(date)}${isStart ? ", start" : ""}`}
                  accessibilityState={{ selected: isStart, disabled: !isAllowed }}
                  className={cn(
                    "h-11 flex-1 items-center justify-center rounded-sharp",
                    date === today && "border border-neon-muted",
                    isInside && "bg-neon-accent/[0.1]",
                    isStart && "bg-neon-accent",
                  )}
                >
                  <NeonText
                    font="mono"
                    className={cn("text-[17px]", !isAllowed && "text-neon-disabled", isStart && "text-neon-page")}
                  >
                    {Number(date.slice(8))}
                  </NeonText>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <NeonText font="medium" className="text-[15px] leading-[20px] text-neon-muted">
        {getStartLimits(data, draft, today).note}
      </NeonText>
    </Sheet>
  );
};

export default StartSheet;
