import Segmented from "@/components/neon/Segmented";

const TABS = [
  { value: "date", label: "By date" },
  { value: "category", label: "By category" },
  { value: "batch", label: "Batch" },
] as const;

export type ExpensesTab = (typeof TABS)[number]["value"];

type Props = {
  selectedTab: ExpensesTab;
  onChange: (tab: ExpensesTab) => void;
};

/**
 * Switches between the lists and the batch operations.
 *
 * @param props - The selected tab and the setter.
 * @returns The switch.
 */
const TabNav = ({ selectedTab, onChange }: Props) => (
  <Segmented<ExpensesTab> options={[...TABS]} value={selectedTab} onChange={onChange} />
);

export default TabNav;
