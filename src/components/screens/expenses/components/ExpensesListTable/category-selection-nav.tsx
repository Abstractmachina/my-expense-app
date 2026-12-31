import { ScrollView, View } from "react-native";

import NeonText from "@/components/neon/NeonText";
import { expenseCategoriesArray } from "@/lib/types/expenseCategories";
import { getCategoryColor } from "./CATEGORY_COLORS";

/**
 * The key of the category bar: which color is which category.
 *
 * @returns The names with their colors, scrolling sideways.
 */
const CategorySelectionNav = () => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    className="-mx-5 grow-0"
    contentContainerClassName="items-center gap-4 px-5"
  >
    {expenseCategoriesArray.map(({ value, label }) => (
      <View key={value} className="flex-row items-center gap-1.5">
        <View className="size-2.5 rounded-[1px]" style={{ backgroundColor: getCategoryColor(value) }} />
        <NeonText font="medium" className="text-[15px] text-neon-muted">
          {label}
        </NeonText>
      </View>
    ))}
  </ScrollView>
);

export default CategorySelectionNav;
