const ACCESS_TOKEN_KEY = "auth.accessToken";

type TokenValidationState = "unknown" | "valid" | "invalid";

let cachedToken: string | null = null;
let cachedValidationState: TokenValidationState = "unknown";
let cachedValidationPromise: Promise<boolean> | null = null;

export type AuthUser = {
  username: string;
};

export type LoginResponse = {
  accessToken: string;
  tokenType: "Bearer";
  expiresAt: string;
  user: AuthUser;
};

export function getAccessToken() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setAccessToken(token: string) {
  window.localStorage.setItem(ACCESS_TOKEN_KEY, token);

  if (cachedToken !== token) {
    resetTokenValidationCache();
  }
}

export function clearAccessToken() {
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  resetTokenValidationCache();
}

export function isAuthenticated() {
  return Boolean(getAccessToken());
}

export function getTokenValidationState(token: string | null): TokenValidationState {
  if (!token || token !== cachedToken) {
    return "unknown";
  }

  return cachedValidationState;
}

export function getTokenValidationPromise(token: string | null) {
  if (!token || token !== cachedToken) {
    return null;
  }

  return cachedValidationPromise;
}

export function setTokenValidationPromise(token: string, promise: Promise<boolean>) {
  cachedToken = token;
  cachedValidationState = "unknown";
  cachedValidationPromise = promise;
}

export function setTokenValidationState(token: string, isValid: boolean) {
  cachedToken = token;
  cachedValidationState = isValid ? "valid" : "invalid";
  cachedValidationPromise = null;
}

function resetTokenValidationCache() {
  cachedToken = null;
  cachedValidationState = "unknown";
  cachedValidationPromise = null;
}
