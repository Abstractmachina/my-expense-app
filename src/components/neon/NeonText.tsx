import { TextProps } from "react-native";

import { ThemedText } from "@/components/styled-components/themed-text";
import { cn } from "@/util/ui";

const FONT_CLASS = {
  medium: "font-neon-medium",
  semibold: "font-neon-semibold",
  bold: "font-neon-bold",
  title: "font-neon-title uppercase",
  mono: "font-neon-mono",
};

type Props = TextProps & { font?: keyof typeof FONT_CLASS };

/**
 * Text of the Climbing screens.
 *
 * @param props - Text props and the font; semibold by default.
 * @returns The text element.
 */
const NeonText = ({ font = "semibold", className, ...rest }: Props) => (
  // Rows have fixed heights, so very large system text would be cut off.
  <ThemedText
    maxFontSizeMultiplier={1.2}
    className={cn("font-normal text-neon-text", FONT_CLASS[font], className)}
    {...rest}
  />
);

export default NeonText;
