import { Calendar } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";

import ChoiceGrid from "@/components/neon/ChoiceGrid";
import CutButton from "@/components/neon/CutButton";
import NeonScreen from "@/components/neon/NeonScreen";
import NeonText from "@/components/neon/NeonText";
import Segmented from "@/components/neon/Segmented";
import Sheet from "@/components/neon/Sheet";
import Stepper from "@/components/neon/Stepper";
import { Icon } from "@/components/rnr/icon";
import { useClimbing } from "@/hooks/use-climbing";
import { PlanExercise, PlannedType, SessionType } from "@/lib/types/climbing";
import { applyChange } from "@/util/climbing/changes";
import {
  MAX_ROUND_DAYS,
  MAX_ROUNDS,
  MAX_SETS,
  MIN_ROUND_DAYS,
  MIN_ROUNDS,
  PLANNED_TYPES,
  SESSION_TYPES,
  SKILL_FOCUSES,
} from "@/util/climbing/constants";
import { formatDay, getCycleEnd, getDrafts, getMinRounds, PlanDraft, savePlan } from "@/util/climbing/cycles";
import { clampValue, createPlanExercise, formatPlanExercise } from "@/util/climbing/exercises";
import { hasSkillBlock } from "@/util/climbing/table";
import { WEEKDAYS, addDays, getWeekdayIndex } from "@/util/hours/dates";
import { cn } from "@/util/ui";
import AddExerciseSheet from "../AddExerciseSheet";
import { ExerciseCard, ExerciseRow } from "../ExerciseCard";
import TypeButton from "../TypeButton";
import UnsentNotice from "../UnsentNotice";
import StartSheet from "./StartSheet";

// The test is always day 1, so it cannot be painted.
const BRUSH_ROWS: (SessionType | null)[][] = [PLANNED_TYPES, ["free", "outdoor", null]];
const ROUND_OPTIONS = Array.from({ length: MAX_ROUNDS - MIN_ROUNDS + 1 }, (_, i) => MIN_ROUNDS + i);

type Props = {
  /** The cycle to open with; the first one that can be planned by default. */
  cycleNumber?: number;
  onSaved: (cycleNumber: number) => void;
  onBack: () => void;
};

/**
 * Plans the running and the next cycle. Nothing changes until the plan is saved.
 *
 * @param props - Which cycle to open and where to go afterwards.
 * @returns The screen.
 */
