import { PropsWithChildren } from "react";
import { View } from "react-native";

import { cn } from "@/util/ui";

type Props = PropsWithChildren<{ hasBrackets?: boolean; className?: string }>;

/**
 * The main panel of a screen.
 *
 * @param props - The content, and whether two corners are marked with brackets.
 * @returns The panel.
 */
const Panel = ({ hasBrackets, className, children }: Props) => (
  <View className={cn("border border-neon-accent/[0.22] bg-neon-panel px-4 pb-3 pt-3.5", className)}>
    {hasBrackets && (
      <>
        <View pointerEvents="none" className="absolute -left-px -top-px size-4 border-l-2 border-t-2 border-neon-accent" />
        <View pointerEvents="none" className="absolute -bottom-px -right-px size-4 border-b-2 border-r-2 border-neon-accent" />
      </>
    )}
    {children}
  </View>
);

export default Panel;
