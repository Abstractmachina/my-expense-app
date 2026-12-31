import NeonText from "@/components/neon/NeonText";
import Pager from "@/components/neon/Pager";
import Panel from "@/components/neon/Panel";

type Props = {
  title: string;
  total: string;
  note: string;
  /** What the arrows step through, for their screen reader labels. */
  period: "week" | "month";
  /** Whether this is the running period, which has no next one yet. */
  isCurrent: boolean;
  /** Called with -1 for the previous period and 1 for the next. */
  onStep: (offset: number) => void;
};

/**
 * The top of the week and month views: arrows to other periods and a panel with the total.
 *
 * @param props - The texts to show and the step handler.
 * @returns The arrows and the panel.
 */
const SummaryCard = ({ title, total, note, period, isCurrent, onStep }: Props) => (
  <>
    <Pager
      title={title}
      unit={period}
      onPrevious={() => onStep(-1)}
      onNext={isCurrent ? undefined : () => onStep(1)}
    />
    <Panel hasBrackets className="py-3 pt-3">
      <NeonText font="title" className="text-[30px] leading-[38px] tracking-[1.8px]">
        {total}
      </NeonText>
      <NeonText className="text-[17px] leading-[22px] text-neon-muted">{note}</NeonText>
    </Panel>
  </>
);

export default SummaryCard;
