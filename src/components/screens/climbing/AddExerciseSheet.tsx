import { useState } from "react";
import { TextInput, View } from "react-native";

import ChoiceGrid from "@/components/neon/ChoiceGrid";
import NeonButton from "@/components/neon/NeonButton";
import Sheet from "@/components/neon/Sheet";
import { NEON } from "@/lib/theme";
import { EXERCISES } from "@/util/climbing/constants";

type Props = {
  /** Exercises that are in the list already. */
  existing: string[];
  onAdd: (name: string) => void;
  onClose: () => void;
};

/**
 * A sheet to add an exercise from the library, or one of your own.
 *
 * @param props - What is there already and what adding does.
 * @returns The sheet.
 */
const AddExerciseSheet = ({ existing, onAdd, onClose }: Props) => {
  const [own, setOwn] = useState("");

  function addOwn() {
    const name = own.trim();
    // Names tell exercises apart, so the same one cannot be there twice.
    if (name && !existing.includes(name)) onAdd(name);
  }

  return (
    <Sheet title="Add exercise" onClose={onClose}>
      <ChoiceGrid
        columns={2}
        isLeftAligned
        options={Object.keys(EXERCISES).filter((name) => !existing.includes(name))}
        onChange={onAdd}
      />
      <View className="flex-row gap-2">
        <TextInput
          value={own}
          onChangeText={setOwn}
          onSubmitEditing={addOwn}
          accessibilityLabel="Your own exercise"
          placeholder="Your own exercise"
          placeholderTextColor={NEON.muted}
          className="h-12 flex-1 rounded-sharp border border-neon-accent/[0.22] px-3.5 font-neon-medium text-[18px] text-neon-text"
        />
        <NeonButton label="Add" isPrimary onPress={addOwn} className="px-5" />
      </View>
    </Sheet>
  );
};

export default AddExerciseSheet;
