"use client";
import { useEffect } from "react";
import { UserRole } from "@smartfarmer/contracts";
import { useAuth } from "@/hooks/useAuth";
import { Spinner } from "@/components/ui/Spinner";

interface RoleGuardProps {
  role: UserRole;
  children: React.ReactNode;
}

export function RoleGuard({ role, children }: RoleGuardProps) {
  const { auth, loading, requireRole } = useAuth();

  useEffect(() => {
    requireRole(role);
  }, [role, requireRole]);

  if (loading || !auth || auth.role !== role) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return <>{children}</>;
}
