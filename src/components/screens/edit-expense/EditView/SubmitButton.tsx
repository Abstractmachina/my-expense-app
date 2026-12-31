import { useContext } from "react";

import CutButton from "@/components/neon/CutButton";
import { EditViewContext } from "./EditViewContext";

type Props = {
  className?: string;
};

/**
 * Saves the expense.
 *
 * @param props - Optional extra class names for the button.
 * @returns The button, disabled while saving.
 */
const SubmitButton = ({ className }: Props) => {
  const ctx = useContext(EditViewContext);
  return (
    <CutButton
      label={ctx?.isSaving ? "Saving…" : "Save expense"}
      onPress={() => ctx?.submit()}
      disabled={ctx?.isSaving}
      className={className}
    />
  );
};

export default SubmitButton;
