import * as SecureStore from "expo-secure-store";

const TIMEOUT_MS = 30_000;

/** The backend answered, but not with success. */
export class PayloadError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/**
 * Sends a request to Payload with the stored API key.
 *
 * @param path - The path after "/api/", with its query string.
 * @param method - The HTTP method.
 * @param body - The data to send as JSON, if any.
 * @returns The parsed response. The caller states its type; it is not checked.
 * @throws {PayloadError} If the backend responds with a non-OK status.
 * @throws {Error} If there is no response within 30 seconds, or no connection.
 */
export async function payloadRequest<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const apiKey = await SecureStore.getItemAsync("backend_api_key");

  // Without a limit, one hanging save would block all saves queued behind it.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `users API-Key ${apiKey}`,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new PayloadError(`The server answered ${res.status} ${res.statusText}`.trim(), res.status);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}
