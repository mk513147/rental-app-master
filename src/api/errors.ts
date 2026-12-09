/* Errors carry a code (not text), so the screen can show them in the chosen language
 * (src/i18n/strings.ts, `errors`). */
export class ApiError extends Error {
  constructor(readonly code: string, message?: string) {
    super(message ?? code);
  }
}

/** The error code of anything thrown by the API layer. */
export function errorCode(err: unknown): string {
  return err instanceof ApiError ? err.code : "unknown";
}

/** Calls still on their way to or from Google, so an app update can wait for them. */
let inFlight = 0;

export function trackCall<T>(promise: Promise<T>): Promise<T> {
  inFlight += 1;
  return promise.finally(() => {
    inFlight -= 1;
  });
}

/** Resolves once no call is in flight (or after `maxMs`, so an update never hangs). */
export async function whenApiIdle(maxMs = 15000): Promise<void> {
  const until = Date.now() + maxMs;
  while (inFlight > 0 && Date.now() < until) await new Promise((r) => setTimeout(r, 150));
}
