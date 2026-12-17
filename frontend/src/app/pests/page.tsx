"use client";

import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PestLibraryClient } from "@/components/PestLibraryClient";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiError } from "@/lib/api";
import type { PestKnowledge } from "@/lib/types";

export default function PestLibraryPage() {
  const { user } = useAuth();
  const [pests, setPests] = useState<PestKnowledge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    apiFetch<PestKnowledge[]>("/api/pests")
      .then((data) => {
        setPests(data);
        setError(null);
      })
      .catch((err) => {
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load pest knowledge records."
        );
      })
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-[#F7F9F5]">
        <Navbar />
        <div className="flex flex-col lg:flex-row">
          <Sidebar />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-6xl space-y-6">
              <div className="max-w-2xl">
                <span className="inline-block rounded-full bg-[#E2F0E6] px-3 py-1 text-xs font-semibold text-[#143628]">
                  Verified Agricultural Knowledge Base
                </span>
                <h1 className="mt-3 text-2xl font-bold text-[#18222F] sm:text-3xl">
                  Pest Information &amp; Prevention Library
                </h1>
                <p className="mt-2 text-sm text-[#52606D]">
                  Search crop pests, symptoms, damage profiles, and safe
                  prevention guidelines compiled from FAO and CABI PlantwisePlus.
                </p>
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              {loading ? (
                <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DDE6DC] bg-white p-10 text-sm text-[#52606D]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#2D6A4F]" />
                  <span>Loading pest library...</span>
                </div>
              ) : (
                <PestLibraryClient initialPests={pests} />
              )}
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
