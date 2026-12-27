import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useRef, useState } from "react";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/rnr/icon";
import { ThemedText } from "@/components/styled-components/themed-text";
import { useSaveHoursDayMutation } from "@/lib/mutations/hoursMutations";
import { useHoursDayQuery } from "@/lib/queries/hoursQueries";
import { DaySlots, HourCategory } from "@/lib/types/hours";
import { addDays, formatDayTitle, toDateKey } from "@/util/hours/dates";
import {
  countLogged,
  describeDrag,
  emptyDay,
  fillSlots,
  formatSlotDuration,
  SLOT_MINUTES,
  SLOTS_PER_DAY,
} from "@/util/hours/slots";
import { cn } from "@/util/ui";
import BrushBar from "./BrushBar";
import DayGrid, { VISIBLE_HOURS } from "./DayGrid";

const DEFAULT_START_HOUR = 7;
const LAST_START_HOUR = 24 - VISIBLE_HOURS;

type Drag = { base: DaySlots; from: number; to: number };

type Props = {
  now: Date;
};

/**
 * Finds the latest first hour the grid may scroll to. Today stops one hour past the current one.
 *
 * @param isToday - Whether the day shown is today.
 * @param hour - The current hour.
 * @returns The hour of the first row.
 */
function getMaxStartHour(isToday: boolean, hour: number): number {
  if (!isToday) return LAST_START_HOUR;
  return Math.max(DEFAULT_START_HOUR, Math.min(LAST_START_HOUR, hour + 2 - VISIBLE_HOURS));
}

/**
 * Finds the first hour to show when a day opens, so that today always includes the current hour.
 *
 * @param isToday - Whether the day shown is today.
 * @param hour - The current hour.
 * @returns The hour of the first row.
 */
function getInitialStartHour(isToday: boolean, hour: number): number {
  return isToday ? Math.min(hour, getMaxStartHour(true, hour)) : DEFAULT_START_HOUR;
}

/**
 * Logs the hours of one day by painting them on a grid.
 *
 * @param props - The current time.
 * @returns The day view.
 */
const DayView = ({ now }: Props) => {
  const todayKey = toDateKey(now);
  const [dateKey, setDateKey] = useState(todayKey);
  const [startHour, setStartHour] = useState(() => getInitialStartHour(true, now.getHours()));
  const [brush, setBrush] = useState<HourCategory | null>("Coding");
  const [undoStack, setUndoStack] = useState<{ dateKey: string; slots: DaySlots }[]>([]);
  const [drag, setDrag] = useState<Drag | null>(null);
  // Touch events can arrive faster than renders, so the callbacks read the drag from here.
  const dragRef = useRef<Drag | null>(null);

  const dayQuery = useHoursDayQuery(dateKey);
  const saveMutation = useSaveHoursDayMutation();

  const isToday = dateKey === todayKey;
  const nowSlot = Math.floor((now.getHours() * 60 + now.getMinutes()) / SLOT_MINUTES);
  const lockedFrom = isToday ? nowSlot : dateKey < todayKey ? SLOTS_PER_DAY : 0;
  const maxStartHour = getMaxStartHour(isToday, now.getHours());

  const saved = dayQuery.data ?? emptyDay();
  const slots = drag ? fillSlots(drag.base, drag.from, drag.to, brush) : saved;

  function updateDrag(next: Drag | null) {
    dragRef.current = next;
    setDrag(next);
  }

  function openDay(nextKey: string) {
    setDateKey(nextKey);
    setStartHour(getInitialStartHour(nextKey === todayKey, now.getHours()));
  }

  function paint({ base, from, to }: Drag) {
    const next = fillSlots(base, from, to, brush);
    if (next.every((slot, i) => slot === base[i])) return;
    setUndoStack((stack) => [...stack, { dateKey, slots: base }]);
    saveMutation.mutate({ dateKey, slots: next });
  }

  function handleDragStart(slot: number) {
    // Without the saved day, painting would overwrite it.
    if (!dayQuery.data || slot >= lockedFrom) return;
    updateDrag({ base: dayQuery.data, from: slot, to: slot });
  }

  function handleDragMove(slot: number) {
    const current = dragRef.current;
    const to = Math.min(slot, lockedFrom - 1);
    if (current && current.to !== to) updateDrag({ ...current, to });
  }

  function handleDragEnd() {
    if (dragRef.current) paint(dragRef.current);
    updateDrag(null);
  }

  function handlePaintSlot(slot: number) {
    if (dayQuery.data && slot < lockedFrom) paint({ base: dayQuery.data, from: slot, to: slot });
  }

  function handleUndo() {
    const last = undoStack[undoStack.length - 1];
    setUndoStack(undoStack.slice(0, -1));
    // The stroke may be on another day; go there so the change is visible.
    if (last.dateKey !== dateKey) openDay(last.dateKey);
    saveMutation.mutate(last);
  }

  let headline = formatSlotDuration(countLogged(slots));
  let hint = brush ? "Drag across the hours you worked" : "Drag across hours to clear them";
  if (dayQuery.isError) hint = "Could not read this day";
  if (drag) {
    const { range, change } = describeDrag(drag.base, drag.from, drag.to, brush);
    headline = range;
    hint = change;
  }

  return (
    <View className="flex-1 gap-2.5">
      <View className="-mx-3 flex-row items-center justify-between">
        <Pressable
          onPress={() => openDay(addDays(dateKey, -1))}
          accessibilityRole="button"
          accessibilityLabel="Previous day"
          className="size-11 items-center justify-center"
        >
          <Icon as={ChevronLeft} size={20} strokeWidth={2.4} className="text-hours-text" />
        </Pressable>
        <ThemedText accessibilityLiveRegion="polite" className="font-semibold text-hours-text">
          {formatDayTitle(dateKey, todayKey)}
        </ThemedText>
        <Pressable
          onPress={() => openDay(addDays(dateKey, 1))}
          disabled={dateKey >= todayKey}
          accessibilityRole="button"
          accessibilityLabel="Next day"
          className={cn("size-11 items-center justify-center", dateKey >= todayKey && "opacity-35")}
        >
          <Icon as={ChevronRight} size={20} strokeWidth={2.4} className="text-hours-text" />
        </Pressable>
      </View>

      <View className="h-[68px] flex-row items-center justify-between gap-2 rounded-[22px] bg-hours-accent pl-[18px] pr-3">
        <View accessibilityLiveRegion="polite" className="flex-1 gap-[3px]">
          <ThemedText
            numberOfLines={1}
            className="text-[28px] font-bold leading-[30px] tracking-tighter text-hours-ink"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {headline}
          </ThemedText>
          <ThemedText type="small" numberOfLines={1} className="text-hours-ink">
            {hint}
          </ThemedText>
        </View>
        {undoStack.length > 0 && !drag && (
          <Pressable
            onPress={handleUndo}
            accessibilityRole="button"
            className="h-11 justify-center rounded-full bg-black/10 px-4"
          >
            <ThemedText type="small" className="font-semibold text-hours-ink">
              Undo
            </ThemedText>
          </Pressable>
        )}
      </View>

      <DayGrid
        slots={slots}
        startHour={startHour}
        maxStartHour={maxStartHour}
        onScroll={setStartHour}
        lockedFrom={lockedFrom}
        nowSlot={isToday ? nowSlot : undefined}
        onDragStart={handleDragStart}
        onDragMove={handleDragMove}
        onDragEnd={handleDragEnd}
        onPaintSlot={handlePaintSlot}
      />

      <BrushBar brush={brush} setBrush={setBrush} />
    </View>
  );
};

export default DayView;
