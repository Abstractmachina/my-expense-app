import { LucideIcon } from "lucide-react-native";
import { Pressable } from "react-native";

import NeonText from "@/components/neon/NeonText";
import { Icon } from "@/components/rnr/icon";

/** The look of a field that opens when tapped. */
export const FIELD_ROW =
  "min-h-14 w-full flex-row items-center justify-between gap-4 rounded-sharp border border-neon-accent/[0.22] bg-neon-panel px-4 active:bg-neon-option";

type ContentProps = {
  label: string;
  /** What is filled in, if anything. */
  value?: string | null;
};

/**
 * The name of a field and what is filled in.
 *
 * @param props - The name and the value.
 * @returns Both texts.
 */
export const FieldContent = ({ label, value }: ContentProps) => (
  <>
    <NeonText className="text-[18px]">{label}</NeonText>
    <NeonText font="medium" numberOfLines={1} className="flex-1 text-right text-[17px] text-neon-muted">
      {value ?? ""}
    </NeonText>
  </>
);

type Props = ContentProps & {
  onPress: () => void;
  /** Shown after the value. */
  icon?: LucideIcon;
};

/**
 * A field of the form that opens something when tapped.
 *
 * @param props - The field and what tapping does.
 * @returns The row.
 */
const FieldRow = ({ onPress, icon, ...content }: Props) => (
  <Pressable onPress={onPress} accessibilityRole="button" className={FIELD_ROW}>
    <FieldContent {...content} />
    {icon && <Icon as={icon} testID="field-icon" size={18} className="text-neon-muted" />}
  </Pressable>
);

export default FieldRow;
