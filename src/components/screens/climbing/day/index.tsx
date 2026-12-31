import { Check, ChevronLeft, ChevronRight } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";

import CutButton from "@/components/neon/CutButton";
import IconButton from "@/components/neon/IconButton";
import NeonButton from "@/components/neon/NeonButton";
import NeonScreen from "@/components/neon/NeonScreen";
import NeonText from "@/components/neon/NeonText";
import { Icon } from "@/components/rnr/icon";
import { useClimbing } from "@/hooks/use-climbing";
import { Climb, Session, SessionExercise, SessionType } from "@/lib/types/climbing";
import { FITNESS_WORDS, SESSION_TYPE_KEYS, SESSION_TYPES } from "@/util/climbing/constants";
import { describeMove, formatDay, getDayType, moveDay } from "@/util/climbing/cycles";
import { createPlanExercise, toSessionExercise } from "@/util/climbing/exercises";
import {
  changeType,
  countSkillSessions,
  describeLastTime,
  getCycleOf,
  getPlanFor,
  getSession,
  removeExercise,
  updateSession,
} from "@/util/climbing/sessions";
import { hasSkillBlock } from "@/util/climbing/table";
import { addDays, daysBetween } from "@/util/hours/dates";
import { cn } from "@/util/ui";
import AddExerciseSheet from "../AddExerciseSheet";
import ClimbSheet from "../ClimbSheet";
import TypeButton from "../TypeButton";
import UnsentNotice from "../UnsentNotice";
import CommentInput from "./CommentInput";
import MoveSheet from "./MoveSheet";
import SessionExerciseItem from "./SessionExerciseItem";

const SKILL_GOAL = 10;
// Shares of the row by the length of the names.
const TYPE_FLEX: Record<SessionType, number> = { strength: 58, power: 46, powerEndurance: 56, test: 36, free: 36, outdoor: 58 };

const LOOSE_TEXT: Partial<Record<SessionType, string>> = {
  test: "Test day. Warm up well, then work up to one best clean set each. The results go to your season view.",
  free: "Climb whatever you like. A score is enough, exercises are optional.",
  outdoor: "Climbs from this day count towards your 8A pyramid.",
};

/**
 * Finds where to go on in a session: the first exercise with a set left, and its last ticked set.
 *
 * @param session - The session.
 * @returns The exercise and the set, as places in their lists.
 */
function findPlace({ exercises }: Session): { exercise: number; set: number } {
  const exercise = Math.max(0, exercises.findIndex(({ sets }) => sets.some(({ done }) => !done)));
  const doneCount = exercises[exercise]?.sets.filter(({ done }) => done).length ?? 0;
  return { exercise, set: Math.max(0, doneCount - 1) };
}

type Props = {
  date: string;
  onOpenDay: (date: string) => void;
  onBack: () => void;
};

/**
 * The log of one day. Everything is saved as it is tapped. Give it the date as key, so that it starts fresh on each day.
 *
 * @param props - The day and where the buttons lead.
 * @returns The screen.
 */
