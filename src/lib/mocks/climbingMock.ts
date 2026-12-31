import AsyncStorage from "@react-native-async-storage/async-storage";

import { ClimbingChange, ClimbingData } from "@/lib/types/climbing";
import { applyChange } from "@/util/climbing/changes";
import { toDateKey } from "@/util/hours/dates";
import { createClimbingSample } from "./climbingSample";

const STORAGE_KEY = "climbing_mock";

/**
 * Reads the sample data from the phone, and puts it there the first time.
 *
 * @returns The climbing data.
 */
export async function readClimbingMock(): Promise<ClimbingData> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  if (stored) return JSON.parse(stored) as ClimbingData;
  const sample = createClimbingSample(toDateKey(new Date()));
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(sample));
  return sample;
}

/**
 * Saves a change to the sample data on the phone.
 *
 * @param change - The entries to store or delete.
 * @returns Resolves once they are stored.
 */
export async function saveClimbingMock(change: ClimbingChange): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(applyChange(await readClimbingMock(), change)));
}
