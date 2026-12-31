import { useEffect, useState } from "react";

import { toDateKey } from "@/util/hours/dates";

/**
 * Follows the current day. Tabs stay mounted, so it has to change at midnight by itself.
 *
 * @returns Today's local day key.
 */
export function useToday(): string {
  const [today, setToday] = useState(() => toDateKey(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setToday(toDateKey(new Date())), 30_000);
    return () => clearInterval(timer);
  }, []);
  return today;
}
