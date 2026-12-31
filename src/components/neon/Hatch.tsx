import { useId } from "react";
import { StyleSheet } from "react-native";
import Svg, { Defs, Line, Pattern, Rect } from "react-native-svg";

type Props = {
  color: string;
  /** Width of a line and of the gap between two. */
  line?: number;
  gap?: number;
  opacity?: number;
};

/**
 * Slanted lines that fill the parent: the mark of a missed session.
 *
 * @param props - The color and size of the lines.
 * @returns The lines.
 */
const Hatch = ({ color, line = 1.5, gap = 3, opacity = 1 }: Props) => {
  const id = `hatch${useId().replace(/\W/g, "")}`;
  const step = line + gap;
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <Pattern id={id} width={step} height={step} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <Line x1={line / 2} y1={0} x2={line / 2} y2={step} stroke={color} strokeWidth={line} />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} opacity={opacity} />
    </Svg>
  );
};

export default Hatch;
