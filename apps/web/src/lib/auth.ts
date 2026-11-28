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
}

export function saveAuth(data: LoginResponse): void {
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(USERNAME_KEY, data.username);
  localStorage.setItem(USER_KEY, JSON.stringify(data));
}

export function getAuth(): StoredAuth | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredAuth;
  } catch {
    return null;
  }
}

export function clearAuth(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(USERNAME_KEY);
}

export function isAuthenticated(): boolean {
  return Boolean(getAuth());
}

export function getRole(): UserRole | null {
  return getAuth()?.role ?? null;
}
