import dateFormat from "dateformat";
import { useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";

import Hatch from "@/components/neon/Hatch";
import NeonText from "@/components/neon/NeonText";
import { ClimbingData, Cycle } from "@/lib/types/climbing";
import { chunkArray } from "@/util/arrays/chunkArray";
import { SESSION_TYPES } from "@/util/climbing/constants";
import { formatDay, getCycleDays, getDayType, getMoveProblem, isMissed } from "@/util/climbing/cycles";
import { addDays, fromDateKey, getWeekdayIndex, WEEKDAYS } from "@/util/hours/dates";
import { cn } from "@/util/ui";

const LABEL_WIDTH = 34;
const MAX_ROW_HEIGHT = 44;
const MAX_GRID_HEIGHT = 272;
// Short enough to feel direct, long enough to tell it from scrolling the page.
const HOLD_MS = 220;

/** The day being dragged, and the day under the finger. */
export type DayDrag = { from: string; to: string | null };

type Props = {
  data: ClimbingData;
  cycle: Cycle;
  today: string;
  drag: DayDrag | null;
  onDrag: (drag: DayDrag | null) => void;
  onDrop: (from: string, to: string) => void;
  onOpen: (date: string) => void;
};

/**
 * A cycle as a grid: one row per round, one column per day. Tap a day to open it, hold and drag it to move it.
 *
 * @param props - The cycle, the running drag and what the gestures do.
 * @returns The grid with its day numbers and round dates.
 */
const CycleGrid = ({ data, cycle, today, drag, onDrag, onDrop, onOpen }: Props) => {
  const roundLength = cycle.roundDays.length;
  const rowHeight = Math.min(MAX_ROW_HEIGHT, Math.floor(MAX_GRID_HEIGHT / cycle.rounds));
  const rounds = chunkArray(getCycleDays(cycle), roundLength);
  const [width, setWidth] = useState(0);
  const [finger, setFinger] = useState({ x: 0, y: 0 });
  // Touch events can arrive faster than renders, so the callbacks read the drag from here.
  const dragRef = useRef<DayDrag | null>(null);
  // The day that was held, until the finger leaves it.
  const heldRef = useRef<string | null>(null);

  function updateDrag(next: DayDrag | null) {
    dragRef.current = next;
    onDrag(next);
  }

  /**
   * Finds the day under the finger.
   *
   * @param point - Touch position relative to the grid.
   * @returns The day, or null outside of the days.
   */
  function dayAt({ x, y }: { x: number; y: number }): string | null {
    const column = Math.floor((x - LABEL_WIDTH) / ((width - LABEL_WIDTH) / roundLength));
    if (column < 0 || column >= roundLength) return null;
    return rounds[Math.floor(y / rowHeight)]?.[column] ?? null;
  }

  const pan = usePanGesture({
    testID: "move-gesture",
    // Callbacks set React state, so they run on the JS thread.
    disableReanimated: true,
    maxPointers: 1,
    activateAfterLongPress: HOLD_MS,
    onActivate: (event) => {
      const from = dayAt(event);
      heldRef.current = from;
      if (!from || !getDayType(data, cycle, from)) return;
      setFinger(event);
      updateDrag({ from, to: from });
    },
    onUpdate: (event) => {
      if (dayAt(event) !== heldRef.current) heldRef.current = null;
      const current = dragRef.current;
      if (!current) return;
      setFinger({ x: event.x, y: event.y });
      const to = dayAt(event);
      if (to !== current.to) updateDrag({ ...current, to });
    },
    onFinalize: (event) => {
      const current = dragRef.current;
      const held = heldRef.current;
      heldRef.current = null;
      updateDrag(null);
      // Holding takes the touch away from the button, so a slow tap has to open the day from here.
      if (held && !event.canceled) onOpen(held);
      else if (current?.to && current.to !== current.from && !event.canceled) onDrop(current.from, current.to);
    },
  });

  const draggedType = drag && getDayType(data, cycle, drag.from);
  const isBlocked = !!drag?.to && getMoveProblem(data, drag.from, drag.to, today) !== null;

  return (
    <View>
      <View className="h-[22px] flex-row" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={{ width: LABEL_WIDTH }} />
        {rounds[0].map((date, i) => (
          <NeonText key={date} font="medium" className="flex-1 text-center text-[15px] leading-[20px] text-neon-muted">
            {roundLength === 7 ? WEEKDAYS[getWeekdayIndex(date)] : i + 1}
          </NeonText>
        ))}
      </View>
      <GestureDetector gesture={pan}>
        <View testID="cycle-grid" collapsable={false} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          {rounds.map((days) => (
            <View key={days[0]} className="flex-row items-center" style={{ height: rowHeight }}>
              <NeonText
                font="mono"
                className={cn(
                  "text-[11px]",
                  today >= days[0] && today < addDays(days[0], roundLength) ? "text-neon-text" : "text-neon-muted",
                )}
                style={{ width: LABEL_WIDTH }}
              >
                {dateFormat(fromDateKey(days[0]), "dd.mm")}
              </NeonText>
              {days.map((date) => {
                const session = data.sessions[date]?.finished ? data.sessions[date] : undefined;
                const type = session?.type ?? cycle.planned[date];
                const { name = "", short = "", color = "" } = type ? SESSION_TYPES[type] : {};
                const missed = isMissed(data, cycle, date, today);
                const isTarget = drag?.to === date;
                const state = session
                  ? `${name} done, fitness ${session.fitness}`
                  : type
                    ? `${name} ${missed ? "missed" : "planned"}`
                    : "rest day";
                return (
                  <Pressable
                    key={date}
                    onPress={() => onOpen(date)}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatDay(date)}${date === today ? ", today" : ""}, ${state}`}
                    className="h-full flex-1 p-0.5"
                  >
                    <View
                      className="flex-1 items-end justify-end overflow-hidden rounded-sharp border border-neon-empty bg-neon-page pb-0.5 pr-1"
                      // No border once done, so that the weekend corner cuts right through.
                      style={type && (session ? { backgroundColor: color, borderWidth: 0 } : { borderColor: color })}
                    >
                      {missed && <Hatch color={color} opacity={0.4} />}
                      {getWeekdayIndex(date) > 4 && (
                        <View
                          className={cn(
                            "absolute right-0 top-0 border-l-[10px] border-t-[10px] border-l-transparent",
                            session ? "border-t-neon-page" : "border-t-neon-muted",
                          )}
                        />
                      )}
                      <NeonText
                        font="mono"
                        className={cn("absolute left-[3px] top-px text-[12px] leading-[14px]", session && "text-neon-page")}
                        style={!session && !missed && { color }}
                      >
                        {short}
                      </NeonText>
                      <NeonText font="mono" className={cn("text-[18px] leading-[21px]", session && "text-neon-page")}>
                        {session ? session.fitness : missed ? "–" : ""}
                      </NeonText>
                    </View>
                    {(date === today || isTarget) && (
                      <View
                        testID={date === today ? "today-ring" : undefined}
                        pointerEvents="none"
                        className={cn(
                          "absolute inset-0 rounded-sharp border-2 border-neon-accent",
                          isTarget && "border-[3px]",
                          isTarget && isBlocked && "border-neon-muted",
                        )}
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>
          ))}
          {drag && draggedType && (
            <View
              pointerEvents="none"
              className="absolute h-10 w-32 items-center justify-center rounded-sharp border border-neon-accent bg-neon-control"
              style={{ left: Math.max(0, Math.min(width - 128, finger.x - 64)), top: finger.y - 56 }}
            >
              <NeonText font="bold" className="text-[17px]">
                {drag.to ? formatDay(drag.to) : SESSION_TYPES[draggedType].name}
              </NeonText>
            </View>
          )}
        </View>
      </GestureDetector>
    </View>
  );
};

export default CycleGrid;
