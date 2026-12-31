import { useRouter } from "expo-router";
import { View } from "react-native";

import ExpensesListController from "./components/ExpensesListController";
import PlusButton from "./components/PlusButton";

/**
 * The Expenses screen: a month by date or category, batch operations, and a button to add an expense.
 *
 * @returns The screen element.
 */
export default function ExpensesScreen() {
  const router = useRouter();

  return (
    <View className="flex-1 bg-neon-page">
      <ExpensesListController />
      <PlusButton onPress={() => router.push({ pathname: "/edit-expense" })} className="absolute bottom-5 left-5" />
    </View>
  );
}
