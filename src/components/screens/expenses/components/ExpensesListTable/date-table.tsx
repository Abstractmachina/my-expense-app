import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";

import NeonText from "@/components/neon/NeonText";
import { Expense } from "@/payload-types";
import { formatCurrency } from "@/util/currency/format-currency";
import { isEqualToformattedDates } from "@/util/formatDateTime";
import { getTotal } from "@/util/math/getTotal";
import { getCategoryColor, getCategoryLabel } from "./CATEGORY_COLORS";

type Props = {
  expensesByDate?: Map<string, Expense[]>;
};

/**
 * The expenses of a month, day by day. Tapping one opens it.
 *
 * @param props - The expenses by day, as "dd/mm/yy".
 * @returns The list.
 */
const DateTable = ({ expensesByDate }: Props) => {
  const router = useRouter();
  if (!expensesByDate) return null;

  return (
    <View className="gap-3">
      {Array.from(expensesByDate).map(([key, expenses]) => {
        // Keys are "dd/mm/yy"; the label shows "dd.mm".
        const dayMonth = key.split("/").slice(0, 2).join(".");
        const isToday = isEqualToformattedDates(new Date().toISOString(), key);
        return (
          <View key={key}>
            <View className="h-9 flex-row items-center justify-between border-b border-neon-accent/[0.22]">
              <NeonText accessibilityRole="header" className={isToday ? "text-[17px] text-neon-accent" : "text-[17px]"}>
                {isToday ? `Today ${dayMonth}` : dayMonth}
              </NeonText>
              <NeonText font="mono" className="text-[15px] text-neon-muted">
                {formatCurrency(getTotal(expenses.map(({ amount }) => amount || 0)))}
              </NeonText>
            </View>
            {expenses.map(({ id, category, tag, amount, comment }, index) => (
              <Pressable
                key={id ?? index}
                onPress={() => router.push({ pathname: "/edit-expense", params: { id: String(id) } })}
                accessibilityRole="button"
                className="min-h-[46px] flex-row items-center gap-3 border-b border-neon-line active:bg-neon-panel"
              >
                <View className="size-3 rounded-[1px]" style={{ backgroundColor: getCategoryColor(category) }} />
                <View className="flex-1 py-1">
                  <NeonText numberOfLines={1} className="text-[18px] leading-[22px]">
                    {(typeof tag === "object" && tag?.name) || getCategoryLabel(category)}
                  </NeonText>
                  {!!comment && (
                    <NeonText font="medium" numberOfLines={1} className="text-[15px] leading-[18px] text-neon-muted">
                      {comment}
                    </NeonText>
                  )}
                </View>
                <NeonText font="mono" className="text-[17px]">
                  {formatCurrency(amount || 0, { noSymbol: true })}
                </NeonText>
              </Pressable>
            ))}
          </View>
        );
      })}
    </View>
  );
};

export default DateTable;
