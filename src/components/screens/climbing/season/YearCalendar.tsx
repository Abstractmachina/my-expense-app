import { memo } from "react";
import { GestureResponderEvent, Pressable, View } from "react-native";

import Hatch from "@/components/neon/Hatch";
import NeonText from "@/components/neon/NeonText";
import { ClimbingData, Cycle } from "@/lib/types/climbing";
import { getOutdoorDays } from "@/util/climbing/climbs";
import { SESSION_TYPES } from "@/util/climbing/constants";
import { getCycleEnd, isInCycle, isMissed, listCycles } from "@/util/climbing/cycles";
import { getYearMonths } from "@/util/climbing/season";
import { cn } from "@/util/ui";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS_IN_ROW = 31;
const LABEL_WIDTH = 30;

type Props = {
  data: ClimbingData;
  year: number;
  today: string;
  /** The number of the picked cycle, if any. */
  picked: number | null;
  /** The width of the calendar, to find the tapped day. */
  width: number;
  onPick: (cycle: Cycle) => void;
};

/**
 * A year as one row per month and one square per day, on a band for each cycle.
 *
 * @param props - The year and what tapping a cycle does.
 * @returns The calendar.
 */
const YearCalendar = ({ data, year, today, picked, width, onPick }: Props) => {
  const cycles = listCycles(data);
  const ends = new Map(cycles.map((cycle) => [cycle.number, getCycleEnd(cycle)]));
  const outdoorDays = new Set(getOutdoorDays(data));

  // One button per month: 365 of them would be slow, and too small to hit anyway.
  function handlePress(event: GestureResponderEvent, days: string[]) {
    const day = Math.floor((event.nativeEvent.locationX - LABEL_WIDTH) / ((width - LABEL_WIDTH) / DAYS_IN_ROW));
    const cycle = days[day] && cycles.find((other) => isInCycle(other, days[day]));
    if (cycle) onPick(cycle);
  }

  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {getYearMonths(year).map((days, month) => (
        <Pressable
          key={month}
          testID={`month-${month + 1}`}
          onPress={(event) => handlePress(event, days)}
          className="h-[19px] flex-row items-center"
        >
          <View pointerEvents="none" className="flex-1 flex-row items-center">
            <NeonText className="text-[13px] leading-[19px] text-neon-muted" style={{ width: LABEL_WIDTH }}>
              {MONTH_NAMES[month]}
            </NeonText>
            {Array.from({ length: DAYS_IN_ROW }, (_, i) => {
              const date = days[i];
              if (!date) return <View key={i} className="flex-1" />;
              const cycle = cycles.find((other) => date >= other.start && date <= (ends.get(other.number) ?? ""));
              const session = data.sessions[date]?.finished ? data.sessions[date] : undefined;
              const isFull = !!session || outdoorDays.has(date);
              const type = session?.type ?? (outdoorDays.has(date) ? "outdoor" : cycle?.planned[date]);
              const color = type && SESSION_TYPES[type].color;
              const isStart = date === cycle?.start;
              return (
                <View
                  key={i}
                  className={cn(
                    "h-[17px] flex-1 px-[0.5px] py-0.5",
                    cycle && (cycle.number === picked ? "bg-neon-picked" : "bg-neon-band"),
                    isStart && "rounded-l-[3px]",
                    date === ends.get(cycle?.number ?? -1) && "rounded-r-[3px]",
                    picked !== null && cycle?.number !== picked && "opacity-30",
                  )}
                >
                  <View
                    className="flex-1 items-center justify-center overflow-hidden rounded-[1px]"
                    style={[
                      isFull && { backgroundColor: color },
                      !isFull && color ? { borderWidth: 1, borderColor: color } : null,
                      !isFull && date >= today && { opacity: 0.65 },
                      date === today && { borderWidth: 1, borderColor: "#00f0ff", opacity: 1 },
                    ]}
                  >
                    {color && cycle && isMissed(data, cycle, date, today) && !isFull && <Hatch color={color} line={1.2} gap={1.8} />}
                    {isStart && (
                      <NeonText
                        font="mono"
                        maxFontSizeMultiplier={1}
                        className={cn(cycle.number > 9 ? "text-[9px]" : "text-[12px]", "leading-[13px]", isFull && "text-neon-page")}
                      >
                        {cycle.number}
                      </NeonText>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </Pressable>
      ))}
    </View>
  );
};

export default memo(YearCalendar);
