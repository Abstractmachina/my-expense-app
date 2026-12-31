import { useState } from "react";
import { Animated, Pressable, ScrollView, useWindowDimensions, View } from "react-native";

import Hatch from "@/components/neon/Hatch";
import NeonButton from "@/components/neon/NeonButton";
import NeonScreen from "@/components/neon/NeonScreen";
import NeonText from "@/components/neon/NeonText";
import Pager from "@/components/neon/Pager";
import { useClimbing } from "@/hooks/use-climbing";
import { Cycle } from "@/lib/types/climbing";
import { SESSION_TYPES } from "@/util/climbing/constants";
import { formatDay, getCurrentCycle, listCycles } from "@/util/climbing/cycles";
import {
  countInRound,
  getTableCell,
  getTableColumns,
  getTableGroups,
  SKILL_ROW,
  TableCell,
  TableColumn,
} from "@/util/climbing/table";
import { daysBetween } from "@/util/hours/dates";
import { cn } from "@/util/ui";
import { getCycleTitle } from "../overview";
import UnsentNotice from "../UnsentNotice";
import TargetSheet from "./TargetSheet";

const COLUMN_WIDTH = 18;
const ROW_HEIGHT = 44;
const GROUP_HEIGHT = 21;
const LABEL_WIDTH = 140;
const COLLAPSED_LABEL_WIDTH = 118;
const SCREEN_WIDTH_MAX = 430;
const SCREEN_PADDING = 20;
/** How many of the past sessions show when the table opens. */
const PAST_COLUMNS = 9;

type CellMarkProps = { cell: TableCell; color: string };

/**
 * How much of an exercise was done in one session.
 *
 * @param props - The state and the color of the session.
 * @returns The filling of the cell.
 */
const CellMark = ({ cell, color }: CellMarkProps) => {
  if (cell.state === "empty") return null;
  if (cell.state === "skipped") return <Hatch color={color} />;
  if (cell.state === "planned") return <View className="flex-1 border opacity-50" style={{ borderColor: color }} />;
  return (
    <View className="flex-1 justify-end" style={cell.state === "part" && { borderWidth: 1, borderColor: color }}>
      <View style={{ height: `${cell.share * 100}%`, backgroundColor: color }} />
    </View>
  );
};

/**
 * Explains the marks of the table.
 *
 * @returns The key.
 */
const Legend = () => (
  <View className="flex-row justify-between px-5 pb-2.5">
    {(["Done", "Part done", "Skipped", "Planned"] as const).map((name) => (
      <View key={name} className="flex-row items-center gap-1.5">
        <View className={cn("size-3.5 justify-end overflow-hidden", name === "Part done" && "border border-neon-text", name === "Planned" && "border border-neon-edge")}>
          {name === "Done" && <View className="flex-1 bg-neon-text" />}
          {name === "Part done" && <View className="h-1/2 bg-neon-text" />}
          {name === "Skipped" && <Hatch color="#e0e0ec" />}
        </View>
        <NeonText font="medium" className="text-[14px] text-neon-muted">
          {name}
        </NeonText>
      </View>
    ))}
  </View>
);

type Props = {
  cycleNumber?: number;
  onCycle: (cycleNumber: number) => void;
  onOpenDay: (date: string) => void;
  onBack: () => void;
};

/**
 * All exercises of a cycle against its sessions. Collapsed, the whole cycle fits on the screen.
 *
 * @param props - The cycle to show and where the buttons lead.
 * @returns The screen.
 */
