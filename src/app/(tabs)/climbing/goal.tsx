import { useRouter } from "expo-router";

import GoalScreen from "@/components/screens/climbing/goal";

/**
 * The outdoor goal.
 *
 * @returns The goal screen.
 */
export default function GoalRoute() {
  const router = useRouter();
  return <GoalScreen onBack={() => router.dismissTo("/climbing")} />;
}
