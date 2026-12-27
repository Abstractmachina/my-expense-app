import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Toaster } from "@/components/rnr/sonner";
import { ThemedText } from "@/components/styled-components/themed-text";
import { cn } from "@/util/ui";
import DayView from "./DayView";
import WeekView from "./WeekView";

const VIEWS = ["Day", "Week"] as const;

/**
 * The Hours screen: log productive hours per day, and see them per week.
 *
 * @returns The screen element.
 */
export default function HoursScreen() {
  const [view, setView] = useState<(typeof VIEWS)[number]>("Day");
  const [now, setNow] = useState(() => new Date());

  // Tabs stay mounted, so the clock has to move for new quarter hours to unlock.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-black">
      <View className="flex-1 gap-2.5 px-5 py-4">
        <View className="flex-row items-center justify-between">
          <ThemedText
            accessibilityRole="header"
            className="text-[34px] font-bold leading-[42px] tracking-tighter text-hours-text"
          >
            Hours
          </ThemedText>
          <View className="flex-row rounded-full border border-hours-line p-0.5">
            {VIEWS.map((name) => (
              <Pressable
                key={name}
                onPress={() => setView(name)}
                accessibilityRole="tab"
                accessibilityState={{ selected: view === name }}
                className={cn("h-11 w-[68px] items-center justify-center rounded-full", view === name && "bg-hours-text")}
              >
                <ThemedText
                  type="small"
                  className={cn("font-semibold", view === name ? "text-black" : "text-hours-muted")}
                >
                  {name}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>
        {view === "Day" ? <DayView now={now} /> : <WeekView now={now} />}
      </View>
      <Toaster />
    </SafeAreaView>
  );
}
