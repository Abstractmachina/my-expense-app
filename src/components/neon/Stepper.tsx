import { Minus, Plus } from "lucide-react-native";
import { View } from "react-native";

import { cn } from "@/util/ui";
import IconButton from "./IconButton";
import NeonText from "./NeonText";

type Props = {
  value: string;
  /** What the buttons do, for screen readers. */
  lessLabel: string;
  moreLabel: string;
  onLess: () => void;
  onMore: () => void;
  /** Whether it sits on its own surface. */
  isFilled?: boolean;
  className?: string;
  textClassName?: string;
};

/**
 * A value between a minus and a plus button.
 *
 * @param props - The value and what the buttons do.
 * @returns The stepper.
 */
const Stepper = ({ value, lessLabel, moreLabel, onLess, onMore, isFilled, className, textClassName }: Props) => (
  <View
    className={cn("flex-row items-center justify-between rounded-sharp", isFilled && "bg-neon-option", className)}
  >
    <IconButton icon={Minus} size={18} label={lessLabel} onPress={onLess} />
    <NeonText font="bold" accessibilityLiveRegion="polite" numberOfLines={1} className={cn("text-[18px]", textClassName)}>
      {value}
    </NeonText>
    <IconButton icon={Plus} size={18} label={moreLabel} onPress={onMore} />
  </View>
);

export default Stepper;
