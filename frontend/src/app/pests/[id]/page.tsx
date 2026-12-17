"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Loader2,
  MessageSquareText,
  ShieldAlert,
  Sprout,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiError } from "@/lib/api";
import type { PestKnowledge } from "@/lib/types";

export default function PestDetailPage() {
  const { user } = useAuth();
  const params = useParams<{ id: string }>();
  const slug = params?.id;

  const [pest, setPest] = useState<PestKnowledge | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !slug) return;
    setLoading(true);
    apiFetch<PestKnowledge>(`/api/pests/${encodeURIComponent(slug)}`)
      .then((data) => {
        setPest(data);
        setError(null);
      })
      .catch((err) => {
        setError(
          err instanceof ApiError ? err.message : "Pest record not found."
        );
      })
      .finally(() => setLoading(false));
  }, [user, slug]);

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-[#F7F9F5]">
        <Navbar />
        <div className="flex flex-col lg:flex-row">
          <Sidebar />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-4xl space-y-5">
              <Link
                href="/pests"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#143628] hover:underline"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Pest Library
              </Link>

              {loading ? (
                <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DDE6DC] bg-white p-10 text-sm text-[#52606D]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#2D6A4F]" />
                  <span>Loading pest profile...</span>
                </div>
              ) : error || !pest ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                  {error || "Pest record not found."}
                </div>
              ) : (
                <article className="space-y-6 rounded-3xl border border-[#DDE6DC] bg-white p-6 shadow-xs sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {pest.model_supported ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E2F0E6] px-3 py-1 text-xs font-semibold text-[#143628]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Supported by ResNet-50 Scanner (IP102 ID #
                          {pest.ip102_class_id})
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                          Reference Record
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/dashboard/assistant?pest=${encodeURIComponent(
                        pest.name
                      )}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2D6A4F]"
                    >
                      <MessageSquareText className="h-3.5 w-3.5" />
                      Ask AI Advisor
                    </Link>
                  </div>

                  <div>
                    <h1 className="text-3xl font-bold text-[#18222F]">
                      {pest.name}
                    </h1>
                    {pest.scientific_name && (
                      <p className="mt-1 text-sm italic text-[#52606D]">
                        {pest.scientific_name}
                        {pest.urdu_name ? ` — ${pest.urdu_name}` : ""}
                      </p>
                    )}
                    <p className="mt-4 text-sm leading-relaxed text-[#3E4C59]">
                      {pest.description}
                    </p>
                  </div>

                  {pest.urdu_summary && (
                    <div
                      dir="rtl"
                      className="rounded-2xl border border-[#DDE6DC] bg-[#ECF4EE] p-4 text-sm leading-relaxed text-[#18222F]"
                    >
                      <p className="mb-1 text-xs font-semibold text-[#143628]">
                        اردو خلاصہ
                      </p>
                      <p>{pest.urdu_summary}</p>
                    </div>
                  )}

                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="rounded-2xl bg-[#F7F9F5] p-5">
                      <h2 className="flex items-center gap-2 text-sm font-bold text-[#143628]">
                        <Sprout className="h-4 w-4" />
                        Affected Crops
                      </h2>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {pest.affected_crops.map((crop) => (
                          <span
                            key={crop}
                            className="rounded-lg border border-[#D4E4D7] bg-white px-2.5 py-1 text-xs font-medium text-[#18222F]"
                          >
                            {crop}
                          </span>
                        ))}
                      </div>
                      <h2 className="mt-5 flex items-center gap-2 text-sm font-bold text-[#143628]">
                        <ShieldAlert className="h-4 w-4 text-[#D97706]" />
                        Potential Crop Damage
                      </h2>
                      <p className="mt-2 text-xs leading-relaxed text-[#3E4C59]">
                        {pest.potential_damage}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#F7F9F5] p-5">
                      <h2 className="text-sm font-bold text-[#143628]">
                        Field Symptoms
                      </h2>
                      <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#3E4C59]">
                        {pest.symptoms.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="rounded-2xl border border-[#DDE6DC] p-5">
                      <h2 className="text-sm font-bold text-[#143628]">
                        Prevention Methods
                      </h2>
                      <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#3E4C59]">
                        {pest.prevention_methods.map((m) => (
                          <li key={m}>{m}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-2xl border border-[#DDE6DC] p-5">
                      <h2 className="text-sm font-bold text-[#143628]">
                        Safe Crop Protection Guidance
                      </h2>
                      <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#3E4C59]">
                        {pest.protection_guidance.map((g) => (
                          <li key={g}>{g}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#ECF4EE] p-4 text-xs text-[#3E4C59]">
                    <p className="flex items-center gap-1.5 font-semibold text-[#143628]">
                      <BookOpen className="h-4 w-4" />
                      Verified References
                    </p>
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      {pest.sources.map((src) => (
                        <li key={src}>{src}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              )}
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
