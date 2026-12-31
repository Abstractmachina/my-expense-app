import { CLIMBING_SOURCE } from "@/lib/climbingSource";
import { readClimbingMock } from "@/lib/mocks/climbingMock";
import { payloadRequest } from "@/lib/payloadRequest";
import { ClimbingData, Cycle, PlanExercise, PlannedType } from "@/lib/types/climbing";
import { Climb as ClimbDoc, ClimbCycle, ClimbSession } from "@/payload-types";

/**
 * Turns a stored cycle into the form the screens use.
 *
 * @param doc - The Payload document.
 * @returns The cycle.
 */
export function toCycle(doc: ClimbCycle): Cycle {
  const exercises: Record<PlannedType, PlanExercise[]> = { strength: [], power: [], powerEndurance: [] };
  for (const { session, name, sets, amount, kg } of doc.exercises ?? []) exercises[session].push({ name, sets, amount, kg });
  return {
    number: doc.number,
    start: doc.start,
    rounds: doc.rounds,
    roundDays: (doc.roundDays ?? []).map(({ type }) => type ?? null),
    easyLastRound: !!doc.easyLastRound,
    skillFocus: doc.skillFocus,
    exercises,
    targets: Object.fromEntries((doc.targets ?? []).map(({ name, perRound }) => [name, perRound])),
    planned: Object.fromEntries((doc.plannedDays ?? []).map(({ date, type }) => [date, type])),
  };
}

/**
 * Loads all cycles, sessions and climbs.
 *
 * @returns The climbing data.
 * @throws If a request fails.
 */
export async function fetchClimbing(): Promise<ClimbingData> {
  if (CLIMBING_SOURCE === "mock") return readClimbingMock();

  // shortcut: loads every year at once, split by year once this gets slow (about 200 sessions a year).
  const all = "?depth=0&pagination=false";
  const [cycles, sessions, climbs] = await Promise.all([
    payloadRequest<{ docs: ClimbCycle[] }>(`climbCycles${all}`),
    payloadRequest<{ docs: ClimbSession[] }>(`climbSessions${all}`),
    payloadRequest<{ docs: ClimbDoc[] }>(`climbs${all}`),
  ]);
  return {
    cycles: Object.fromEntries(cycles.docs.map((doc) => [doc.number, toCycle(doc)])),
    sessions: Object.fromEntries(
      sessions.docs.map((doc) => [
        doc.date,
        {
          date: doc.date,
          type: doc.type ?? null,
          exercises: (doc.exercises ?? []).map(({ name, sets }) => ({
            name,
            sets: (sets ?? []).map(({ amount, kg, done }) => ({ amount, kg, done: !!done })),
          })),
          fitness: doc.fitness ?? null,
          comment: doc.comment ?? "",
          skillDone: doc.skillDone ?? null,
          finished: !!doc.finished,
          removed: (doc.removed ?? []).map(({ name }) => name),
        },
      ]),
    ),
    climbs: Object.fromEntries(
      climbs.docs.map((doc) => [
        doc.key,
        {
          key: doc.key,
          name: doc.name ?? "",
          grade: doc.grade,
          angle: doc.angle ?? null,
          holdType: doc.holdType ?? null,
          sent: !!doc.sent,
          days: (doc.days ?? []).map(({ date, sent, stoppedBy }) => ({
            date: date ?? null,
            sent: !!sent,
            stoppedBy: stoppedBy ?? null,
          })),
        },
      ]),
    ),
  };
}
