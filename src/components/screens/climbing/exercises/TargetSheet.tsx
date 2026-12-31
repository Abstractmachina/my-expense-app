import NeonText from "@/components/neon/NeonText";
import Sheet from "@/components/neon/Sheet";
import Stepper from "@/components/neon/Stepper";
import { Cycle } from "@/lib/types/climbing";
import { countPlanned, getTarget, SKILL_ROW } from "@/util/climbing/table";

type Props = {
  cycle: Cycle;
  name: string;
  onChange: (target: number) => void;
  onClose: () => void;
};

/**
 * A sheet to change how often an exercise is meant to come up in a round.
 *
 * @param props - The exercise and what changing does.
 * @returns The sheet.
 */
const TargetSheet = ({ cycle, name, onChange, onClose }: Props) => {
  const target = getTarget(cycle, name);
  const planned = countPlanned(cycle, name);
  const length = cycle.roundDays.length;
  return (
    <Sheet title={name === SKILL_ROW ? `Skill: ${cycle.skillFocus.toLowerCase()}` : name} onClose={onClose}>
      <Stepper
        isFilled
        className="py-1"
        textClassName="text-[20px]"
        value={target ? `${target}× a round` : "No target"}
        lessLabel="Once less a round"
        moreLabel="Once more a round"
        onLess={() => onChange(Math.max(0, target - 1))}
        onMore={() => onChange(Math.min(length, target + 1))}
      />
      <NeonText font="medium" className="text-[16px] leading-[21px] text-neon-muted">
        {`One round is ${length} days in this cycle. Your plan has this ${planned}× a round`}
        {planned < target ? ", so add it to another session to reach the target." : "."}
      </NeonText>
    </Sheet>
  );
};

export default TargetSheet;