const DayScreen = ({ date, onOpenDay, onBack }: Props) => {
  const { data, today, save } = useClimbing();
  const session = getSession(data, date);
  // The open exercise is -1 if all are closed.
  const [place, setPlace] = useState(() => findPlace(session));
  const [sheet, setSheet] = useState<"exercise" | "climb" | "move" | null>(null);
  const [project, setProject] = useState<Climb>();

  const { type, exercises, fitness } = session;
  const cycle = getCycleOf(data, date);
  const plan = getPlanFor(data, date);
  const isFuture = date > today;
  const isToday = date === today;
  const canLog = type !== null && !isFuture;
  const color = type ? SESSION_TYPES[type].color : "";
  const plannedType = cycle?.planned[date];

  /** Changes the session, starting from its latest state. */
  function edit(change: (latest: Session) => Session, message?: string) {
    save((latest) => ({ sessions: { [date]: change(getSession(latest, date)) } }), message);
  }

  function editExercise(index: number, change: (exercise: SessionExercise) => SessionExercise) {
    edit((latest) => updateSession(latest, { exercises: latest.exercises.map((item, i) => (i === index ? change(item) : item)) }));
  }

  function pickType(next: SessionType) {
    if (next === type) return;
    edit((latest) => changeType(data, latest, next));
    setPlace({ exercise: 0, set: 0 });
  }

  function remove(index: number) {
    edit((latest) => removeExercise(latest, index), `Removed ${exercises[index].name}`);
    if (index < place.exercise) setPlace({ ...place, exercise: place.exercise - 1 });
    else if (index === place.exercise) setPlace({ exercise: Math.max(0, Math.min(index, exercises.length - 2)), set: 0 });
  }

  function openClimb(climb?: Climb) {
    setProject(climb);
    setSheet("climb");
  }

  const climbs = Object.values(data.climbs);
  const todaysClimbs = climbs.filter((climb) => climb.days.some((day) => day.date === date));
  const openProjects = climbs.filter((climb) => !climb.sent && !todaysClimbs.includes(climb));

  const skillDone = session.skillDone === plan.skillFocus;
  const skillCount = countSkillSessions(data, date, plan.skillFocus);

  let subtitle = "Between cycles";
  if (cycle) {
    const round = Math.floor(daysBetween(cycle.start, date) / cycle.roundDays.length) + 1;
    const planned = plannedType ? `, planned ${SESSION_TYPES[plannedType].name.toLowerCase()}` : type ? "" : ", rest day";
    subtitle = `Cycle ${cycle.number}, round ${round}${planned}`;
  }
  const looseText = type === "outdoor" && isFuture ? "Outdoor day. Log your climbs here afterwards." : type && LOOSE_TEXT[type];

  return (
    <NeonScreen
      title={`${isToday ? "Today, " : ""}${formatDay(date)}`}
      subtitle={subtitle}
      onBack={onBack}
      actions={
        <View className="-mr-3 flex-row">
          <IconButton icon={ChevronLeft} label="Previous day" onPress={() => onOpenDay(addDays(date, -1))} />
          <IconButton icon={ChevronRight} label="Next day" onPress={() => onOpenDay(addDays(date, 1))} />
        </View>
      }
      top={
        <>
          <UnsentNotice />
          <View className="flex-row gap-1.5">
            {SESSION_TYPE_KEYS.map((key) => (
              <TypeButton
                key={key}
                {...SESSION_TYPES[key]}
                isStacked
                flex={TYPE_FLEX[key]}
                isSelected={key === type}
                disabled={isFuture}
                onPress={() => pickType(key)}
              />
            ))}
          </View>
        </>
      }
      footer={
        canLog && (
          <>
            <View className="gap-1.5">
              <View className="flex-row items-baseline justify-between">
                <NeonText className="text-[17px] leading-[22px]">How fit did you feel?</NeonText>
                <NeonText font="medium" className="text-[15px] text-neon-muted">
                  {fitness ? FITNESS_WORDS[fitness - 1] : "1 drained, 5 fresh"}
                </NeonText>
              </View>
              <View className="flex-row gap-1.5">
                {FITNESS_WORDS.map((word, i) => {
                  const isSelected = fitness === i + 1;
                  return (
                    <Pressable
                      key={word}
                      onPress={() => edit((latest) => updateSession(latest, { fitness: isSelected ? null : i + 1 }))}
                      accessibilityRole="button"
                      accessibilityLabel={`${i + 1}, ${word}`}
                      accessibilityState={{ selected: isSelected }}
                      className={cn(
                        "h-11 flex-1 items-center justify-center rounded-sharp border border-neon-accent/[0.22] bg-neon-control",
                        isSelected && "bg-neon-accent/[0.16]",
                      )}
                    >
                      <NeonText font="mono" className={cn("text-[18px]", isSelected && "text-neon-accent")}>
                        {i + 1}
                      </NeonText>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <CommentInput
              value={session.comment}
              onSave={(comment) => edit((latest) => updateSession(latest, { comment }))}
            />
            <CutButton
              label={!fitness ? "Rate your fitness to finish" : session.finished ? "Save changes" : "Finish session"}
              disabled={!fitness}
              onPress={() => {
                edit((latest) => updateSession(latest, { finished: true }));
                onBack();
              }}
            />
          </>
        )
      }
    >
      <View className="gap-1.5">
        {hasSkillBlock(type) && (
          <Pressable
            onPress={() => edit((latest) => updateSession(latest, { skillDone: skillDone ? null : plan.skillFocus }))}
            disabled={isFuture}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: skillDone, disabled: isFuture }}
            className="h-11 flex-row items-center gap-2.5 rounded-sharp border border-dashed border-neon-muted pl-3 pr-3.5"
          >
            <View className={cn("size-5 items-center justify-center border border-neon-text", skillDone && "bg-neon-text")}>
              {skillDone && <Icon as={Check} size={14} strokeWidth={3.4} className="text-neon-page" />}
            </View>
            <NeonText numberOfLines={1} className="flex-1 text-[17px]">
              Skill first: {plan.skillFocus.toLowerCase()}
            </NeonText>
            <NeonText font="medium" className="text-[16px] text-neon-muted">
              {skillCount > SKILL_GOAL ? `${skillCount} done` : `${skillCount} of ${SKILL_GOAL}`}
            </NeonText>
          </Pressable>
        )}

        {exercises.map((exercise, i) => (
          <SessionExerciseItem
            // A name can only be there once. The type resets a row that was swiped open.
            key={`${type}/${exercise.name}`}
            exercise={exercise}
            color={color}
            hint={i === place.exercise ? describeLastTime(data, session, exercise.name) : ""}
            isOpen={i === place.exercise}
            isReadOnly={isFuture}
            selectedSet={place.set}
            onSelectSet={(set) => setPlace({ exercise: i, set })}
            onOpen={() => setPlace({ exercise: i, set: Math.max(0, exercise.sets.filter(({ done }) => done).length - 1) })}
            onClose={() => setPlace({ exercise: -1, set: 0 })}
            onChange={(change) => editExercise(i, change)}
            onRemove={() => remove(i)}
          />
        ))}

        {looseText && (
          <NeonText font="medium" className="my-1 text-[16px] leading-[20px] text-neon-muted">
            {looseText}
          </NeonText>
        )}

        {type === "outdoor" && (
          <>
            {todaysClimbs.map((climb) => (
              <View
                key={climb.key}
                className="h-12 flex-row items-center gap-3 rounded-sharp border border-neon-accent/[0.22] bg-neon-control px-3.5"
              >
                <NeonText font="mono" className="w-10 text-[17px]">
                  {climb.grade}
                </NeonText>
                <NeonText numberOfLines={1} className="flex-1 text-[17px]">
                  {climb.name || "No name"}
                </NeonText>
                {climb.days.some((day) => day.date === date && day.sent) ? (
                  <NeonText className="text-[16px]" style={{ color }}>
                    Sent
                  </NeonText>
                ) : (
                  <NeonText className="text-[16px] text-neon-muted">Not yet</NeonText>
                )}
              </View>
            ))}
            {!isFuture &&
              openProjects.map((climb) => (
                <Pressable
                  key={climb.key}
                  onPress={() => openClimb(climb)}
                  accessibilityRole="button"
                  className="h-12 flex-row items-center gap-3 rounded-sharp border border-dashed border-neon-accent/[0.22] bg-neon-control px-3.5"
                >
                  <NeonText font="mono" className="w-10 text-[17px]">
                    {climb.grade}
                  </NeonText>
                  <NeonText numberOfLines={1} className="flex-1 text-[17px]">
                    {climb.name}
                  </NeonText>
                  <NeonText className="text-[16px] text-neon-muted">Tried it?</NeonText>
                </Pressable>
              ))}
            {!isFuture && <NeonButton label="Log a climb" onPress={() => openClimb()} />}
          </>
        )}

        {!type && (
          <NeonText font="medium" className="my-2.5 text-[17px] leading-[22px] text-neon-muted">
            {isFuture ? "Rest day. Nothing planned." : "Rest day. Trained anyway? Pick a session type to log it."}
          </NeonText>
        )}

        <View className="flex-row gap-1.5">
          {canLog && type !== "outdoor" && (
            <NeonButton label="+ Add exercise" accessibilityLabel="Add exercise" onPress={() => setSheet("exercise")} className="flex-1" />
          )}
          {cycle && getDayType(data, cycle, date) && (
            <NeonButton label="Move day" onPress={() => setSheet("move")} className={cn(!(canLog && type !== "outdoor") && "flex-1")} />
          )}
        </View>
      </View>

      {sheet === "exercise" && (
        <AddExerciseSheet
          existing={exercises.map(({ name }) => name)}
          onClose={() => setSheet(null)}
          onAdd={(name) => {
            edit((latest) =>
              updateSession(latest, {
                exercises: [...latest.exercises, toSessionExercise(createPlanExercise(name))],
                removed: latest.removed.filter((other) => other !== name),
              }),
            );
            setPlace({ exercise: exercises.length, set: 0 });
            setSheet(null);
          }}
        />
      )}
      {sheet === "climb" && (
        <ClimbSheet climbs={climbs} project={project} date={date} onSave={save} onClose={() => setSheet(null)} />
      )}
      {sheet === "move" && cycle && (
        <MoveSheet
          data={data}
          cycle={cycle}
          date={date}
          today={today}
          onClose={() => setSheet(null)}
          onMove={(to) => {
            save((latest) => moveDay(latest, latest.cycles[cycle.number], date, to), describeMove(data, cycle, date, to));
            setSheet(null);
            onOpenDay(to);
          }}
        />
      )}
    </NeonScreen>
  );
};

export default DayScreen;
