import { useState } from "react";
import { TextInput, View } from "react-native";

import ChoiceGrid from "@/components/neon/ChoiceGrid";
import NeonButton from "@/components/neon/NeonButton";
import NeonText from "@/components/neon/NeonText";
import Sheet from "@/components/neon/Sheet";
import { NEON } from "@/lib/theme";
import { Climb, ClimbingChange, ClimbingData } from "@/lib/types/climbing";
import { getTopGrade } from "@/util/climbing/climbs";
import { ANGLES, GRADES, HOLD_TYPES, STOPPERS } from "@/util/climbing/constants";

const RESULTS = ["Sent", "Not yet"];

type Props = {
  climbs: Climb[];
  /** The project that was tried again. Missing for a new climb. */
  project?: Climb;
  /** The day it was climbed on. */
  date: string;
  onSave: (makeChange: (data: ClimbingData) => ClimbingChange, message: string) => void;
  onClose: () => void;
};

/**
 * A sheet to log an outdoor climb, or another day on a project.
 *
 * @param props - The project, the day and what saving does.
 * @returns The sheet.
 */
const ClimbSheet = ({ climbs, project, date, onSave, onClose }: Props) => {
  const [name, setName] = useState("");
  const [grade, setGrade] = useState(project?.grade ?? GRADES[Math.min(getTopGrade(climbs) + 1, GRADES.length - 1)]);
  const [angle, setAngle] = useState(ANGLES[0]);
  const [holdType, setHoldType] = useState(HOLD_TYPES[0]);
  const [sent, setSent] = useState(!project);
  const [stoppedBy, setStoppedBy] = useState<string | null>(null);

  function handleSave() {
    const day = { date, sent, stoppedBy: sent ? null : stoppedBy };
    const title = project?.name || name.trim() || `Unnamed ${grade}`;
    const key = project?.key ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    onSave(
      ({ climbs: latest }) => {
        const known = latest[key];
        const climb: Climb = known
          ? { ...known, sent, days: [...known.days, day] }
          : { key, name: title, grade, angle, holdType, sent, days: [day] };
        return { climbs: { [key]: climb } };
      },
      sent ? `Sent ${title}` : `Logged a day on ${title}`,
    );
    onClose();
  }

  return (
    <Sheet title={project ? `Log a day on ${project.name}` : "Log a climb"} onClose={onClose}>
      {!project && (
        <>
          <TextInput
            value={name}
            onChangeText={setName}
            accessibilityLabel="Name of the boulder"
            placeholder="Name of the boulder"
            placeholderTextColor={NEON.muted}
            className="h-12 rounded-sharp border border-neon-accent/[0.22] bg-neon-control px-3.5 font-neon-medium text-[18px] text-neon-text"
          />
          <ChoiceGrid columns={5} options={GRADES} value={grade} onChange={setGrade} />
          <ChoiceGrid columns={3} options={ANGLES} value={angle} onChange={setAngle} />
          <ChoiceGrid columns={4} options={HOLD_TYPES} value={holdType} onChange={setHoldType} />
        </>
      )}
      <ChoiceGrid
        columns={2}
        options={RESULTS}
        value={sent ? RESULTS[0] : RESULTS[1]}
        onChange={(result) => setSent(result === RESULTS[0])}
      />
      {!sent && (
        <View className="gap-1.5">
          <NeonText className="text-[16px] text-neon-muted">What stopped you?</NeonText>
          <ChoiceGrid
            columns={3}
            options={STOPPERS}
            value={stoppedBy}
            onChange={(reason) => setStoppedBy(reason === stoppedBy ? null : reason)}
          />
        </View>
      )}
      <NeonButton label="Save" isPrimary onPress={handleSave} />
    </Sheet>
  );
};

export default ClimbSheet;
