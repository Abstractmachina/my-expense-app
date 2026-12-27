import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { Icon } from "@/components/rnr/icon";
import { ThemedText } from "@/components/styled-components/themed-text";
import { useHoursDaysQuery } from "@/lib/queries/hoursQueries";
import { HOUR_CATEGORIES } from "@/lib/types/hours";
import { addDays, formatDayTitle, formatWeekTitle, getWeekDays, toDateKey } from "@/util/hours/dates";
import { countByCategory, countLogged, emptyDay, formatSlotDuration, SLOTS_PER_HOUR } from "@/util/hours/slots";
import { cn } from "@/util/ui";
import { HOUR_COLORS } from "./HOUR_COLORS";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const CHART_HEIGHT = 200;

type Props = {
  now: Date;
};

/**
 * Sums up a week of logged hours: total, a bar per day and a split by category.
 *
 * @param props - The current time.
 * @returns The week view.
 */
const WeekView = ({ now }: Props) => {
  const todayKey = toDateKey(now);
  const [weekKey, setWeekKey] = useState(todayKey);
  const [pickedDay, setPickedDay] = useState<string | null>(null);

  const weekDays = getWeekDays(weekKey);
  const isCurrentWeek = weekDays.includes(todayKey);
  const queries = useHoursDaysQuery(weekDays);
  const days = weekDays.map((dateKey, i) => ({ dateKey, slots: queries[i].data ?? emptyDay() }));

  const total = days.reduce((sum, day) => sum + countLogged(day.slots), 0);
  // Today is unfinished, so it stays out of the average.
  const fullDays = days.filter((day) => day.dateKey < todayKey);
  const average = fullDays.reduce((sum, day) => sum + countLogged(day.slots), 0) / fullDays.length;

  // The axis ends on an even hour, so that its middle is a whole hour too.
  const longestDay = Math.max(...days.map((day) => countLogged(day.slots)));
  const axisHours = Math.max(8, Math.ceil(longestDay / SLOTS_PER_HOUR / 2) * 2);
  const slotHeight = CHART_HEIGHT / (axisHours * SLOTS_PER_HOUR);

  const listed = days.filter((day) => !pickedDay || day.dateKey === pickedDay).map((day) => day.slots);
  const counts = countByCategory(listed);
  const listedTotal = listed.reduce((sum, slots) => sum + countLogged(slots), 0);

  let averageText = "No full day yet";
  if (fullDays.length > 0) {
    averageText = `${formatSlotDuration(Math.round(average))} a day on average${isCurrentWeek ? ", before today" : ""}`;
  }
  if (queries.some((query) => query.isError)) averageText = "Some days could not be read";

  function openWeek(offset: number) {
    setWeekKey(addDays(weekKey, offset * 7));
    setPickedDay(null);
  }

  return (
    <ScrollView className="flex-1" contentContainerClassName="gap-3.5">
      <View className="gap-1.5 rounded-[26px] bg-hours-accent pb-5 pl-5 pr-2 pt-2">
        <View className="flex-row items-center justify-between">
          <ThemedText className="text-[15px] font-semibold text-hours-ink">
            {formatWeekTitle(weekDays, todayKey)}
          </ThemedText>
          <View className="flex-row gap-1">
            <Pressable
              onPress={() => openWeek(-1)}
              accessibilityRole="button"
              accessibilityLabel="Previous week"
              className="size-11 items-center justify-center rounded-full bg-black/10"
            >
              <Icon as={ChevronLeft} size={18} strokeWidth={2.4} className="text-hours-ink" />
            </Pressable>
            <Pressable
              onPress={() => openWeek(1)}
              disabled={isCurrentWeek}
              accessibilityRole="button"
              accessibilityLabel="Next week"
              className={cn(
                "size-11 items-center justify-center rounded-full bg-black/10",
                isCurrentWeek && "opacity-45",
              )}
            >
              <Icon as={ChevronRight} size={18} strokeWidth={2.4} className="text-hours-ink" />
            </Pressable>
          </View>
        </View>
        <ThemedText className="text-[56px] font-bold leading-[60px] tracking-tighter text-hours-ink">
          {formatSlotDuration(total)}
        </ThemedText>
        <ThemedText className="text-[15px] text-hours-ink">{averageText}</ThemedText>
      </View>

      <View className="h-[236px]">
        {[axisHours, axisHours / 2, 0].map((hour) => (
          <View
            key={hour}
            className="absolute inset-x-0 border-t border-hours-line"
            style={{ top: CHART_HEIGHT * (1 - hour / axisHours) }}
          >
            {hour > 0 && <ThemedText className="text-xs text-hours-muted">{hour}h</ThemedText>}
          </View>
        ))}
        <View className="ml-7 flex-1 flex-row">
          {days.map(({ dateKey, slots }, i) => {
            const isFuture = dateKey > todayKey;
            const isPicked = dateKey === pickedDay;
            const dayCounts = countByCategory([slots]);
            // The first category sits at the bottom of the bar.
            const segments = HOUR_CATEGORIES.filter((category) => dayCounts[category] > 0).reverse();
            return (
              <Pressable
                key={dateKey}
                onPress={() => setPickedDay(isPicked ? null : dateKey)}
                disabled={isFuture}
                accessibilityRole="button"
                accessibilityState={{ selected: isPicked, disabled: isFuture }}
                accessibilityLabel={`${formatDayTitle(dateKey, todayKey)}, ${
                  isFuture ? "nothing yet" : formatSlotDuration(countLogged(slots))
                }`}
                className="flex-1 items-center"
              >
                <View className={cn("h-[200px] w-6 justify-end gap-0.5", pickedDay && !isPicked && "opacity-35")}>
                  {segments.map((category, position) => (
                    <View
                      key={category}
                      className={cn(HOUR_COLORS[category], position === 0 && "rounded-t")}
                      style={{ height: Math.max(3, dayCounts[category] * slotHeight - 2) }}
                    />
                  ))}
                </View>
                <View className="h-9 justify-center">
                  <ThemedText
                    type="small"
                    className={cn(
                      "font-semibold text-hours-muted",
                      isPicked && "text-white",
                      isFuture && "opacity-75",
                    )}
                  >
                    {WEEKDAYS[i]}
                  </ThemedText>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View>
        <View className="h-11 flex-row items-center justify-between border-b border-hours-line">
          <ThemedText accessibilityRole="header" className="text-[15px] font-semibold text-hours-muted">
            {pickedDay ? `${formatDayTitle(pickedDay, todayKey)}, ${formatSlotDuration(listedTotal)}` : "Whole week"}
          </ThemedText>
          {pickedDay && (
            <Pressable
              onPress={() => setPickedDay(null)}
              accessibilityRole="button"
              className="h-11 justify-center pl-4"
            >
              <ThemedText type="small" className="font-semibold text-hours-accent">
                Show whole week
              </ThemedText>
            </Pressable>
          )}
        </View>
        {HOUR_CATEGORIES.map((category) => (
          <View key={category} className="h-[46px] flex-row items-center gap-3 border-b border-hours-surface">
            <View className={cn("size-3 rounded", HOUR_COLORS[category])} />
            <ThemedText className="flex-1 text-hours-text">{category}</ThemedText>
            <ThemedText type="small" className="w-11 text-right text-hours-muted">
              {Math.round((counts[category] / (listedTotal || 1)) * 100)}%
            </ThemedText>
            <ThemedText className="w-[76px] text-right font-semibold text-hours-text">
              {formatSlotDuration(counts[category])}
            </ThemedText>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

export default WeekView;
