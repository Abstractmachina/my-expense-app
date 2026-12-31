import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import NeonText from "@/components/neon/NeonText";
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
const CELL_HEADER_HEIGHT = 24;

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
  const cellHeight = weeks.length > 5 ? 50 : 58;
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
    <ScrollView
      className="flex-1"
      showsVerticalScrollIndicator={false}
      contentContainerClassName="gap-2.5 px-5 pb-5"
    >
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
            <NeonText key={weekday} font="medium" className="flex-1 text-center text-[15px] leading-[18px] text-neon-muted">
              {weekday}
            </NeonText>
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
                    "flex-1 justify-between overflow-hidden rounded-sharp border border-neon-empty",
                    !isFuture && "bg-neon-panel",
                    isPicked && "border-neon-accent",
                  )}
                  style={{ height: cellHeight }}
                >
                  <View className={cn("mt-0.5 self-center rounded-[1px] px-1", isToday && "bg-neon-accent")}>
                    <NeonText
                      font="mono"
                      className={cn(
                        "text-[14px] leading-[18px]",
                        isToday && "text-neon-page",
                        isFuture && "text-neon-faint",
                      )}
                    >
                      {fromDateKey(day.dateKey).getDate()}
                    </NeonText>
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

      <View className="gap-1">
        <View className="h-11 flex-row items-center justify-between">
          <NeonText accessibilityLiveRegion="polite" className="text-[18px]">
            {listTitle}
          </NeonText>
          {pickedDay || pickedCategory ? (
            <Pressable onPress={clearFilters} accessibilityRole="button" className="h-11 justify-center pl-4">
              <NeonText className="text-[16px] underline">Show all</NeonText>
            </Pressable>
          ) : (
            <NeonText font="medium" className="text-[15px] text-neon-muted">Full height is {fullHours} hours</NeonText>
          )}
        </View>
        <View className="flex-row flex-wrap gap-1.5">
          {categories.map(({ id, label, color }) => {
            const isActive = id === pickedCategoryId;
            const isWhite = isActive && needsWhiteText(color);
            const textClass = isWhite ? "text-white" : isActive && "text-neon-page";
            const duration = formatSlotDuration(counts[id] ?? 0);
            return (
              <Pressable
                key={id}
                onPress={() => setPickedCategoryId(isActive ? null : id)}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`${label}, ${duration}. Show only ${label}`}
                className="h-[46px] grow basis-[45%] flex-row items-center gap-2 rounded-sharp border border-neon-accent/[0.22] bg-neon-control px-2.5"
                style={isActive && { backgroundColor: color }}
              >
                <View
                  className={cn("size-3 rounded-[1px]", isWhite ? "bg-white" : "bg-neon-page")}
                  style={!isActive && { backgroundColor: color }}
                />
                <NeonText numberOfLines={1} adjustsFontSizeToFit className={cn("flex-1 text-[17px]", textClass)}>
                  {label}
                </NeonText>
                <NeonText font="mono" className={cn("text-[16px]", textClass)}>
                  {duration}
                </NeonText>
              </Pressable>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
};

export default MonthView;
