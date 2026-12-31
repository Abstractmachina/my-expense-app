import { useEffect, useState } from "react";
import { View } from "react-native";

import NeonScreen from "@/components/neon/NeonScreen";
import NeonToaster from "@/components/neon/NeonToaster";
import Segmented from "@/components/neon/Segmented";
import DayView from "./DayView";
import MonthView from "./MonthView";
import WeekView from "./WeekView";

const VIEWS = { Day: DayView, Week: WeekView, Month: MonthView };
type ViewName = keyof typeof VIEWS;
const VIEW_OPTIONS = (Object.keys(VIEWS) as ViewName[]).map((name) => ({ value: name, label: name }));

/**
 * The Hours screen: log productive hours per day, and see them per week or month.
 *
 * @returns The screen element.
 */
export default function HoursScreen() {
  const [view, setView] = useState<ViewName>("Day");
  const ActiveView = VIEWS[view];
  const [now, setNow] = useState(() => new Date());

  // Tabs stay mounted, so the clock has to move for new quarter hours to unlock.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <NeonScreen
        title="Hours"
        isScrollable={false}
        actions={
          <View className="w-[192px]">
            <Segmented options={VIEW_OPTIONS} value={view} onChange={setView} />
          </View>
        }
      >
        <ActiveView now={now} />
      </NeonScreen>
      <NeonToaster />
    </>
  );
}
