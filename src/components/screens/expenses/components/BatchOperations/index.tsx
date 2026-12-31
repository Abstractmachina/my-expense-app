import { View } from "react-native";

import NeonText from "@/components/neon/NeonText";
import ChangeCategoryForm from "./ChangeCategoryForm";

/**
 * Changes to many expenses at once.
 *
 * @returns The forms.
 */
const BatchOperationsPanel = () => (
  <View className="gap-3">
    <NeonText accessibilityRole="header" className="text-[20px]">
      Change category
    </NeonText>
    <ChangeCategoryForm />
  </View>
);

export default BatchOperationsPanel;
