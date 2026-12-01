import { LoginResponse, UserRole } from "@smartfarmer/contracts";

const TOKEN_KEY = "auth_token";
const USER_KEY = "auth_user";
const USERNAME_KEY = "auth_username";

export interface StoredAuth {
  token: string;
  role: UserRole;
  username: string;
  centreId?: string;
  centreName?: string;
  user?: LoginResponse["user"];
  farmer?: LoginResponse["farmer"];
}

export function saveAuth(data: LoginResponse, rememberMe = true): void {
  if (typeof window === "undefined") return;
  clearAuth();
  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem(TOKEN_KEY, data.token);
  storage.setItem(USERNAME_KEY, data.username);
  storage.setItem(USER_KEY, JSON.stringify(data));
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function getAuthUsername(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(USERNAME_KEY) || sessionStorage.getItem(USERNAME_KEY);
}

export function getAuth(): StoredAuth | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredAuth;
  } catch {
    return null;
  }
}

export function clearAuth(): void {
  if (typeof window === "undefined") return;
  [localStorage, sessionStorage].forEach((storage) => {
    storage.removeItem(TOKEN_KEY);
    storage.removeItem(USER_KEY);
    storage.removeItem(USERNAME_KEY);
  });
}

export function isAuthenticated(): boolean {
  return Boolean(getAuth());
}

export function getRole(): UserRole | null {
  return getAuth()?.role ?? null;
}
