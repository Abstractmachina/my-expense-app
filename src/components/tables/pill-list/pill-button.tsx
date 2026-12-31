import { Pressable } from "react-native";
import NeonText from "@/components/neon/NeonText";
import { cn } from "@/util/ui";
import { PropsWithChildren } from "react";

type Props = {
  isActive?: boolean;
  onPress?: () => void;
  className?: string;
};

const PillButton = ({ onPress, isActive, className , children}: Props & PropsWithChildren) => {
  return (
    <Pressable
      className={cn(
        "h-11 grow items-center justify-center rounded-sharp bg-neon-option px-3.5 active:opacity-60",
        isActive && "bg-neon-accent/[0.16]",
        className,
      )}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{
        selected: isActive,
      }}
    >
      <NeonText numberOfLines={1} className={cn("text-[17px]", isActive && "text-neon-accent")}>
        {children}
      </NeonText>
    </Pressable>
  );
};

export default PillButton;
