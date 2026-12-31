import Pager from "@/components/neon/Pager";

type Props = {
  selectedMonth: number;
  setSelectedMonth: (month: number) => void;
  selectedYear: number;
  setSelectedYear: (year: number) => void;
};

/**
 * Steps through the months, up to the current one.
 *
 * @param props - The month, its year and their setters.
 * @returns The month between two arrows.
 */
const MonthPicker = ({
  selectedMonth,
  setSelectedMonth,
  selectedYear,
  setSelectedYear,
}: Props) => {
  const isCurrentMonth =
    selectedMonth === new Date().getMonth() &&
    selectedYear === new Date().getFullYear();

  function handleDecrease() {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  }

  function handleIncrease() {
    // if the month is the current month and the year is the current year, do nothing
    if (isCurrentMonth) {
      return;
    }
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear(selectedYear + 1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
  }

  return (
    <Pager
      title={`${months[selectedMonth]} ${selectedYear}`}
      unit="month"
      onPrevious={handleDecrease}
      onNext={isCurrentMonth ? undefined : handleIncrease}
    />
  );
};

export default MonthPicker;

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;
