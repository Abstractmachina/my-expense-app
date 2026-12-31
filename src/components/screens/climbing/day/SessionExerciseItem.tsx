import { Pressable, View } from "react-native";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";

import NeonText from "@/components/neon/NeonText";
import { SessionExercise } from "@/lib/types/climbing";
import { chunkArray } from "@/util/arrays/chunkArray";
import { SLOPER_BENCHMARKS } from "@/util/climbing/constants";
import { addSet, changeSets, formatAmount, formatPlanExercise, formatWeight, toggleSet } from "@/util/climbing/exercises";
import { cn } from "@/util/ui";
import { ExerciseCard, ExerciseRow } from "../ExerciseCard";

const SETS_PER_ROW = 5;

type Props = {
  exercise: SessionExercise;
  /** The color of the session. */
  color: string;
  hint: string;
  isOpen: boolean;
  /** Days to come only show the plan. */
  isReadOnly: boolean;
  /** The set the steppers change. */
  selectedSet: number;
  onSelectSet: (index: number) => void;
  onOpen: () => void;
  onClose: () => void;
  onChange: (change: (exercise: SessionExercise) => SessionExercise) => void;
  onRemove: () => void;
};

/**
 * One exercise of the daily log. Open, its sets can be ticked; swiped left, it shows a delete button.
 *
 * @param props - The exercise and what can be done with it.
 * @returns The exercise.
 */
const SessionExerciseItem = ({
  exercise,
  color,
  hint,
  isOpen,
  isReadOnly,
  selectedSet,
  onSelectSet,
  onOpen,
  onClose,
  onChange,
  onRemove,
}: Props) => {
  const { name, sets } = exercise;
  const selected = Math.min(selectedSet, sets.length - 1);
  const doneCount = sets.filter(({ done }) => done).length;

  function pressSet(index: number) {
    // The first tap on a ticked set only selects it, so that it can be corrected.
    if (!sets[index].done || index === selected) onChange((latest) => toggleSet(latest, index));
    onSelectSet(index);
  }

  if (isReadOnly) {
    const [{ amount, kg }] = sets;
    const summary =
      name === SLOPER_BENCHMARKS ? `1 × ${formatAmount(name, amount)}` : formatPlanExercise({ name, sets: sets.length, amount, kg });
    return <ExerciseRow name={name} summary={summary} />;
  }

  return (
    <Swipeable
      friction={1}
      overshootRight={false}
      rightThreshold={30}
      renderRightActions={() => (
        <Pressable
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={`Delete ${name} from this session`}
          className="ml-1.5 w-[82px] items-center justify-center rounded-sharp bg-neon-danger"
        >
          <NeonText font="bold" className="text-[16px] text-neon-page">
            Delete
          </NeonText>
        </Pressable>
      )}
    >
      {isOpen ? (
        <ExerciseCard
          name={name}
          hint={hint}
          setCount={sets.length}
          amount={sets[selected].amount}
          kg={sets[selected].kg}
          onClose={onClose}
          onSets={(by) => {
            if (by > 0) onChange(addSet);
            else if (sets.length > 1) onChange((latest) => ({ ...latest, sets: latest.sets.slice(0, -1) }));
            else onRemove();
          }}
          onAmount={(by) => onChange((latest) => changeSets(latest, selected, "amount", by))}
          onWeight={(by) => onChange((latest) => changeSets(latest, selected, "kg", by))}
        >
          <View className="gap-1.5 pr-0.5">
            {chunkArray(sets, SETS_PER_ROW).map((row, rowIndex) => (
              <View key={rowIndex} className="flex-row gap-1.5">
                {row.map((set, i) => {
                  const index = rowIndex * SETS_PER_ROW + i;
                  return (
                    <Pressable
                      key={index}
                      onPress={() => pressSet(index)}
                      accessibilityRole="checkbox"
                      accessibilityLabel={`Set ${index + 1}, ${formatAmount(name, set.amount)}, ${formatWeight(name, set.kg)}`}
                      accessibilityState={{ checked: set.done, selected: index === selected }}
                      className="h-12 flex-1 items-center justify-center rounded-sharp border border-neon-edge"
                      style={set.done && { backgroundColor: color, borderColor: color }}
                    >
                      <NeonText font="bold" numberOfLines={1} className={cn("text-[16px] leading-[17px]", set.done && "text-neon-page")}>
                        {formatAmount(name, set.amount)}
                      </NeonText>
                      {set.kg !== 0 && (
                        <NeonText font="medium" className={cn("text-[16px] leading-[17px]", set.done && "text-neon-page")}>
                          {formatWeight(name, set.kg).replace(" kg", "")}
                        </NeonText>
                      )}
                      {index === selected && (
                        <View pointerEvents="none" className="absolute -inset-0.5 rounded-sharp border-2 border-neon-accent" />
                      )}
                    </Pressable>
                  );
                })}
                {Array.from({ length: SETS_PER_ROW - row.length }, (_, i) => (
                  <View key={i} className="flex-1" />
                ))}
              </View>
            ))}
          </View>
        </ExerciseCard>
      ) : (
        <ExerciseRow name={name} summary={`${doneCount} of ${sets.length} sets`} onPress={onOpen} />
      )}
    </Swipeable>
  );
};

export default SessionExerciseItem;
