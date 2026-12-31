import { View } from "react-native";

import NeonText from "@/components/neon/NeonText";
import Panel from "@/components/neon/Panel";
import { Expense } from "@/payload-types";
import { formatCurrency } from "@/util/currency/format-currency";
import { formatDateTime } from "@/util/formatDateTime";
import { getTotal } from "@/util/math/getTotal";
import { getCategoryColor, getCategoryLabel } from "./CATEGORY_COLORS";

type Props = {
  expenses: Map<string, Map<string, Expense[]>>;
};

/**
 * Adds up expenses.
 *
 * @param expenses - The expenses.
 * @returns The sum of their amounts.
 */
const sumOf = (expenses: Expense[]): number => getTotal(expenses.map(({ amount }) => amount || 0));

/**
 * The expenses of a month by category, and by tag within each.
 *
 * @param props - The expenses by category and tag.
 * @returns A panel per category.
 */
const CategoryTable = ({ expenses }: Props) => (
  <View className="gap-2.5">
    {Array.from(expenses).map(([category, tags]) => (
      <Panel key={category} className="gap-2">
        <View className="flex-row items-center gap-3">
          <View className="size-3 rounded-[1px]" style={{ backgroundColor: getCategoryColor(category) }} />
          <NeonText accessibilityRole="header" font="bold" numberOfLines={1} className="flex-1 text-[18px]">
            {getCategoryLabel(category)}
          </NeonText>
          <NeonText font="mono" className="text-[17px]">
            {formatCurrency(sumOf(Array.from(tags.values()).flat()))}
          </NeonText>
        </View>
        {Array.from(tags).map(([tag, tagged]) => (
          <View key={tag} className="border-t border-neon-empty pt-1.5">
            <View className="flex-row items-center gap-3">
              <NeonText numberOfLines={1} className="flex-1 text-[17px]">
                {tag}
              </NeonText>
              <NeonText font="mono" className="text-[15px]">
                {formatCurrency(sumOf(tagged))}
              </NeonText>
            </View>
            {tagged.map(({ id, date, comment, amount }, index) => (
              <View key={id ?? index} className="flex-row items-center gap-3">
                <NeonText font="medium" className="text-[15px] text-neon-muted">
                  {formatDateTime(date)}
                </NeonText>
                <NeonText font="medium" numberOfLines={1} className="flex-1 text-[15px] text-neon-muted">
                  {comment}
                </NeonText>
                <NeonText font="mono" className="text-[14px] text-neon-muted">
                  {formatCurrency(amount || 0, { noSymbol: true })}
                </NeonText>
              </View>
            ))}
          </View>
        ))}
      </Panel>
    ))}
  </View>
);

export default CategoryTable;
