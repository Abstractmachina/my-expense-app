/**
 * Where climbing data lives: sample data on the phone, until EXPO_PUBLIC_CLIMBING_SOURCE is "live".
 * It is part of the query and mutation keys, so that sample data never reaches the real database.
 */
export const CLIMBING_SOURCE: "live" | "mock" = process.env.EXPO_PUBLIC_CLIMBING_SOURCE === "live" ? "live" : "mock";
