import { useState } from "react";
import { Pressable, View } from "react-native";

import CutButton from "@/components/neon/CutButton";
import NeonButton from "@/components/neon/NeonButton";
import NeonScreen from "@/components/neon/NeonScreen";
import NeonText from "@/components/neon/NeonText";
import Pager from "@/components/neon/Pager";
import Panel from "@/components/neon/Panel";
import { useClimbing } from "@/hooks/use-climbing";
import { Cycle } from "@/lib/types/climbing";
import { chunkArray } from "@/util/arrays/chunkArray";
import { describeProgress } from "@/util/climbing/climbs";
import { SESSION_TYPE_KEYS, SESSION_TYPES } from "@/util/climbing/constants";
import {
  describeMove,
  formatDay,
  formatShortDay,
  getAverageFitness,
  getCurrentCycle,
  getCycleDays,
  getCycleEnd,
  getDayType,
  getEarliestNextStart,
  getMoveProblem,
  getPlanProgress,
  isBinding,
  isInCycle,
  listCycles,
  moveDay,
} from "@/util/climbing/cycles";
import { getSession, updateSession } from "@/util/climbing/sessions";
import { daysBetween } from "@/util/hours/dates";
import UnsentNotice from "../UnsentNotice";
import CycleGrid, { DayDrag } from "./CycleGrid";
import FitnessBars from "./FitnessBars";

type Props = {
  /** The cycle to show; the running one by default. */
  cycleNumber?: number;
  onCycle: (cycleNumber: number) => void;
  onOpenDay: (date: string) => void;
  onOpenPlan: (cycleNumber?: number) => void;
  onOpenExercises: (cycleNumber: number) => void;
  onOpenGoal: () => void;
  onOpenSeason: () => void;
};

/**
 * Titles a cycle.
 *
 * @param cycle - The cycle.
 * @returns E.g. "Cycle 7, 30 Nov to 22 Jan".
 */
export function getCycleTitle(cycle: Cycle): string {
  return `Cycle ${cycle.number}, ${formatShortDay(cycle.start)} to ${formatShortDay(getCycleEnd(cycle))}`;
}

/**
 * The start of the Climbing section: one cycle, its fitness and its days.
 *
 * @param props - The cycle to show and where the buttons lead.
 * @returns The screen.
 */
