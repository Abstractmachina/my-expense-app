import { Plus } from "lucide-react-native";
import { Pressable } from "react-native";

import { Icon } from "@/components/rnr/icon";
import { cn } from "@/util/ui";

type Props = {
  className?: string;
  onPress?: () => void;
};

/**
 * Square add button. The parent positions it with `className` (for example `absolute bottom-5 left-5`).
 *
 * @param props.className - Extra classes for positioning and layout.
 * @param props.onPress - Called when the button is tapped.
 * @returns The button element.
 */
const PlusButton = ({ className, onPress }: Props) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel="Add expense"
    className={cn("size-14 items-center justify-center rounded-sharp bg-neon-accent active:opacity-80", className)}
  >
    <Icon as={Plus} size={26} strokeWidth={2.4} className="text-neon-page" />
  </Pressable>
);

export default PlusButton;
