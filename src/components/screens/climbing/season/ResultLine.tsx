import { View } from "react-native";
import Svg, { Circle, Polyline } from "react-native-svg";

import NeonText from "@/components/neon/NeonText";
import { NEON } from "@/lib/theme";
import { SeasonLine } from "@/util/climbing/season";

const HEIGHT = 34;
const TOP = 5;
const BOTTOM = 29;

type Props = { line: SeasonLine; labelWidth: number; chartWidth: number };

/**
 * One result over the cycles of a year, as a line with a point per cycle.
 *
 * @param props - The result and the widths of the columns.
 * @returns The row.
 */
const ResultLine = ({ line, labelWidth, chartWidth }: Props) => {
  const { name, value, change, values, current } = line;
  const known = values.flatMap((v, i) => (v === null ? [] : [{ v, i }]));
  const low = Math.min(...known.map(({ v }) => v));
  const high = Math.max(...known.map(({ v }) => v));
  const points = known.map(({ v, i }) => ({
    i,
    x: ((i + 0.5) * chartWidth) / values.length,
    y: high === low ? HEIGHT / 2 : BOTTOM - ((v - low) / (high - low)) * (BOTTOM - TOP),
  }));

  return (
    <View
      accessible
      accessibilityLabel={`${name}: ${value}${change && `, ${change}`}`}
      className="h-[42px] flex-row items-center border-t border-t-neon-line"
    >
      <View style={{ width: labelWidth }}>
        <NeonText numberOfLines={1} className="text-[15px] leading-[18px]">
          {name}
        </NeonText>
        <NeonText font="medium" numberOfLines={1} className="text-[15px] leading-[18px] text-neon-muted">
          <NeonText font="bold" className="text-[15px] text-neon-accent">
            {value}
          </NeonText>{" "}
          {change}
        </NeonText>
      </View>
      <Svg width={chartWidth} height={HEIGHT}>
        <Polyline points={points.map(({ x, y }) => `${x},${y}`).join(" ")} fill="none" stroke={NEON.muted} strokeWidth={1.8} />
        {points.map(({ i, x, y }) => (
          <Circle key={i} cx={x} cy={y} r={i === current ? 5 : 3} fill={i === current ? NEON.accent : NEON.text} />
        ))}
      </Svg>
    </View>
  );
};

export default ResultLine;
