import { Climb, ClimbingData } from "@/lib/types/climbing";
import { GRADES, PYRAMID, STOPPERS } from "./constants";

const HOW_MANY_STOPPERS = 3;

/**
 * Finds the hardest sent grade.
 *
 * @param climbs - The climbs to look at.
 * @returns Its place in GRADES, or -1 without a send.
 */
export function getTopGrade(climbs: Climb[]): number {
  return Math.max(-1, ...climbs.filter((climb) => climb.sent).map((climb) => GRADES.indexOf(climb.grade)));
}

/**
 * Says how far the goal is.
 *
 * @param climbs - All climbs.
 * @returns E.g. "now 7A+", "sent" or "no sends yet".
 */
export function describeProgress(climbs: Climb[]): string {
  const top = getTopGrade(climbs);
  if (top < 0) return "no sends yet";
  return top === GRADES.length - 1 ? "sent" : `now ${GRADES[top]}`;
}

/**
 * Counts the sends of a grade.
 *
 * @param climbs - All climbs.
 * @param grade - The grade.
 * @returns The number of sent climbs.
 */
export function countSends(climbs: Climb[], grade: string): number {
  return climbs.filter((climb) => climb.sent && climb.grade === grade).length;
}

/**
 * Names the kind of a climb.
 *
 * @param climb - The climb.
 * @returns E.g. "steep crimps", or an empty string if it was not noted.
 */
export function describeKind({ angle, holdType }: Climb): string {
  return [angle, holdType].filter(Boolean).join(" ").toLowerCase();
}

/**
 * Says what to climb next.
 *
 * @param climbs - All climbs.
 * @returns One or two sentences.
 */
export function describeNextStep(climbs: Climb[]): string {
  const top = getTopGrade(climbs);
  if (top === GRADES.length - 1) return "8A sent. Time for a new goal.";

  const missing = top < 0 ? 0 : Math.max(0, PYRAMID[top].needed - countSends(climbs, GRADES[top]));
  const next = `Next: ${missing ? `${missing} more ${GRADES[top]} and a first ` : "a first "}${GRADES[top + 1]}.`;

  const hardKinds = climbs
    .filter((climb) => climb.sent && GRADES.indexOf(climb.grade) >= top - 1 && climb.angle && climb.holdType)
    .map(describeKind);
  if (hardKinds.length > 2 && new Set(hardKinds).size === 1) {
    return `${next} Your hard sends are all ${hardKinds[0]}, so try something else too.`;
  }

  // The grade below the top with the smallest share of its boxes filled.
  const share = ({ grade, needed }: (typeof PYRAMID)[number]) => countSends(climbs, grade) / needed;
  const [thinnest] = PYRAMID.slice(0, Math.max(0, top))
    .filter((step) => share(step) < 1)
    .sort((a, b) => share(a) - share(b));
  if (!thinnest) return next;
  return `${next} Thinnest below: ${thinnest.grade}, ${countSends(climbs, thinnest.grade)} of ${thinnest.needed}.`;
}

/**
 * Sums up a project in one line.
 *
 * @param climb - The project.
 * @returns E.g. "3 days, steep crimps, last stopped by skill".
 */
export function describeProject(climb: Climb): string {
  const stopper = climb.days.findLast((day) => day.stoppedBy)?.stoppedBy;
  return [
    `${climb.days.length} ${climb.days.length === 1 ? "day" : "days"}`,
    describeKind(climb),
    stopper && `last stopped by ${stopper.toLowerCase()}`,
  ]
    .filter(Boolean)
    .join(", ");
}

/**
 * Counts what stops sends outside.
 *
 * @param climbs - All climbs.
 * @returns The three most common reasons, most common first.
 */
export function getTopStoppers(climbs: Climb[]): { name: string; count: number }[] {
  const days = climbs.flatMap((climb) => climb.days);
  return STOPPERS.map((name) => ({ name, count: days.filter((day) => day.stoppedBy === name).length }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, HOW_MANY_STOPPERS);
}

/**
 * Lists the outdoor days: every date with a finished outdoor session or a logged climb, each counted once.
 *
 * @param data - The climbing data.
 * @returns The days in order.
 */
export function getOutdoorDays(data: ClimbingData): string[] {
  const sessions = Object.values(data.sessions).filter((session) => session.finished && session.type === "outdoor");
  const climbed = Object.values(data.climbs).flatMap((climb) => climb.days.flatMap(({ date }) => date ?? []));
  return [...new Set([...sessions.map((session) => session.date), ...climbed])].sort();
}