const ExercisesScreen = ({ cycleNumber, onCycle, onOpenDay, onBack }: Props) => {
  const { data, today, save } = useClimbing();
  const { width: windowWidth } = useWindowDimensions();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [targetOf, setTargetOf] = useState<string | null>(null);
  // Where the table starts when it is expanded at a round; null opens it at today.
  const [startRound, setStartRound] = useState<number | null>(null);
  const [scrollX] = useState(() => new Animated.Value(0));

  const cycles = listCycles(data);
  const cycle = cycles.find(({ number }) => number === cycleNumber) ?? getCurrentCycle(cycles, today);
  if (!cycle) {
    return (
      <NeonScreen title="Exercises" onBack={onBack}>
        <NeonText font="medium" className="text-[17px] text-neon-muted">
          Your exercises show up here once a cycle is planned.
        </NeonText>
      </NeonScreen>
    );
  }

  const index = cycles.indexOf(cycle);
  const columns = getTableColumns(data, cycle, !isCollapsed);
  const groups = getTableGroups(data, cycle);
  const labelWidth = isCollapsed ? COLLAPSED_LABEL_WIDTH : LABEL_WIDTH;
  const available = Math.min(windowWidth, SCREEN_WIDTH_MAX) - 2 * SCREEN_PADDING - labelWidth;
  const columnWidth = isCollapsed ? Math.min(COLUMN_WIDTH, available / Math.max(1, columns.length)) : COLUMN_WIDTH;

  const isPast = (column: TableColumn) =>
    column.kind === "day"
      ? column.date <= today
      : (column.round + 1) * cycle.roundDays.length <= daysBetween(cycle.start, today);
  const startX =
    startRound === null
      ? Math.max(0, columns.filter(isPast).length - PAST_COLUMNS) * COLUMN_WIDTH
      : Math.max(0, columns.findIndex(({ round }) => round === startRound)) * COLUMN_WIDTH;

  function switchTo(next: Cycle) {
    setStartRound(null);
    onCycle(next.number);
  }

  function expandAt(round: number | null) {
    setStartRound(round);
    setIsCollapsed(false);
  }

  const setTarget = (name: string, target: number) =>
    save((latest) => {
      const current = latest.cycles[cycle.number];
      return { cycles: { [cycle.number]: { ...current, targets: { ...current.targets, [name]: target } } } };
    });

  /** Draws one column from the header down, so that a whole session is one button. */
  const renderColumn = (column: TableColumn, i: number) => {
    const edge = column.kind === "day" && column.isFirst ? "border-l border-l-neon-edge" : "border-l border-l-neon-line";
    const color = column.kind === "day" ? SESSION_TYPES[column.type].color : "";
    const renderCell = (name: string) => {
      if (column.kind === "day") return <CellMark cell={getTableCell(data, cycle, column.date, name, today)} color={color} />;
      const { count, isShort } = countInRound(data, cycle, column.round, name, today);
      return (
        <View className="flex-1 justify-center">
          <View className={cn("h-[23px] items-center justify-center", isShort && "rounded-sharp bg-white")}>
            <NeonText font="mono" className={cn("text-[17px] leading-[20px]", isShort && "text-neon-page")}>
              {count ?? ""}
            </NeonText>
          </View>
        </View>
      );
    };

    const cells = (
      <>
        <View className={cn("border-b border-b-neon-line", edge)} style={{ height: ROW_HEIGHT }}>
          {renderCell(SKILL_ROW)}
        </View>
        {groups.map(({ key, names }) => (
          <View key={key}>
            <View className="border-b border-b-neon-line bg-neon-panel" style={{ height: GROUP_HEIGHT }} />
            {names.map((name) => (
              <View key={name} className={cn("border-b border-b-neon-line", edge)} style={{ height: ROW_HEIGHT }}>
                {renderCell(name)}
              </View>
            ))}
          </View>
        ))}
      </>
    );

    // Whole pixels, so that no gaps show between the columns.
    const width = Math.round((i + 1) * columnWidth) - Math.round(i * columnWidth);
    if (column.kind === "count") {
      return (
        <View key={`count-${column.round}`} style={{ width }}>
          {cells}
        </View>
      );
    }
    return (
      <Pressable
        key={column.date}
        onPress={() => (isCollapsed ? expandAt(column.round) : onOpenDay(column.date))}
        accessibilityRole="button"
        accessibilityLabel={`${isCollapsed ? `Expand round ${column.round + 1}` : "Open"}, ${formatDay(column.date)}, ${SESSION_TYPES[column.type].name}`}
        style={{ width }}
      >
        {cells}
      </Pressable>
    );
  };

  const wideHead = columns.map((column) =>
    column.kind === "count" ? (
      <View key={`count-${column.round}`} className="h-[58px] items-center border-l border-l-transparent pt-[18px]" style={{ width: COLUMN_WIDTH }}>
        <NeonText font="mono" className="text-[14px] leading-[18px] text-neon-muted">
          ×
        </NeonText>
      </View>
    ) : (
      <Pressable
        key={column.date}
        onPress={() => onOpenDay(column.date)}
        accessible={false}
        className={cn("h-[58px] items-center border-l", column.isFirst ? "border-l-neon-edge" : "border-l-transparent")}
        style={{ width: COLUMN_WIDTH }}
      >
        <View className="h-[18px] w-full">
          {column.isFirst && (
            <NeonText font="medium" numberOfLines={1} className="absolute left-0.5 w-[70px] text-[13px] leading-[18px] text-neon-muted">
              Round {column.round + 1}
            </NeonText>
          )}
        </View>
        <NeonText font="mono" className="text-[14px] leading-[18px]" style={{ color: SESSION_TYPES[column.type].color }}>
          {SESSION_TYPES[column.type].short}
        </NeonText>
        <NeonText className={cn("text-[14px] leading-[18px] text-neon-muted", column.date === today && "text-neon-accent")}>
          {Number(column.date.slice(8))}
        </NeonText>
      </Pressable>
    ),
  );

  const runningRound = Math.floor(daysBetween(cycle.start, today) / cycle.roundDays.length);
  const collapsedHead = Array.from({ length: cycle.rounds }, (_, round) => {
    const first = columns.findIndex((column) => column.round === round);
    if (first < 0) return null;
    const last = columns.findLastIndex((column) => column.round === round);
    const width = Math.round((last + 1) * columnWidth) - Math.round(first * columnWidth);
    return (
      <Pressable
        key={round}
        onPress={() => expandAt(round)}
        accessibilityRole="button"
        accessibilityLabel={`Expand round ${round + 1}${round === runningRound ? ", running now" : ""}`}
        className="h-[27px] items-center justify-center border-l border-l-neon-edge"
        style={{ width }}
      >
        <NeonText font="mono" className={cn("text-[16px]", round === runningRound && "text-neon-accent")}>
          {round + 1}
        </NeonText>
      </Pressable>
    );
  });

  const renderLabel = (name: string, text = name) => (
    <Pressable
      key={name}
      onPress={() => setTargetOf(name)}
      accessibilityRole="button"
      accessibilityLabel={`${text}. Change the target`}
      className="justify-center border-b border-b-neon-line pr-2"
      style={{ height: ROW_HEIGHT }}
    >
      <NeonText numberOfLines={1} className={isCollapsed ? "text-[15px]" : "text-[16px]"}>
        {text}
      </NeonText>
    </Pressable>
  );

  return (
    <NeonScreen
      title="Exercises"
      onBack={onBack}
      isScrollable={false}
      actions={
        <NeonButton
          label={isCollapsed ? "Expand" : "Collapse"}
          accessibilityLabel={isCollapsed ? "Expand the table" : "Collapse the table to show the whole cycle"}
          onPress={() => (isCollapsed ? expandAt(null) : setIsCollapsed(true))}
        />
      }
      top={
        <>
          <UnsentNotice />
          <Pager
            title={getCycleTitle(cycle)}
            unit="cycle"
            onPrevious={index > 0 ? () => switchTo(cycles[index - 1]) : undefined}
            onNext={index < cycles.length - 1 ? () => switchTo(cycles[index + 1]) : undefined}
          />
        </>
      }
    >
      <View className="shrink pl-5">
        {/* The head stays in place while the rows scroll down, and follows them sideways. */}
        <View className="flex-row border-b border-b-neon-accent/[0.22]">
          <View className="justify-end pb-1.5" style={{ width: labelWidth }}>
            <NeonText font="medium" className="text-[14px] leading-[18px] text-neon-muted">
              {isCollapsed ? "Round" : "Exercise"}
            </NeonText>
          </View>
          <View className="flex-1 overflow-hidden">
            <Animated.View
              // A new one, or the collapsed head would stay where the wide one was scrolled to.
              key={String(isCollapsed)}
              style={[{ flexDirection: "row" }, !isCollapsed && { transform: [{ translateX: Animated.multiply(scrollX, -1) }] }]}
            >
              {isCollapsed ? collapsedHead : wideHead}
            </Animated.View>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          <View className="flex-row">
            <View style={{ width: labelWidth }}>
              {renderLabel(SKILL_ROW, `Skill: ${cycle.skillFocus.toLowerCase()}`)}
              {groups.map(({ key, title, color, names }) => (
                <View key={key}>
                  <View className="justify-center border-b border-b-neon-line bg-neon-panel pl-1.5" style={{ height: GROUP_HEIGHT }}>
                    <NeonText font="bold" numberOfLines={1} className="text-[14px] leading-[20px]" style={{ color }}>
                      {title}
                    </NeonText>
                  </View>
                  {names.map((name) => renderLabel(name))}
                </View>
              ))}
            </View>
            {isCollapsed ? (
              <View className="flex-1 flex-row">{columns.map(renderColumn)}</View>
            ) : (
              <Animated.ScrollView
                // A new one for each cycle and start, because the first position is only read once.
                key={`${cycle.number}/${startRound}`}
                testID="exercise-table"
                horizontal
                style={{ flex: 1 }}
                showsHorizontalScrollIndicator={false}
                contentOffset={{ x: startX, y: 0 }}
                onLayout={() => scrollX.setValue(startX)}
                scrollEventThrottle={16}
                onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: true })}
                contentContainerStyle={{ paddingRight: SCREEN_PADDING }}
              >
                {columns.map(renderColumn)}
              </Animated.ScrollView>
            )}
          </View>
        </ScrollView>
      </View>
      <Legend />

      {targetOf && (
        <TargetSheet
          cycle={cycle}
          name={targetOf}
          onChange={(target) => setTarget(targetOf, target)}
          onClose={() => setTargetOf(null)}
        />
      )}
    </NeonScreen>
  );
};

export default ExercisesScreen;
