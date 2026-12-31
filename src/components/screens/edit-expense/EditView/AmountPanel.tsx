import { useContext, useState } from "react";
import { TextInput } from "react-native";

import NeonText from "@/components/neon/NeonText";
import Panel from "@/components/neon/Panel";
import { EditViewContext } from "./EditViewContext";

/**
 * Reads the amount from what is typed.
 *
 * @param text - Digits with at most one point, e.g. "12.5" or "12.".
 * @returns The amount, or null if there is no number yet.
 */
export function parseAmount(text: string): number | null {
  return /\d/.test(text) ? Number(text) : null;
}

/**
 * The amount of the expense, in euros.
 *
 * @returns The input in a panel.
 */
const AmountPanel = () => {
  const ctx = useContext(EditViewContext);
  const [inputValue, setInputValue] = useState<string>(ctx?.amount?.toString() ?? "");

  function handleChange(val: string) {
    // At most 2 decimals. Kept as text, so that "12." and "12.50" stay as typed.
    if (!/^\d*\.?\d{0,2}$/.test(val)) return;
    setInputValue(val);
    // At once, because tapping Save does not take the focus away from the input.
    ctx?.setAmount(parseAmount(val));
  }

  function handleBlur() {
    setInputValue(parseAmount(inputValue)?.toFixed(2) ?? "");
  }

  return (
    <Panel hasBrackets className="flex-row items-center gap-3 py-2 pt-2">
      <TextInput
        accessibilityLabel="Amount in euros"
        className="h-20 flex-1 bg-transparent text-right font-neon-title text-[40px] text-neon-text"
        keyboardType="decimal-pad"
        value={inputValue}
        onChangeText={handleChange}
        onBlur={handleBlur}
        autoFocus={ctx?.isNew}
      />
      <NeonText font="bold" className="text-[32px] leading-[40px] text-neon-accent">
        €
      </NeonText>
    </Panel>
  );
};

export default AmountPanel;
