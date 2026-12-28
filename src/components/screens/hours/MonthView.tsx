import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { ThemedText } from "@/components/styled-components/themed-text";
import { useHourCategoriesQuery } from "@/lib/queries/hourCategoriesQueries";
import { useHoursDaysQuery } from "@/lib/queries/hoursQueries";
import { chunkArray } from "@/util/arrays/chunkArray";
import { needsWhiteText } from "@/util/hours/colors";
import {
  addMonths,
  formatDayTitle,
  formatMonthTitle,
  fromDateKey,
  getMonthDays,
  getWeekdayIndex,
  toDateKey,
  WEEKDAYS,
} from "@/util/hours/dates";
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

// The part of a cell taken by its border and day number.
const CELL_HEADER_HEIGHT = 25;

type Props = {
  now: Date;
};

/**
 * Sums up a month of logged hours: total, a calendar filled by category and the hours per category.
 *
 * @param props - The current time.
 * @returns The month view.
 */
const MonthView = ({ now }: Props) => {
  const todayKey = toDateKey(now);
  const [monthKey, setMonthKey] = useState(todayKey);
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const [pickedCategoryId, setPickedCategoryId] = useState<number | null>(null);

  const monthDays = getMonthDays(monthKey);
  const isCurrentMonth = monthDays.includes(todayKey);
  const { days, isIncomplete } = useHoursDaysQuery(monthDays);
  const { data: allCategories = [] } = useHourCategoriesQuery();
  const listedCategories = getListedCategories(allCategories, days.map((day) => day.slots));
  // Looked up in all of them, so that an archived one stays picked in a month without its hours.
  const pickedCategory = allCategories.find(({ id }) => id === pickedCategoryId);
  const categories =
    pickedCategory && !listedCategories.includes(pickedCategory)
      ? [...listedCategories, pickedCategory]
      : listedCategories;

  // Today is unfinished, so it stays out of the average.
  const fullDays = days.filter((day) => day.dateKey < todayKey).map((day) => day.slots);
  const total = days.reduce((sum, day) => sum + countLogged(day.slots), 0);
  const note = isIncomplete
    ? "Some days could not be loaded"
    : describeAverage(fullDays, isCurrentMonth);

  // Whole weeks from Monday on; null is a day of another month.
  const blanks: null[] = Array(getWeekdayIndex(monthDays[0])).fill(null);
  const weeks = chunkArray([...blanks, ...days], 7);
  const cellHeight = weeks.length > 5 ? 52 : 62;
  const fullHours = Math.max(8, Math.ceil(Math.max(...days.map((day) => countLogged(day.slots))) / SLOTS_PER_HOUR));
  const slotHeight = (cellHeight - CELL_HEADER_HEIGHT) / (fullHours * SLOTS_PER_HOUR);

  const listed = days.filter((day) => !pickedDay || day.dateKey === pickedDay).map((day) => day.slots);
  const counts = countByCategory(listed);

  let listTitle = "Whole month";
  if (pickedDay) {
    const logged = countLogged(listed[0]);
    listTitle = `${formatDayTitle(pickedDay, todayKey)}, ${logged ? formatSlotDuration(logged) : "nothing logged"}`;
  } else if (pickedCategory) {
    listTitle = `Only ${pickedCategory.label}`;
  }

  function openMonth(offset: number) {
    setMonthKey(addMonths(monthKey, offset));
    setPickedDay(null);
  }

  function clearFilters() {
    setPickedDay(null);
    setPickedCategoryId(null);
  }

  return (
    <ScrollView className="flex-1" contentContainerClassName="gap-3">
      <SummaryCard
        title={formatMonthTitle(monthKey)}
        total={formatSlotDuration(total)}
        note={note}
        period="month"
        isCurrent={isCurrentMonth}
        onStep={openMonth}
      />

      <View className="gap-1">
        <View className="flex-row gap-1" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {WEEKDAYS.map((weekday) => (
            <ThemedText key={weekday} className="flex-1 text-center text-[13px] leading-[18px] text-hours-muted">
              {weekday}
            </ThemedText>
          ))}
        </View>
        {weeks.map((week, weekIndex) => (
          <View key={weekIndex} className="flex-row gap-1">
            {Array.from({ length: 7 }, (_, column) => {
              const day = week[column];
              if (!day) return <View key={column} className="flex-1" />;

              const isToday = day.dateKey === todayKey;
              const isFuture = day.dateKey > todayKey;
              const isPicked = day.dateKey === pickedDay;
              const dayCounts = countByCategory([day.slots]);
              const shown = pickedCategory ? (dayCounts[pickedCategory.id] ?? 0) : countLogged(day.slots);
              // The first category sits at the bottom of the cell.
              const segments = categories
                .filter((category) => dayCounts[category.id] && (!pickedCategory || category === pickedCategory))
                .reverse();

              let summary = "nothing logged";
              if (isFuture) summary = "still to come";
              else if (shown) summary = `${formatSlotDuration(shown)}${pickedCategory ? ` of ${pickedCategory.label}` : ""}`;

              return (
                <Pressable
                  key={column}
                  onPress={() => setPickedDay(isPicked ? null : day.dateKey)}
                  disabled={isFuture}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isPicked, disabled: isFuture }}
                  accessibilityLabel={`${formatDayTitle(day.dateKey, todayKey)}, ${summary}`}
                  className={cn(
                    "flex-1 justify-between overflow-hidden rounded-[10px] border-2",
                    isFuture ? "border-hours-ink bg-hours-ink" : "border-hours-cell bg-hours-cell",
                    isPicked && "border-white",
                  )}
                  style={{ height: cellHeight }}
                >
                  <View className={cn("mt-px self-center rounded-full px-[5px]", isToday && "bg-hours-text")}>
                    <ThemedText
                      className={cn(
                        "text-[13px] font-semibold leading-[18px] text-hours-text",
                        isToday && "text-black",
                        isFuture && "text-hours-muted opacity-75",
                      )}
                    >
                      {fromDateKey(day.dateKey).getDate()}
                    </ThemedText>
                  </View>
                  <View className="gap-px">
                    {segments.map(({ id, label, color }) => (
                      <View
                        key={id}
                        testID={`segment-${day.dateKey}-${label}`}
                        style={{ backgroundColor: color, height: Math.max(2, (dayCounts[id] ?? 0) * slotHeight - 1) }}
                      />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <View>
        <View className="h-11 flex-row items-center justify-between">
          <ThemedText accessibilityLiveRegion="polite" className="text-[15px] font-semibold text-hours-text">
            {listTitle}
          </ThemedText>
          {pickedDay || pickedCategory ? (
            <Pressable onPress={clearFilters} accessibilityRole="button" className="h-11 justify-center pl-4">
              <ThemedText type="small" className="font-semibold text-hours-accent">
                Show all
              </ThemedText>
            </Pressable>
          ) : (
            <ThemedText className="text-[13px] text-hours-muted">Full height is {fullHours} hours</ThemedText>
          )}
        </View>
        <View className="flex-row flex-wrap gap-2">
          {categories.map(({ id, label, color }) => {
            const isActive = id === pickedCategoryId;
            const isWhite = isActive && needsWhiteText(color);
            const textClass = cn(
              "text-[15px] font-semibold",
              isWhite ? "text-white" : isActive ? "text-hours-ink" : "text-hours-text",
            );
            const duration = formatSlotDuration(counts[id] ?? 0);
            return (
              <Pressable
                key={id}
                onPress={() => setPickedCategoryId(isActive ? null : id)}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`${label}, ${duration}. Show only ${label}`}
                className="h-12 grow basis-[45%] flex-row items-center gap-2 rounded-2xl bg-hours-surface px-3"
                style={isActive && { backgroundColor: color }}
              >
                <View
                  className={cn("size-3 rounded", isWhite ? "bg-white" : "bg-hours-ink")}
                  style={!isActive && { backgroundColor: color }}
                />
                <ThemedText numberOfLines={1} className={cn(textClass, "flex-1")}>
                  {label}
                </ThemedText>
                <ThemedText className={textClass}>{duration}</ThemedText>
              </Pressable>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
};

export default MonthView;
