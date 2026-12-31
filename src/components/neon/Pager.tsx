import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { View } from "react-native";

import IconButton from "./IconButton";
import NeonText from "./NeonText";

type Props = {
  title: string;
  /** What the arrows switch, e.g. "cycle". */
  unit: string;
  /** Missing at the first or last one. */
  onPrevious?: () => void;
  onNext?: () => void;
};

/**
 * A title between two arrows.
 *
 * @param props - The title and what the arrows do.
 * @returns The row.
 */
const Pager = ({ title, unit, onPrevious, onNext }: Props) => (
  <View className="-mx-3 flex-row items-center justify-between">
    <IconButton icon={ChevronLeft} label={`Previous ${unit}`} disabled={!onPrevious} onPress={() => onPrevious?.()} />
    <NeonText accessibilityLiveRegion="polite" className="text-[18px]">
      {title}
    </NeonText>
    <IconButton icon={ChevronRight} label={`Next ${unit}`} disabled={!onNext} onPress={() => onNext?.()} />
  </View>
);

export default Pager;
