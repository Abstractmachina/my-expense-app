import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useState } from "react";
import { Pressable, useWindowDimensions, View } from "react-native";

import IconButton from "@/components/neon/IconButton";
import NeonButton from "@/components/neon/NeonButton";
import NeonScreen from "@/components/neon/NeonScreen";
import NeonText from "@/components/neon/NeonText";
import { useClimbing } from "@/hooks/use-climbing";
import { getOutdoorDays } from "@/util/climbing/climbs";
import { SESSION_TYPE_KEYS, SESSION_TYPES } from "@/util/climbing/constants";
import { getCycleDays, getPlanProgress, isInCycle, listCycles } from "@/util/climbing/cycles";
import { countOutdoorDays, getHardestSend, getSeasonLines, getYearMonths, getYearRange } from "@/util/climbing/season";
import { cn } from "@/util/ui";
import { getCycleTitle } from "../overview";
import UnsentNotice from "../UnsentNotice";
import ResultLine from "./ResultLine";
import YearCalendar from "./YearCalendar";

const LABEL_WIDTH = 118;
const SCREEN_WIDTH_MAX = 430;
const SCREEN_PADDING = 20;

const countDays = (count: number) => `${count} ${count === 1 ? "day" : "days"}`;

type Props = {
  onOpenCycle: (cycleNumber: number) => void;
  onBack: () => void;
};

/**
 * A year of training: every day, and what the cycles brought.
 *
 * @param props - Where the buttons lead.
 * @returns The screen.
 */
