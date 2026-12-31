import DatePicker from "@/components/inputs/DatePicker";
import { useContext, useMemo, useState } from "react";
import { EditViewContext } from "./EditViewContext";
import FieldRow from "./FieldRow";

type Props = {};

const DatePanel = (props: Props) => {
  const ctx = useContext(EditViewContext);
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  function handleOnDateChange(date: Date | null) {
    ctx?.setSelectedDate(date);
  }

  const processedDate = useMemo<Date | null>(() => {
    return ctx?.selectedDate ? new Date(ctx.selectedDate) : null;
  }, [ctx?.selectedDate]);

  return (
    <>
      <FieldRow label="Date" value={processedDate?.toLocaleDateString()} onPress={() => setIsPickerOpen(true)} />
      <DatePicker
        value={ctx?.selectedDate}
        onChange={handleOnDateChange}
        open={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
      />
    </>
  );
};

export default DatePanel;
