"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { StoredAuth, getAuth, saveAuth, clearAuth } from "@/lib/auth";
import { authApi } from "@/lib/api";
import { UserRole } from "@smartfarmer/contracts";

function getHomeForRole(role: UserRole): string {
  if (role === "operator") return "/operator";
  if (role === "officer" || role === "admin") return "/officer";
  return "/farmer/dashboard";
}

export function useAuth() {
  const [auth, setAuth] = useState<StoredAuth | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    setAuth(getAuth());
    setLoading(false);
  }, []);

  const login = useCallback(async (username: string, password: string): Promise<StoredAuth> => {
    const data = await authApi.login({ username, password });
    saveAuth(data);
    setAuth(data);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore network errors during logout
    }
    const currentRole = getAuth()?.role;
    clearAuth();
    setAuth(null);
    router.push(currentRole === "farmer" ? "/farmer/login" : "/login");
  }, [router]);

  const requireRole = useCallback(
    (role: UserRole) => {
      if (loading) return;
      if (!auth) {
        router.replace(role === "farmer" ? "/farmer/login" : "/login");
        return;
      }
      if (auth.role !== role) {
        router.replace(getHomeForRole(auth.role));
      }
    },
    [auth, loading, router]
  );

  return { auth, loading, login, logout, requireRole };
}