const SeasonScreen = ({ onOpenCycle, onBack }: Props) => {
  const { data, today } = useClimbing();
  const { width: windowWidth } = useWindowDimensions();
  const [year, setYear] = useState(() => Number(today.slice(0, 4)));
  const [picked, setPicked] = useState<number | null>(null);

  const width = Math.min(windowWidth, SCREEN_WIDTH_MAX) - 2 * SCREEN_PADDING;
  const chartWidth = width - LABEL_WIDTH;
  const [firstYear, lastYear] = getYearRange(data, today);
  const allCycles = listCycles(data);
  const cycles = allCycles.filter((cycle) => cycle.start.startsWith(`${year}-`));
  const cycle = cycles.find(({ number }) => number === picked);

  const days = cycle ? getCycleDays(cycle) : getYearMonths(year).flat();
  const { done, share } = getPlanProgress(data, allCycles, days, today);
  const outdoorInYear = countOutdoorDays(data, year);
  const outdoorByCycle = cycles.map((other) => countOutdoorDays(data, other));
  const outdoorBetween = getOutdoorDays(data).filter(
    (date) => date.startsWith(`${year}-`) && !allCycles.some((other) => isInCycle(other, date)),
  ).length;

  function switchYear(by: number) {
    setYear(year + by);
    setPicked(null);
  }

  const togglePicked = (number: number) => setPicked(number === picked ? null : number);

  return (
    <NeonScreen
      title="Season"
      onBack={onBack}
      actions={
        <View className="-mr-3 flex-row items-center">
          <IconButton icon={ChevronLeft} label="Previous year" disabled={year <= firstYear} onPress={() => switchYear(-1)} />
          <NeonText font="mono" accessibilityLiveRegion="polite" className="text-[18px]">
            {year}
          </NeonText>
          <IconButton icon={ChevronRight} label="Next year" disabled={year >= lastYear} onPress={() => switchYear(1)} />
        </View>
      }
    >
      <UnsentNotice />
      <YearCalendar
        data={data}
        year={year}
        today={today}
        picked={cycle?.number ?? null}
        width={width}
        onPick={({ number }) => cycles.some((other) => other.number === number) && togglePicked(number)}
      />
      <View className="flex-row justify-between">
        {SESSION_TYPE_KEYS.map((type) => (
          <View key={type} className="flex-row items-center gap-1">
            <View className="size-[9px] rounded-[1px]" style={{ backgroundColor: SESSION_TYPES[type].color }} />
            <NeonText className="text-[13px] text-neon-muted">{SESSION_TYPES[type].name}</NeonText>
          </View>
        ))}
      </View>

      <View className="h-11 flex-row items-center justify-between">
        <View accessibilityLiveRegion="polite">
          <NeonText className="text-[18px] leading-[22px]">{cycle ? getCycleTitle(cycle) : `All of ${year}`}</NeonText>
          <NeonText font="medium" className="text-[15px] leading-[19px] text-neon-muted">
            {done} {done === 1 ? "session" : "sessions"},{" "}
            {share === null ? "nothing due yet" : `${Math.round(share * 100)}% of the plan`}
          </NeonText>
        </View>
        {cycle && (
          <NeonButton label="Open" accessibilityLabel={`Open cycle ${cycle.number}`} onPress={() => onOpenCycle(cycle.number)} />
        )}
      </View>

      {cycles.length === 0 ? (
        <NeonText font="medium" className="text-[16px] leading-[21px] text-neon-muted">
          No cycle starts in this year yet. Your progress shows up here after its first test day.
        </NeonText>
      ) : (
        <View>
          {cycle && (
            <View
              pointerEvents="none"
              className="absolute inset-y-0 bg-neon-accent/[0.08]"
              style={{
                left: LABEL_WIDTH + (cycles.indexOf(cycle) * chartWidth) / cycles.length,
                width: chartWidth / cycles.length,
              }}
            />
          )}
          <View className="h-11 flex-row items-center">
            <NeonText className="text-[15px] text-neon-muted" style={{ width: LABEL_WIDTH }}>
              Cycle
            </NeonText>
            {cycles.map(({ number }) => (
              <Pressable
                key={number}
                onPress={() => togglePicked(number)}
                accessibilityRole="button"
                accessibilityLabel={`Cycle ${number}`}
                accessibilityState={{ selected: number === picked }}
                className={cn("h-11 flex-1 items-center justify-center rounded-sharp", number === picked && "bg-neon-accent/[0.16]")}
              >
                <NeonText font="mono" className={cn("text-[17px]", number === picked && "text-neon-accent")}>
                  {number}
                </NeonText>
              </Pressable>
            ))}
          </View>

          <View
            accessible
            accessibilityLabel={`Outdoor days: ${outdoorInYear} in ${year}. ${cycles.map(({ number }, i) => `Cycle ${number} ${outdoorByCycle[i]}`).join(", ")}`}
            className="h-[42px] flex-row items-center border-t border-t-neon-line"
          >
            <View style={{ width: LABEL_WIDTH }}>
              <NeonText className="text-[15px] leading-[18px]">Outdoor days</NeonText>
              <NeonText font="medium" className="text-[15px] leading-[18px] text-neon-muted">
                <NeonText font="bold" className="text-[15px]" style={{ color: SESSION_TYPES.outdoor.color }}>
                  {cycle ? outdoorByCycle[cycles.indexOf(cycle)] : countDays(outdoorInYear)}
                </NeonText>{" "}
                {cycle ? `of ${countDays(outdoorInYear)}` : `in ${year}`}
              </NeonText>
            </View>
            {outdoorByCycle.map((count, i) => (
              <NeonText
                key={cycles[i].number}
                font="mono"
                className="flex-1 text-center text-[17px] text-neon-muted"
                style={count > 0 && { color: SESSION_TYPES.outdoor.color }}
              >
                {count}
              </NeonText>
            ))}
          </View>

          {getSeasonLines(data, year, cycle?.number ?? null).map((line) => (
            <ResultLine key={line.name} line={line} labelWidth={LABEL_WIDTH} chartWidth={chartWidth} />
          ))}

          <View className="h-8 flex-row items-center border-t border-t-neon-line">
            <NeonText className="text-[15px]" style={{ width: LABEL_WIDTH }}>
              Hardest send
            </NeonText>
            {cycles.map((other) => (
              <NeonText
                key={other.number}
                font="mono"
                className={cn("flex-1 text-center text-[14px]", other === cycle && "text-neon-accent")}
              >
                {getHardestSend(data, other) ?? "–"}
              </NeonText>
            ))}
          </View>
        </View>
      )}

      {cycles.length > 0 && (
        <NeonText font="medium" className="text-[14px] leading-[18px] text-neon-muted">
          {cycle
            ? "Compared with the test before it."
            : `${outdoorBetween ? `${countDays(outdoorBetween)} outdoors fell between cycles. ` : ""}Compared with the first test. Tap a cycle to look closer.`}
        </NeonText>
      )}
    </NeonScreen>
  );
};

export default SeasonScreen;
