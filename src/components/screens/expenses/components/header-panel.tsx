import MonthPicker from "@/components/inputs/MonthPicker";
import NeonText from "@/components/neon/NeonText";
import Panel from "@/components/neon/Panel";
import { formatCurrency } from "@/util/currency/format-currency";

type Props = {
  selectedMonth: number;
  setSelectedMonth: (month: number) => void;
  selectedYear: number;
  setSelectedYear: (year: number) => void;
  /** Missing while it is not known yet. */
  monthlyTotal?: number;
};

/**
 * The month shown, with arrows to others, and its total.
 *
 * @param props - The month, its setters and the total.
 * @returns The arrows and the panel.
 */
const HeaderPanel = ({ selectedMonth, setSelectedMonth, selectedYear, setSelectedYear, monthlyTotal }: Props) => (
  <>
    <MonthPicker
      selectedMonth={selectedMonth}
      setSelectedMonth={setSelectedMonth}
      selectedYear={selectedYear}
      setSelectedYear={setSelectedYear}
    />
    <Panel hasBrackets className="py-3 pt-3">
      <NeonText font="title" numberOfLines={1} adjustsFontSizeToFit className="text-[30px] leading-[38px] tracking-[1.8px]">
        {monthlyTotal === undefined ? "–" : formatCurrency(monthlyTotal)}
      </NeonText>
      <NeonText className="text-[17px] leading-[22px] text-neon-muted">Monthly total</NeonText>
    </Panel>
  </>
);

export default HeaderPanel;
