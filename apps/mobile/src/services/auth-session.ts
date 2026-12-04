export interface MobileAuthSessionHandlers {
  refreshAccessToken: () => Promise<string | null>;
  onAuthExpired?: () => void;
}

let sessionHandlers: MobileAuthSessionHandlers | null = null;
let inFlightMobileRefresh: Promise<string | null> | null = null;

export function registerMobileAuthSessionHandlers(
  handlers: MobileAuthSessionHandlers | null,
): void {
  sessionHandlers = handlers;
}

export function hasMobileAuthSessionHandlers(): boolean {
  return sessionHandlers !== null;
}

export async function refreshMobileAccessTokenSingleFlight(): Promise<string | null> {
  if (!sessionHandlers) {
    return null;
  }
  if (!inFlightMobileRefresh) {
    inFlightMobileRefresh = sessionHandlers
      .refreshAccessToken()
      .catch((err: unknown) => {
        sessionHandlers?.onAuthExpired?.();
        throw err;
      })
      .finally(() => {
        inFlightMobileRefresh = null;
      });
  }
  return inFlightMobileRefresh;
}
