import { Climb, ClimbingData, Cycle, Session, SessionExercise, SessionType } from "@/lib/types/climbing";
import { DEFAULT_ROUND, TEST_EXERCISES } from "@/util/climbing/constants";
import { buildPlannedDays, createDraft } from "@/util/climbing/cycles";
import { toSessionExercise } from "@/util/climbing/exercises";
import { addDays, daysBetween } from "@/util/hours/dates";

// The sample was drawn with Monday 19 October as day 0 and Tuesday 22 December as today.
const DAY_ZERO = "2026-10-19";
const SAMPLE_TODAY = "2026-12-22";
const ROUND = DEFAULT_ROUND.length;

/** Made-up earlier cycles: first day, rounds, how many of the sessions happened, outdoor days. */
const PAST: [number, number, number, number[]][] = [
  [-289, 6, 0.9, []],
  [-228, 5, 0.95, [8, 23, 37]],
  [-176, 5, 0.85, [7, 14, 28]],
  [-110, 5, 0.7, []],
  [-58, 5, 0.95, [14, 28, 35]],
];
/** Opening tests: hang kg, pull-up kg, deadlift kg, sloper boulders sent, fitness. */
const TESTS = [
  [4, 16, 80, 0, 4], [6, 18, 84, 0, 4], [8, 20, 88, 1, 5], [7, 19, 86, 1, 3], [11, 22, 92, 1, 4], [12, 24, 95, 2, 4], [15, 26, 100, 2, 5],
];
/** Fitness by day of cycle 6 and 7. */
const FITNESS_6 = { 0: 3, 2: 4, 4: 3, 6: 3, 8: 3, 9: 4, 11: 3, 13: 4, 15: 3, 17: 2, 18: 3, 20: 2, 22: 3, 24: 2, 27: 4, 29: 4, 31: 4, 33: 5, 35: 4 };
const FITNESS_7 = { 0: 4, 2: 5, 4: 4, 5: 4, 6: 4, 8: 4, 9: 4, 11: 4, 12: 3, 13: 3, 17: 3, 18: 3, 20: 2 };
/** Dates of some of the real sends, by their place in the list. */
const SEND_DAYS: Record<number, number> = { 1: -220, 3: -205, 7: -169, 9: -162, 11: -44, 13: -30 };

/**
 * Makes up a number that is always the same for the same input.
 *
 * @param i - The input.
 * @returns 0 up to 1.
 */
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Makes the sample data of the design: seven cycles, the last one in round 3. Everything but the grades is made up.
 *
 * @param today - Today's day key. The sample moves along, so that it always looks as drawn.
 * @returns The climbing data.
 */
export function createClimbingSample(today: string): ClimbingData {
  const offset = daysBetween(SAMPLE_TODAY, today);
  const at = (day: number) => addDays(DAY_ZERO, day + offset);
  const plan = createDraft(undefined, at(0));
  const data: ClimbingData = { cycles: {}, sessions: {}, climbs: {} };

  const addSession = (day: number, type: SessionType, fitness: number | null, exercises: SessionExercise[]) => {
    const date = at(day);
    const skillDone = type === "strength" || type === "power" ? plan.skillFocus : null;
    data.sessions[date] = { date, type, exercises, fitness, comment: "", skillDone, finished: fitness !== null, removed: [] };
  };
  const train = (type: SessionType, lighterBy: number): SessionExercise[] => {
    if (type !== "strength" && type !== "power" && type !== "powerEndurance") return [];
    return plan.exercises[type].map((exercise) => {
      const kg = exercise.kg && Math.round(exercise.kg - lighterBy);
      return { name: exercise.name, sets: toSessionExercise({ ...exercise, kg }).sets.map((set) => ({ ...set, done: true })) };
    });
  };
  const addCycle = (number: number, start: number, rounds: number, base: number, fitness: Record<number, number>): Cycle => {
    const draft = { ...plan, number, start: at(start), rounds };
    for (const [key, score] of Object.entries(fitness)) {
      const day = Number(key);
      const type = DEFAULT_ROUND[day % ROUND] ?? (day === 12 ? "outdoor" : "free");
      addSession(start + day, type, score, train(type, (base - Math.floor(day / ROUND)) * 2.5));
    }
    return (data.cycles[number] = { ...draft, planned: buildPlannedDays(draft) });
  };

  PAST.forEach(([start, rounds, kept, outdoorDays], k) => {
    const fitness: Record<number, number> = {};
    for (let day = 0; day < rounds * ROUND; day++) {
      if (!DEFAULT_ROUND[day % ROUND] || noise(start + day) >= kept) continue;
      const score = Math.round(4.4 - (day / ROUND) * 0.3 + noise(day + k * 7) - 0.6);
      fitness[day] = Math.max(2, Math.min(5, score));
    }
    const cycle = addCycle(k + 1, start, rounds, 9 - k * 0.4, fitness);
    for (const day of outdoorDays) {
      addSession(start + day, "outdoor", 4, []);
      cycle.planned[at(start + day)] = "outdoor";
    }
  });
  addCycle(6, -1, 4, 7, FITNESS_6);
  const running = addCycle(7, 42, 6, 3, FITNESS_7);
  running.planned[at(76)] = "outdoor";

  TESTS.forEach(([hang, pullUp, deadlift, slopers, fitness], k) => {
    const kg = [hang, pullUp, deadlift, 0];
    const exercises = TEST_EXERCISES.map((test, i) => ({
      name: test.name,
      sets: toSessionExercise(test).sets.map((set, j) =>
        i === 3
          ? { ...set, amount: slopers, done: true }
          : { ...set, kg: kg[i] - (test.sets - 1 - j) * (i === 2 ? 5 : 3), done: true },
      ),
    }));
    addSession(daysBetween(at(0), data.cycles[k + 1].start), "test", fitness, exercises);
  });

  // Some exercises of the running cycle were skipped or cut short.
  const cutShort = (day: number, name: string, setsDone: number) => {
    const exercise = data.sessions[at(42 + day)].exercises.find((other) => other.name === name);
    exercise?.sets.forEach((set, i) => (set.done = i < setsDone));
  };
  cutShort(9, "Core", 0);
  cutShort(11, "Campus board", 0);
  cutShort(18, "Deadlift", 0);
  cutShort(18, "Core", 1);
  cutShort(17, "Circuits", 1);
  data.sessions[at(59)].comment = "Fingers sore, stopped the circuits early.";

  addSession(64, "strength", null, plan.exercises.strength.map(toSessionExercise));
  data.sessions[at(64)].skillDone = null;
  data.sessions[at(64)].exercises[0].sets.forEach((set, i) => (set.done = i < 3));

  const sends = ["6C", "6C", "6C", "6C", "6C", "6C", "7A", "7A", "7A", "7A", "7A", "7A", "7A", "7A+"];
  const climbs: Climb[] = sends.map((grade, i) => ({
    key: `send-${i + 1}`,
    name: "",
    grade,
    angle: null,
    holdType: null,
    sent: true,
    days: [{ date: i in SEND_DAYS ? at(SEND_DAYS[i]) : null, sent: true, stoppedBy: null }],
  }));
  climbs.push({
    key: "project-1",
    name: "Example project",
    grade: "7B",
    angle: "Steep",
    holdType: "Crimps",
    sent: false,
    days: [
      { date: null, sent: false, stoppedBy: "Skill" },
      { date: null, sent: false, stoppedBy: "Power" },
      { date: at(54), sent: false, stoppedBy: "Skill" },
    ],
  });
  data.climbs = Object.fromEntries(climbs.map((climb) => [climb.key, climb]));
  return data;
}