const OverviewScreen = ({
  cycleNumber,
  onCycle,
  onOpenDay,
  onOpenPlan,
  onOpenExercises,
  onOpenGoal,
  onOpenSeason,
}: Props) => {
  const { data, today, save } = useClimbing();
  const [drag, setDrag] = useState<DayDrag | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const cycles = listCycles(data);
  const cycle = cycles.find(({ number }) => number === cycleNumber) ?? getCurrentCycle(cycles, today);
  const climbs = Object.values(data.climbs);

  const isResting = !cycles.some((other) => isInCycle(other, today));
  const upcoming = cycles.find((other) => other.start > today);
  const lastEnded = cycles.findLast((other) => getCycleEnd(other) < today);

  function logOutdoorDay() {
    if (!data.sessions[today]) {
      save((latest) => ({ sessions: { [today]: updateSession(getSession(latest, today), { type: "outdoor" }) } }));
    }
    onOpenDay(today);
  }

  const links = (
    <View className="flex-row gap-2">
      <Pressable
        onPress={onOpenGoal}
        accessibilityRole="button"
        className="h-12 flex-1 flex-row items-center justify-between rounded-sharp border border-neon-accent/[0.22] bg-neon-control px-3.5"
      >
        <NeonText className="text-[17px]">Goal 8A</NeonText>
        <NeonText font="medium" className="text-[16px] text-neon-muted">
          {describeProgress(climbs)}
        </NeonText>
      </Pressable>
      <Pressable
        onPress={onOpenSeason}
        accessibilityRole="button"
        className="h-12 flex-1 justify-center rounded-sharp border border-neon-accent/[0.22] bg-neon-control px-3.5"
      >
        <NeonText className="text-[17px]">Season {today.slice(0, 4)}</NeonText>
      </Pressable>
    </View>
  );

  if (!cycle) {
    return (
      <NeonScreen title="Climbing">
        <UnsentNotice />
        <Panel hasBrackets className="gap-3">
          <NeonText font="title" className="text-[20px]">
            No cycle yet
          </NeonText>
          <NeonText font="medium" className="text-[17px] leading-[22px]">
            A cycle is 4 to 8 rounds of training, and starts with a test day.
          </NeonText>
          <CutButton label="Plan the first cycle" onPress={() => onOpenPlan()} />
        </Panel>
        <NeonButton label="Log an outdoor day" onPress={logOutdoorDay} />
        {links}
      </NeonScreen>
    );
  }

  const index = cycles.indexOf(cycle);
  const days = getCycleDays(cycle);
  const roundLength = cycle.roundDays.length;
  const round = isInCycle(cycle, today) ? Math.floor(daysBetween(cycle.start, today) / roundLength) : -1;
  const progress = getPlanProgress(data, [cycle], days, today);

  let headline = `Round ${round + 1} of ${cycle.rounds}`;
  let line = `${progress.done} ${progress.done === 1 ? "session" : "sessions"} done, ${progress.missed || "none"} missed`;
  if (today < cycle.start) {
    headline = `Starts ${formatShortDay(cycle.start)}`;
    line = `${Object.keys(cycle.planned).length} sessions planned`;
  } else if (round < 0) {
    headline = `${cycle.rounds} rounds done`;
  }
  if (problem) line = problem;
  if (drag) {
    line =
      !drag.to || drag.to === drag.from
        ? "Drop on another day to move it"
        : (getMoveProblem(data, drag.from, drag.to, today) ?? describeMove(data, cycle, drag.from, drag.to));
  }

  function handleDrop(from: string, to: string) {
    const reason = getMoveProblem(data, from, to, today);
    setProblem(reason);
    if (!reason && cycle) save((latest) => moveDay(latest, latest.cycles[cycle.number], from, to), describeMove(data, cycle, from, to));
  }

  const counts = SESSION_TYPE_KEYS.map((type) => ({
    ...SESSION_TYPES[type],
    done: days.filter((date) => data.sessions[date]?.finished && getDayType(data, cycle, date) === type).length,
    planned: isBinding(type) ? Object.values(cycle.planned).filter((other) => other === type).length : 0,
  }));

  return (
    <NeonScreen
      title="Climbing"
      actions={
        <View className="flex-row gap-2">
          <NeonButton label="Exercises" onPress={() => onOpenExercises(cycle.number)} />
          <NeonButton label="Plan" onPress={() => onOpenPlan(cycle.number)} />
        </View>
      }
    >
      <UnsentNotice />
      <Pager
        title={getCycleTitle(cycle)}
        unit="cycle"
        onPrevious={index > 0 ? () => onCycle(cycles[index - 1].number) : undefined}
        onNext={index < cycles.length - 1 ? () => onCycle(cycles[index + 1].number) : undefined}
      />

      <Panel hasBrackets>
        <NeonText font="title" numberOfLines={1} adjustsFontSizeToFit className="text-[26px] leading-[36px] tracking-[1.5px]">
          {headline}
        </NeonText>
        <NeonText accessibilityLiveRegion="polite" numberOfLines={1} className="text-[17px] leading-[22px]">
          {line}
        </NeonText>
        <FitnessBars
          averages={chunkArray(days, roundLength).map((dates) => getAverageFitness(data, dates))}
          current={round}
        />
        <NeonText font="medium" className="mt-2 text-[15px] leading-[18px] text-neon-muted">
          Average fitness each round, 1 to 5
        </NeonText>
      </Panel>

      {isResting && (
        <View className="gap-2">
          <NeonText className="text-[17px]">
            {upcoming
              ? `Rest until cycle ${upcoming.number} starts on ${formatDay(upcoming.start)}.`
              : lastEnded && getEarliestNextStart(lastEnded) > today
                ? `Rest week. The next cycle can start on ${formatDay(getEarliestNextStart(lastEnded))}.`
                : "No cycle is running."}
          </NeonText>
          <View className="flex-row gap-2">
            <NeonButton label="Log an outdoor day" onPress={logOutdoorDay} className="flex-1" />
            {!upcoming && <NeonButton label="Plan the next" onPress={() => onOpenPlan()} className="flex-1" />}
          </View>
        </View>
      )}

      <CycleGrid
        data={data}
        cycle={cycle}
        today={today}
        drag={drag}
        onDrag={(next) => {
          setProblem(null);
          setDrag(next);
        }}
        onDrop={handleDrop}
        onOpen={onOpenDay}
      />

      <View className="gap-1 pt-1">
        {chunkArray([...counts, null], 4).map((row, i) => (
          <View key={i} className="flex-row justify-between">
            {[...row, ...Array<undefined>(4 - row.length).fill(undefined)].map((entry, j) => (
              <View key={j} className="h-[21px] flex-row items-center gap-1" style={{ width: LEGEND_WIDTHS[j] }}>
                {entry && (
                  <>
                    <NeonText font="mono" className="text-[13px]" style={{ color: entry.color }}>
                      {entry.short}
                    </NeonText>
                    <NeonText numberOfLines={1} className="text-[14px]">
                      {entry.name}{" "}
                      <NeonText font="medium" className="text-[14px] text-neon-muted">
                        {entry.planned ? `${entry.done}/${entry.planned}` : entry.done}
                      </NeonText>
                    </NeonText>
                  </>
                )}
                {entry === null && (
                  <>
                    <View className="size-3.5 rounded-sharp border border-neon-edge">
                      <View className="absolute right-0 top-0 border-l-[8px] border-t-[8px] border-l-transparent border-t-neon-muted" />
                    </View>
                    <NeonText className="text-[14px]">Weekend</NeonText>
                  </>
                )}
              </View>
            ))}
          </View>
        ))}
      </View>

      {links}
    </NeonScreen>
  );
};

// Shares of the four columns of the key, by the length of their names.
const LEGEND_WIDTHS = ["29%", "25.5%", "30%", "15.5%"] as const;

export default OverviewScreen;
