import { useRef } from "react";
import { View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";

import NeonText from "@/components/neon/NeonText";
import { DaySlots } from "@/lib/types/hours";
import { HourCategory } from "@/payload-types";
import { needsWhiteText } from "@/util/hours/colors";
import { formatSlotTime, getBlockLabels, SLOTS_PER_HOUR } from "@/util/hours/slots";
import { cn } from "@/util/ui";

export const VISIBLE_HOURS = 10;

type Props = {
  slots: DaySlots;
  /** All categories, archived ones included. */
  categories: HourCategory[];
  /** First visible hour. */
  startHour: number;
  /** Latest first hour the grid may scroll to. */
  maxStartHour: number;
  onScroll: (startHour: number) => void;
  /** Slots from here on are still to come and cannot be painted. */
  lockedFrom: number;
  /** The running slot, marked with an edge. Undefined on past days. */
  nowSlot?: number;
  onDragStart: (slot: number) => void;
  onDragMove: (slot: number) => void;
  onDragEnd: () => void;
  /** Paints one slot, for screen readers, which cannot drag. */
  onPaintSlot: (slot: number) => void;
};

/**
 * Part of a day as rows of four quarter hours. Dragging the cells paints, dragging the hour numbers scrolls.
 *
 * @param props - The day to show and the drag callbacks.
 * @returns The grid with its hour labels.
 */
const DayGrid = ({
  slots,
  categories,
  startHour,
  maxStartHour,
  onScroll,
  lockedFrom,
  nowSlot,
  onDragStart,
  onDragMove,
  onDragEnd,
  onPaintSlot,
}: Props) => {
  const size = useRef({ width: 1, height: 1 });
  const scrollOrigin = useRef(startHour);
  const hours = Array.from({ length: VISIBLE_HOURS }, (_, i) => startHour + i);
  const labels = getBlockLabels(slots, startHour, VISIBLE_HOURS, categories);
  const nowHour = nowSlot === undefined ? undefined : Math.floor(nowSlot / SLOTS_PER_HOUR);

  /**
   * Finds the slot under the finger. A finger outside the grid counts as the nearest cell.
   *
   * @param point - Touch position relative to the grid.
   * @returns The slot index.
   */
  function slotAt({ x, y }: { x: number; y: number }): number {
    const clampCell = (ratio: number, count: number) => Math.max(0, Math.min(count - 1, Math.floor(ratio * count)));
    const row = clampCell(y / size.current.height, VISIBLE_HOURS);
    return (startHour + row) * SLOTS_PER_HOUR + clampCell(x / size.current.width, SLOTS_PER_HOUR);
  }

  /**
   * Scrolls to an hour, kept within the day.
   *
   * @param hour - The wanted first hour.
   * @returns Nothing.
   */
  function scrollTo(hour: number): void {
    const next = Math.max(0, Math.min(maxStartHour, hour));
    if (next !== startHour) onScroll(next);
  }

  const scrollPan = usePanGesture({
    testID: "scroll-gesture",
    disableReanimated: true,
    maxPointers: 1,
    onBegin: () => {
      scrollOrigin.current = startHour;
    },
    // Whole hours only, so the rows stay lined up. Dragging down brings earlier hours into view.
    onUpdate: (event) =>
      scrollTo(scrollOrigin.current - Math.round(event.translationY / (size.current.height / VISIBLE_HOURS))),
  });

  const paintPan = usePanGesture({
    testID: "paint-gesture",
    // Callbacks set React state, so they run on the JS thread.
    disableReanimated: true,
    // A tap paints one cell.
    minDistance: 0,
    maxPointers: 1,
    onBegin: (event) => onDragStart(slotAt(event)),
    onUpdate: (event) => onDragMove(slotAt(event)),
    onFinalize: () => onDragEnd(),
  });

  return (
    <View className="max-h-[420px] flex-1 flex-row gap-1.5">
      <GestureDetector gesture={scrollPan}>
        {/* Reaches to the screen edge, because the numbers alone are narrow for a thumb. */}
        <View
          testID="hour-column"
          collapsable={false}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Visible hours"
          accessibilityValue={{
            text: `${formatSlotTime(startHour * SLOTS_PER_HOUR)} to ${formatSlotTime((startHour + VISIBLE_HOURS) * SLOTS_PER_HOUR)}`,
          }}
          accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={(event) => scrollTo(startHour + (event.nativeEvent.actionName === "increment" ? 1 : -1))}
          className="-ml-5 w-12 pl-5"
        >
          {hours.map((hour) => (
            <View key={hour} className="flex-1 justify-center">
              <NeonText font="mono" className={cn("text-[14px]", hour === nowHour ? "text-neon-accent" : "text-neon-muted")}>
                {String(hour).padStart(2, "0")}
              </NeonText>
            </View>
          ))}
        </View>
      </GestureDetector>

      <GestureDetector gesture={paintPan}>
        <View
          testID="day-grid"
          collapsable={false}
          className="flex-1"
          onLayout={(event) => {
            size.current = event.nativeEvent.layout;
          }}
        >
          {hours.map((hour) => {
            const rowStart = hour * SLOTS_PER_HOUR;
            return (
              <View key={hour} className="flex-1 flex-row">
                {Array.from({ length: SLOTS_PER_HOUR }, (_, i) => {
                  const slot = rowStart + i;
                  const id = slots[slot];
                  const category = categories.find((option) => option.id === id);
                  const joinsLeft = id !== null && i > 0 && slots[slot - 1] === id;
                  const joinsRight = id !== null && i < SLOTS_PER_HOUR - 1 && slots[slot + 1] === id;
                  const isLocked = slot >= lockedFrom;
                  return (
                    <View
                      key={slot}
                      accessible
                      accessibilityRole="button"
                      accessibilityLabel={`${formatSlotTime(slot)}, ${id === null ? "empty" : (category?.label ?? "unknown category")}`}
                      accessibilityState={{ disabled: isLocked }}
                      accessibilityActions={isLocked ? [] : [{ name: "activate" }]}
                      onAccessibilityAction={() => onPaintSlot(slot)}
                      className={cn("flex-1 py-px", !joinsLeft && "pl-px", !joinsRight && "pr-px")}
                    >
                      <View
                        className={cn(
                          "flex-1",
                          id !== null ? "bg-neon-muted" : isLocked ? "bg-neon-locked" : "bg-neon-cell",
                          !joinsLeft && "rounded-l-sharp",
                          !joinsRight && "rounded-r-sharp",
                        )}
                        style={category && { backgroundColor: category.color }}
                      />
                    </View>
                  );
                })}

                {labels
                  .filter(({ slot }) => Math.floor(slot / SLOTS_PER_HOUR) === hour)
                  .map(({ slot, span, text, color }) => (
                    <View
                      key={slot}
                      pointerEvents="none"
                      importantForAccessibility="no-hide-descendants"
                      accessibilityElementsHidden
                      className="absolute inset-y-0 justify-center pl-2"
                      style={{
                        left: `${((slot - rowStart) / SLOTS_PER_HOUR) * 100}%`,
                        width: `${(span / SLOTS_PER_HOUR) * 100}%`,
                      }}
                    >
                      <NeonText
                        font="bold"
                        numberOfLines={1}
                        className={cn("text-[16px]", needsWhiteText(color) ? "text-white" : "text-neon-page")}
                      >
                        {text}
                      </NeonText>
                    </View>
                  ))}

                {nowSlot !== undefined && hour === nowHour && (
                  <View
                    testID="now-marker"
                    pointerEvents="none"
                    className="absolute inset-y-px -ml-0.5 w-[3px] bg-neon-accent"
                    style={{ left: `${((nowSlot - rowStart) / SLOTS_PER_HOUR) * 100}%` }}
                  />
                )}
              </View>
            );
          })}
        </View>
      </GestureDetector>
    </View>
  );
};

export default DayGrid;
