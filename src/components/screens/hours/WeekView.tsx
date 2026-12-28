import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { ThemedText } from "@/components/styled-components/themed-text";
import { useHourCategoriesQuery } from "@/lib/queries/hourCategoriesQueries";
import { useHoursDaysQuery } from "@/lib/queries/hoursQueries";
import { addDays, formatDayTitle, formatWeekTitle, getWeekDays, toDateKey, WEEKDAYS } from "@/util/hours/dates";
import {
  countByCategory,
  countLogged,
  describeAverage,
  formatSlotDuration,
  getListedCategories,
  SLOTS_PER_HOUR,
} from "@/util/hours/slots";
import { cn } from "@/util/ui";
import SummaryCard from "./SummaryCard";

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
  const { days, isIncomplete } = useHoursDaysQuery(weekDays);
  const { data: allCategories = [] } = useHourCategoriesQuery();
  const categories = getListedCategories(allCategories, days.map((day) => day.slots));

  const total = days.reduce((sum, day) => sum + countLogged(day.slots), 0);
  // Today is unfinished, so it stays out of the average.
  const fullDays = days.filter((day) => day.dateKey < todayKey).map((day) => day.slots);
  const note = isIncomplete
    ? "Some days could not be loaded"
    : describeAverage(fullDays, isCurrentWeek);

  // The axis ends on an even hour, so that its middle is a whole hour too.
  const longestDay = Math.max(...days.map((day) => countLogged(day.slots)));
  const axisHours = Math.max(8, Math.ceil(longestDay / SLOTS_PER_HOUR / 2) * 2);
  const slotHeight = CHART_HEIGHT / (axisHours * SLOTS_PER_HOUR);

  const listed = days.filter((day) => !pickedDay || day.dateKey === pickedDay).map((day) => day.slots);
  const counts = countByCategory(listed);
  const listedTotal = listed.reduce((sum, slots) => sum + countLogged(slots), 0);

  function openWeek(offset: number) {
    setWeekKey(addDays(weekKey, offset * 7));
    setPickedDay(null);
  }

  return (
    <ScrollView className="flex-1" contentContainerClassName="gap-3.5">
      <SummaryCard
        title={formatWeekTitle(weekDays, todayKey)}
        total={formatSlotDuration(total)}
        note={note}
        period="week"
        isCurrent={isCurrentWeek}
        onStep={openWeek}
      />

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
            const segments = categories.filter(({ id }) => dayCounts[id]).reverse();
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
                  {segments.map(({ id, color }, position) => (
                    <View
                      key={id}
                      className={position === 0 ? "rounded-t" : undefined}
                      style={{ backgroundColor: color, height: Math.max(3, (dayCounts[id] ?? 0) * slotHeight - 2) }}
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
        {categories.map(({ id, label, color }) => (
          <View key={id} className="h-[46px] flex-row items-center gap-3 border-b border-hours-surface">
            <View className="size-3 rounded" style={{ backgroundColor: color }} />
            <ThemedText numberOfLines={1} className="flex-1 text-hours-text">
              {label}
            </ThemedText>
            <ThemedText type="small" className="w-11 text-right text-hours-muted">
              {Math.round(((counts[id] ?? 0) / (listedTotal || 1)) * 100)}%
            </ThemedText>
            <ThemedText className="w-[76px] text-right font-semibold text-hours-text">
              {formatSlotDuration(counts[id] ?? 0)}
            </ThemedText>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

export default WeekView;
