"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Leaf, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export function ProtectedRoute({
  children,
  requireAdmin = false,
}: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace("/login");
      } else if (requireAdmin && user.role !== "admin") {
        router.replace("/dashboard");
      }
    }
  }, [loading, user, requireAdmin, router]);

  if (loading || !user || (requireAdmin && user.role !== "admin")) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F9F5] px-4">
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#DDE6DC] bg-white px-8 py-7 shadow-sm">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1B4332] text-white">
            <Leaf className="h-5 w-5" />
          </span>
          <div className="flex items-center gap-2 text-sm font-medium text-[#1F2933]">
            <Loader2 className="h-4 w-4 animate-spin text-[#2D6A4F]" />
            <span>Verifying your AgriGuard session...</span>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
