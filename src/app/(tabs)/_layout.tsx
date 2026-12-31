import { useFonts } from "expo-font";

import AppTabs from "@/components/app-tabs";

/**
 * Layout for the tab group: Home, Expenses, Hours and Climbing.
 *
 * @returns The native tab bar, once its fonts are loaded or have failed to load.
 */
export default function TabsLayout() {
  const [isLoaded, error] = useFonts({
    "Rajdhani-Medium": require("@/assets/fonts/Rajdhani-Medium.ttf"),
    "Rajdhani-SemiBold": require("@/assets/fonts/Rajdhani-SemiBold.ttf"),
    "Rajdhani-Bold": require("@/assets/fonts/Rajdhani-Bold.ttf"),
    "Orbitron-Bold": require("@/assets/fonts/Orbitron-Bold.ttf"),
    "ShareTechMono-Regular": require("@/assets/fonts/ShareTechMono-Regular.ttf"),
  });
  if (!isLoaded && !error) return null;
  return <AppTabs />;
}
