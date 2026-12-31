import { ChevronDown, ChevronUp } from "lucide-react-native";
import { useRef, useState } from "react";
import { View } from "react-native";

import NeonButton from "@/components/neon/NeonButton";
import NeonText from "@/components/neon/NeonText";
import Pager from "@/components/neon/Pager";
import Panel from "@/components/neon/Panel";
import { useHasUnsentHours, useSaveHoursDayMutation } from "@/lib/mutations/hoursMutations";
import { useHourCategoriesQuery } from "@/lib/queries/hourCategoriesQueries";
import { useHoursDayQuery } from "@/lib/queries/hoursQueries";
import { DaySlots } from "@/lib/types/hours";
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
import BrushBar from "./BrushBar";
import DayGrid, { VISIBLE_HOURS } from "./DayGrid";

const DEFAULT_START_HOUR = 7;
const LAST_START_HOUR = 24 - VISIBLE_HOURS;
// How far the Earlier and Later buttons scroll.
const HOUR_STEP = 4;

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
  // Undefined until something is picked; null is the eraser.
  const [pickedBrush, setPickedBrush] = useState<number | null>();
  const [undoStack, setUndoStack] = useState<{ dateKey: string; slots: DaySlots }[]>([]);
  const [drag, setDrag] = useState<Drag | null>(null);
  // Touch events can arrive faster than renders, so the callbacks read the drag from here.
  const dragRef = useRef<Drag | null>(null);

  const dayQuery = useHoursDayQuery(dateKey);
  const saveMutation = useSaveHoursDayMutation();
  const hasUnsent = useHasUnsentHours();
  const categoriesQuery = useHourCategoriesQuery();
  const categories = categoriesQuery.data ?? [];
  const brushes = categories.filter((category) => !category.archived);
  // The picked category may have been archived since. Undefined if there is nothing to paint with.
  const brush = pickedBrush === null || brushes.some(({ id }) => id === pickedBrush) ? pickedBrush : brushes[0]?.id;

  const isToday = dateKey === todayKey;
  const nowSlot = Math.floor((now.getHours() * 60 + now.getMinutes()) / SLOT_MINUTES);
  const lockedFrom = isToday ? nowSlot : dateKey < todayKey ? SLOTS_PER_DAY : 0;
  const maxStartHour = getMaxStartHour(isToday, now.getHours());

  const saved = dayQuery.data ?? emptyDay();
  const slots = drag ? fillSlots(drag.base, drag.from, drag.to, brush ?? null) : saved;

  function updateDrag(next: Drag | null) {
    dragRef.current = next;
    setDrag(next);
  }

  function openDay(nextKey: string) {
    setDateKey(nextKey);
    setStartHour(getInitialStartHour(nextKey === todayKey, now.getHours()));
  }

  function paint({ base, from, to }: Drag) {
    if (brush === undefined) return;
    const next = fillSlots(base, from, to, brush);
    if (next.every((slot, i) => slot === base[i])) return;
    setUndoStack((stack) => [...stack, { dateKey, slots: base }]);
    saveMutation.mutate({ dateKey, slots: next });
  }

  function handleDragStart(slot: number) {
    // Without the saved day, painting would overwrite it.
    if (!dayQuery.data || brush === undefined || slot >= lockedFrom) return;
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
  let hint = brush === null ? "Drag across hours to clear them" : "Drag across the hours you worked";
  if (dayQuery.isOffline) hint = "Offline, this month is not loaded yet";
  else if (dayQuery.isError) hint = "Could not read this day";
  else if (categoriesQuery.isError && !categoriesQuery.data) hint = "Could not load your categories";
  else if (categoriesQuery.data && brush === undefined) hint = "Add a category in the admin panel first";
  else if (hasUnsent) hint = "Saved on this phone, not sent yet";
  if (drag) {
    const { range, change } = describeDrag(drag.base, drag.from, drag.to, brush ?? null, categories);
    headline = range;
    hint = change;
  }

  return (
    <View className="flex-1 gap-2.5 px-5 pb-3.5">
      <Pager
        title={formatDayTitle(dateKey, todayKey)}
        unit="day"
        onPrevious={() => openDay(addDays(dateKey, -1))}
        onNext={dateKey < todayKey ? () => openDay(addDays(dateKey, 1)) : undefined}
      />

      <Panel hasBrackets className="h-[68px] flex-row items-center gap-2 py-0 pr-[11px] pt-0">
        <View accessibilityLiveRegion="polite" className="flex-1">
          <NeonText
            font="title"
            numberOfLines={1}
            adjustsFontSizeToFit
            className="text-[24px] leading-[30px] tracking-[1.4px]"
          >
            {headline}
          </NeonText>
          <NeonText numberOfLines={1} className="text-[16px] leading-[20px] text-neon-muted">
            {hint}
          </NeonText>
        </View>
        {undoStack.length > 0 && !drag && <NeonButton label="Undo" onPress={handleUndo} />}
      </Panel>

      <DayGrid
        slots={slots}
        categories={categories}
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

      <View className="flex-row gap-1.5 pl-[34px]">
        <NeonButton
          label="Earlier"
          icon={ChevronUp}
          onPress={() => setStartHour(Math.max(0, startHour - HOUR_STEP))}
          disabled={startHour === 0}
          className="flex-1"
        />
        <NeonButton
          label="Later"
          icon={ChevronDown}
          onPress={() => setStartHour(Math.min(maxStartHour, startHour + HOUR_STEP))}
          disabled={startHour >= maxStartHour}
          className="flex-1"
        />
      </View>

      <BrushBar categories={brushes} brush={brush} setBrush={setPickedBrush} />
    </View>
  );
};

export default DayView;