const PlanScreen = ({ cycleNumber, onSaved, onBack }: Props) => {
  const { data, today, save } = useClimbing();
  const [drafts, setDrafts] = useState(() => getDrafts(data, today));
  const [picked, setPicked] = useState(() => Math.max(0, drafts.findIndex((draft) => draft.number === cycleNumber)));
  const [brush, setBrush] = useState<SessionType | null>("strength");
  const [openExercise, setOpenExercise] = useState<number | null>(null);
  const [sheet, setSheet] = useState<"start" | "skill" | "exercise" | null>(null);
  const [changed, setChanged] = useState<number[]>([]);

  const draft = drafts[picked];
  const { roundDays, rounds, start } = draft;
  const hasBegun = !!data.cycles[draft.number] && data.cycles[draft.number].start <= today;
  const minRounds = getMinRounds(start, roundDays.length, today);
  const perRound = roundDays.filter(Boolean).length;
  const plannedType = PLANNED_TYPES.find((type) => type === brush);
  const exercises = plannedType ? draft.exercises[plannedType] : [];

  function edit(update: Partial<PlanDraft>) {
    setDrafts(drafts.map((other, i) => (i === picked ? { ...other, ...update } : other)));
    if (!changed.includes(draft.number)) setChanged([...changed, draft.number]);
  }

  function editExercises(type: PlannedType, list: PlanExercise[]) {
    edit({ exercises: { ...draft.exercises, [type]: list } });
  }

  function editExercise(index: number, update: Partial<PlanExercise>) {
    if (plannedType) editExercises(plannedType, exercises.map((item, i) => (i === index ? { ...item, ...update } : item)));
  }

  function changeSetCount(index: number, by: number) {
    const count = exercises[index].sets + by;
    if (count > MAX_SETS || !plannedType) return;
    if (count > 0) return editExercise(index, { sets: count });
    editExercises(plannedType, exercises.filter((_, i) => i !== index));
    setOpenExercise(null);
  }

  function changeRoundLength(by: number) {
    const length = roundDays.length + by;
    const needed = getMinRounds(start, length, today);
    if (length < MIN_ROUND_DAYS || length > MAX_ROUND_DAYS || needed > MAX_ROUNDS) return;
    edit({
      rounds: Math.max(rounds, needed),
      roundDays: Array.from({ length }, (_, i) => roundDays[i] ?? null),
    });
  }

  function pickStart(date: string) {
    edit({ start: date, rounds: Math.max(rounds, getMinRounds(date, roundDays.length, today)) });
    setSheet(null);
  }

  function handleSave() {
    // The other cycle too, if it was edited before switching over.
    const toSave = drafts.filter((other) => other === draft || changed.includes(other.number));
    save(
      (latest) =>
        toSave.reduce<ReturnType<typeof savePlan>>((change, next) => {
          const more = savePlan(applyChange(latest, change), next, today);
          return { cycles: { ...change.cycles, ...more.cycles } };
        }, {}),
      `Saved the plan for cycle ${toSave.map(({ number }) => number).join(" and ")}`,
    );
    onSaved(draft.number);
  }

  let listTitle = "Tap a day above to make it a rest day";
  if (plannedType) listTitle = `In every ${SESSION_TYPES[plannedType].name.toLowerCase()} session`;
  else if (brush) listTitle = "Tap a day above. Nothing else to plan.";

  return (
    <NeonScreen
      title="Plan"
      onBack={onBack}
      actions={
        <View className="w-[56%] max-w-[212px]">
          <Segmented
            value={picked}
            onChange={(index) => {
              setPicked(index);
              setOpenExercise(null);
            }}
            options={drafts.map(({ number }, i) => ({ value: i, label: `Cycle ${number}` }))}
          />
        </View>
      }
      footer={
        <>
          <Pressable
            onPress={() => edit({ easyLastRound: !draft.easyLastRound })}
            accessibilityRole="switch"
            accessibilityLabel="Easy last round, half the sets"
            accessibilityState={{ checked: draft.easyLastRound }}
            className="h-11 flex-row items-center justify-between"
          >
            <NeonText font="medium" className="text-[17px]">
              Easy last round, half the sets
            </NeonText>
            <View
              className={cn(
                "h-7 w-12 justify-center rounded-sharp px-[3px]",
                draft.easyLastRound ? "items-end bg-neon-accent" : "items-start bg-neon-empty",
              )}
            >
              <View className={cn("size-[22px] rounded-sharp", draft.easyLastRound ? "bg-neon-page" : "bg-neon-text")} />
            </View>
          </Pressable>
          <CutButton
            label={`Save plan, ${perRound} ${perRound === 1 ? "session" : "sessions"} a round`}
            onPress={handleSave}
            className="h-14"
          />
        </>
      }
    >
      <UnsentNotice />
      <Pressable
        onPress={() => setSheet("start")}
        accessibilityRole="button"
        accessibilityHint="Changes the start date"
        className="h-[50px] flex-row items-center justify-between rounded-sharp border border-neon-accent/[0.22] bg-neon-control px-3.5"
      >
        <View>
          <NeonText className="text-[18px] leading-[21px]">
            {hasBegun ? "Started" : "Starts"} {formatDay(start)}
          </NeonText>
          <NeonText font="medium" className="text-[15px] leading-[18px] text-neon-muted">
            Ends {formatDay(getCycleEnd(draft))}, {hasBegun ? "changes apply from today" : "day 1 is a test"}
          </NeonText>
        </View>
        <Icon as={Calendar} size={20} className="text-neon-accent" />
      </Pressable>

      <View className="flex-row items-center gap-3">
        <NeonText className="text-[17px]">Rounds</NeonText>
        <View className="flex-1">
          <Segmented
            value={rounds}
            onChange={(count) => edit({ rounds: count })}
            options={ROUND_OPTIONS.map((count) => ({
              value: count,
              label: String(count),
              accessibilityLabel: `${count} rounds`,
              disabled: count < minRounds,
            }))}
          />
        </View>
      </View>

      <View className="-my-1 h-11 flex-row items-center justify-between">
        <NeonText className="text-[17px]">One round is</NeonText>
        <Stepper
          value={`${roundDays.length} days`}
          lessLabel="One day shorter"
          moreLabel="One day longer"
          onLess={() => changeRoundLength(-1)}
          onMore={() => changeRoundLength(1)}
          className="-mr-3"
          textClassName="min-w-[60px] text-center"
        />
      </View>

      <View className="gap-1.5">
        {BRUSH_ROWS.map((row, i) => (
          <View key={i} className="flex-row gap-1.5">
            {row.map((type) => (
              <TypeButton
                key={type ?? "rest"}
                {...(type ? SESSION_TYPES[type] : { name: "Rest", short: "–", color: "#a3a3c0" })}
                isSelected={brush === type}
                onPress={() => {
                  setBrush(type);
                  setOpenExercise(null);
                }}
              />
            ))}
          </View>
        ))}
      </View>

      <View className="flex-row gap-1">
        {roundDays.map((type, i) => {
          // In a round of seven days, every day has a fixed weekday.
          const name = roundDays.length === 7 ? WEEKDAYS[getWeekdayIndex(addDays(start, i))] : String(i + 1);
          return (
            <Pressable
              key={i}
              onPress={() =>
                edit({ roundDays: roundDays.map((other, j) => (j === i ? (other === brush ? null : brush) : other)) })
              }
              accessibilityRole="button"
              accessibilityLabel={`${roundDays.length === 7 ? "" : "Day "}${name}, ${type ? SESSION_TYPES[type].name : "rest"}`}
              className="h-14 flex-1 items-center justify-center rounded-sharp border border-neon-accent/[0.22] bg-neon-control"
              style={type && { backgroundColor: SESSION_TYPES[type].color, borderColor: SESSION_TYPES[type].color }}
            >
              <NeonText className={cn("text-[16px] leading-[19px]", type ? "text-neon-page" : "text-neon-muted")}>{name}</NeonText>
              <NeonText font="mono" className="h-[19px] text-[14px] leading-[19px] text-neon-page">
                {type ? SESSION_TYPES[type].short : ""}
              </NeonText>
            </Pressable>
          );
        })}
      </View>

      <View className="-mb-1.5 h-11 flex-row items-center justify-between">
        <NeonText className="flex-1 text-[17px] text-neon-muted">{listTitle}</NeonText>
        {plannedType && (
          <Pressable
            onPress={() => setSheet("exercise")}
            accessibilityRole="button"
            className="h-11 justify-center pl-3"
          >
            <NeonText className="border-b border-neon-text text-[16px] leading-[20px]">Add exercise</NeonText>
          </Pressable>
        )}
      </View>

      <View className="gap-1.5">
        {hasSkillBlock(brush) && (
          <Pressable
            onPress={() => setSheet("skill")}
            accessibilityRole="button"
            accessibilityLabel={`Skill first, 10 min, ${draft.skillFocus}`}
            className="h-11 flex-row items-center gap-2.5 rounded-sharp border border-dashed border-neon-muted px-3.5"
          >
            <NeonText className="flex-1 text-[18px]">Skill first, 10 min</NeonText>
            <NeonText font="medium" className="text-[16px] text-neon-accent">
              {draft.skillFocus}
            </NeonText>
          </Pressable>
        )}
        {exercises.map((exercise, i) =>
          i === openExercise ? (
            <ExerciseCard
              key={exercise.name}
              name={exercise.name}
              hint="Starting target"
              setCount={exercise.sets}
              amount={exercise.amount}
              kg={exercise.kg}
              onClose={() => setOpenExercise(null)}
              onSets={(by) => changeSetCount(i, by)}
              onAmount={(by) => editExercise(i, { amount: clampValue(exercise.name, "amount", exercise.amount + by) })}
              onWeight={(by) => editExercise(i, { kg: clampValue(exercise.name, "kg", exercise.kg + by) })}
            />
          ) : (
            <ExerciseRow
              key={exercise.name}
              name={exercise.name}
              summary={formatPlanExercise(exercise)}
              onPress={() => setOpenExercise(i)}
            />
          ),
        )}
      </View>

      {sheet === "start" && (
        <StartSheet data={data} draft={draft} today={today} onPick={pickStart} onClose={() => setSheet(null)} />
      )}
      {sheet === "skill" && (
        <Sheet title="One skill for this cycle" onClose={() => setSheet(null)}>
          <ChoiceGrid
            columns={2}
            options={SKILL_FOCUSES}
            value={draft.skillFocus}
            onChange={(skillFocus) => {
              edit({ skillFocus });
              setSheet(null);
            }}
          />
        </Sheet>
      )}
      {sheet === "exercise" && plannedType && (
        <AddExerciseSheet
          existing={exercises.map(({ name }) => name)}
          onClose={() => setSheet(null)}
          onAdd={(name) => {
            editExercises(plannedType, [...exercises, createPlanExercise(name)]);
            setOpenExercise(exercises.length);
            setSheet(null);
          }}
        />
      )}
    </NeonScreen>
  );
};

export default PlanScreen;
