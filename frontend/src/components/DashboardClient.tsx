"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CloudSun,
  History,
  MessageSquareText,
  ScanSearch,
  Sprout,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";
import { StatCard } from "@/components/StatCard";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiError, resolveImageUrl } from "@/lib/api";
import type { JournalEntry, ModelInfo, ScanRecord } from "@/lib/types";

export function DashboardClient() {
  const { user } = useAuth();

  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    try {
      const [s, j, m] = await Promise.all([
        apiFetch<ScanRecord[]>("/api/scans"),
        apiFetch<JournalEntry[]>("/api/journal"),
        apiFetch<ModelInfo>("/api/model/info"),
      ]);
      setScans(s);
      setJournal(j);
      setModelInfo(m);
      setLoadError(null);
    } catch (err) {
      setLoadError(
        err instanceof ApiError
          ? err.message
          : "Could not refresh live dashboard data from the server."
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    void loadDashboard();
    const handleRefresh = () => {
      if (document.visibilityState === "visible") {
        void loadDashboard();
      }
    };
    window.addEventListener("focus", handleRefresh);
    window.addEventListener("pageshow", handleRefresh);
    document.addEventListener("visibilitychange", handleRefresh);
    return () => {
      window.removeEventListener("focus", handleRefresh);
      window.removeEventListener("pageshow", handleRefresh);
      document.removeEventListener("visibilitychange", handleRefresh);
    };
  }, [user, loadDashboard]);

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-[#F7F9F5]">
        <Navbar />
        <div className="flex flex-col lg:flex-row">
          <Sidebar />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-6xl space-y-6">
              {/* Welcome Card */}
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DDE6DC] bg-white p-6 shadow-xs sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#52606D]">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#ECF4EE] px-2.5 py-0.5 text-[#143628]">
                      <MapPin className="h-3 w-3" />
                      {user?.location}
                    </span>
                    {user?.farm_name && (
                      <span className="rounded-lg bg-[#F7F9F5] px-2.5 py-0.5 text-[#3E4C59]">
                        {user.farm_name}
                      </span>
                    )}
                  </div>
                  <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#143628] sm:text-3xl">
                    Welcome back, {user?.full_name}
                  </h1>
                  <p className="mt-1 text-sm text-[#52606D]">
                    Upload a pest photo for{" "}
                    {modelInfo ? `${modelInfo.num_classes}-class ` : ""}ResNet-50
                    classification or ask the farm advisor.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <Link
                    href="/dashboard/scanner"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#2D6A4F]"
                  >
                    <ScanSearch className="h-4 w-4" />
                    Scan Pest
                  </Link>
                  <Link
                    href="/dashboard/assistant"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#D4E4D7] bg-[#F7F9F5] px-4 py-2.5 text-sm font-semibold text-[#143628] transition-colors hover:bg-[#ECF4EE]"
                  >
                    <MessageSquareText className="h-4 w-4" />
                    Ask Advisor
                  </Link>
                </div>
              </div>

              {loadError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                  {loadError}
                </div>
              )}

              {/* KPI Stats */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  title="My Pest Scans"
                  value={loading || loadError ? "—" : scans.length}
                  subtitle={
                    scans.length > 0
                      ? `Latest: ${scans[0].predicted_label}`
                      : "Saved field analyses"
                  }
                  icon={ScanSearch}
                />
                <StatCard
                  title="Journal Entries"
                  value={loading || loadError ? "—" : journal.length}
                  subtitle={
                    journal.length > 0
                      ? `Latest: ${journal[0].crop_name}`
                      : "Crop observations"
                  }
                  icon={Sprout}
                />
                <StatCard
                  title="Vision Model"
                  value={
                    loading
                      ? "Checking..."
                      : modelInfo?.loaded
                      ? "Online"
                      : "Offline"
                  }
                  subtitle={
                    modelInfo
                      ? `${modelInfo.architecture} (${modelInfo.num_classes} IP102 classes)`
                      : "Connecting to model service..."
                  }
                  icon={BookOpen}
                  accent={modelInfo?.loaded ? "green" : "amber"}
                />
                <StatCard
                  title="Weather Region"
                  value={user?.location || "—"}
                  subtitle="Live 7-day forecast ready"
                  icon={CloudSun}
                  accent="slate"
                />
              </div>

              {/* Quick Actions */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    href: "/dashboard/scanner",
                    title: "AI Pest Scanner",
                    desc: modelInfo
                      ? `Upload a field photo for ${modelInfo.num_classes}-class ResNet-50 identification.`
                      : "Upload a field photo for ResNet-50 pest identification.",
                    icon: ScanSearch,
                  },
                  {
                    href: "/dashboard/assistant",
                    title: "AI Farming Advisor",
                    desc: "Ask any pest, treatment, or crop question in English or Urdu.",
                    icon: MessageSquareText,
                  },
                  {
                    href: "/dashboard/weather",
                    title: "Weather Advisory",
                    desc: "Live spray timing notes and 7-day Open-Meteo forecast.",
                    icon: CloudSun,
                  },
                  {
                    href: "/dashboard/history",
                    title: "History & Journal",
                    desc: "Review saved scans and maintain chronological crop logs.",
                    icon: History,
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <Link
                      key={card.href}
                      href={card.href}
                      className="group rounded-2xl border border-[#DDE6DC] bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-[#40916C] hover:shadow-xs"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECF4EE] text-[#143628] transition-colors group-hover:bg-[#1B4332] group-hover:text-white">
                        <Icon className="h-5 w-5" />
                      </span>
                      <h2 className="mt-3.5 flex items-center justify-between text-sm font-bold text-[#18222F]">
                        <span>{card.title}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#52606D] transition-transform group-hover:translate-x-0.5" />
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-[#52606D]">
                        {card.desc}
                      </p>
                    </Link>
                  );
                })}
              </div>

              {/* Recent Scans */}
              <div className="rounded-2xl border border-[#DDE6DC] bg-white p-6 shadow-xs">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#18222F]">
                    Recent Pest Scans
                  </h2>
                  <Link
                    href="/dashboard/history"
                    className="text-xs font-semibold text-[#1B4332] hover:underline"
                  >
                    View All
                  </Link>
                </div>

                {loading ? (
                  <p className="mt-4 text-sm text-[#52606D]">
                    Loading recent scans...
                  </p>
                ) : scans.length === 0 ? (
                  <p className="mt-4 text-sm text-[#52606D]">
                    No scans yet. Upload an insect image in the AI Pest Scanner to
                    get started.
                  </p>
                ) : (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {scans.slice(0, 6).map((scan) => (
                      <Link
                        key={scan.id}
                        href="/dashboard/history"
                        className="flex items-center gap-3 rounded-xl border border-[#DDE6DC] bg-[#F7F9F5] p-3 transition-colors hover:border-[#40916C] hover:bg-white"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resolveImageUrl(scan.image_url)}
                          alt={scan.predicted_label}
                          className="h-14 w-14 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#18222F]">
                            {scan.predicted_label}
                          </p>
                          <p className="truncate text-xs text-[#52606D]">
                            {(scan.confidence * 100).toFixed(1)}% confidence
                            {scan.crop_name ? ` • ${scan.crop_name}` : ""}
                          </p>
                          <p className="text-[11px] text-[#52606D]/80">
                            {new Date(scan.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
