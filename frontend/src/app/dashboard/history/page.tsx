"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Eye, Loader2, MessageSquareText, Plus, Sprout, Trash2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PredictionCard } from "@/components/PredictionCard";
import { FormInput } from "@/components/FormInput";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiError, resolveImageUrl } from "@/lib/api";
import type { JournalEntry, ScanRecord } from "@/lib/types";

export default function HistoryAndJournalPage() {
  const { user } = useAuth();

  const [tab, setTab] = useState<"scans" | "journal">("scans");
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [selectedScan, setSelectedScan] = useState<ScanRecord | null>(null);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cropName, setCropName] = useState("");
  const [fieldName, setFieldName] = useState("");
  const [plantingDate, setPlantingDate] = useState("");
  const [observationDate, setObservationDate] = useState("");
  const [notes, setNotes] = useState("");
  const [linkedScanId, setLinkedScanId] = useState("");
  const [journalImage, setJournalImage] = useState<File | null>(null);
  const [savingJournal, setSavingJournal] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [scanList, journalList] = await Promise.all([
        apiFetch<ScanRecord[]>("/api/scans"),
        apiFetch<JournalEntry[]>("/api/journal"),
      ]);
      setScans(scanList);
      setJournal(journalList);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    void loadData();
    const handleRefresh = () => {
      if (document.visibilityState === "visible") {
        void loadData();
      }
    };
    window.addEventListener("focus", handleRefresh);
    window.addEventListener("pageshow", handleRefresh);
    return () => {
      window.removeEventListener("focus", handleRefresh);
      window.removeEventListener("pageshow", handleRefresh);
    };
  }, [user, loadData]);

  const handleDeleteScan = async (id: string) => {
    try {
      await apiFetch(`/api/scans/${id}`, { method: "DELETE" });
      setScans((prev) => prev.filter((s) => s.id !== id));
      if (selectedScan?.id === id) setSelectedScan(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not delete scan.");
    }
  };

  const handleCreateJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (cropName.trim().length < 1 || fieldName.trim().length < 1 || notes.trim().length < 2) {
      setError("Please fill in crop name, field name, dates, and observation notes.");
      return;
    }
    setSavingJournal(true);
    try {
      const formData = new FormData();
      formData.append("crop_name", cropName.trim());
      formData.append("field_name", fieldName.trim());
      formData.append("planting_date", plantingDate);
      formData.append("observation_date", observationDate);
      formData.append("notes", notes.trim());
      if (linkedScanId) formData.append("linked_scan_id", linkedScanId);
      if (journalImage) formData.append("image", journalImage);

      const created = await apiFetch<JournalEntry>("/api/journal", {
        method: "POST",
        body: formData,
      });
      setJournal((prev) => [created, ...prev]);
      setCropName("");
      setFieldName("");
      setPlantingDate("");
      setObservationDate("");
      setNotes("");
      setLinkedScanId("");
      setJournalImage(null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to save journal entry."
      );
    } finally {
      setSavingJournal(false);
    }
  };

  const handleDeleteJournal = async (id: string) => {
    try {
      await apiFetch(`/api/journal/${id}`, { method: "DELETE" });
      setJournal((prev) => prev.filter((j) => j.id !== id));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not delete journal entry."
      );
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-[#F7F9F5]">
        <Navbar />
        <div className="flex flex-col lg:flex-row">
          <Sidebar />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-6xl space-y-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-2xl font-bold text-[#18222F]">
                    Scan History &amp; Crop Journal
                  </h1>
                  <p className="mt-1 text-sm text-[#52606D]">
                    Review past pest scans and maintain chronological field logs.
                  </p>
                </div>

                <div className="flex rounded-xl border border-[#DDE6DC] bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setTab("scans")}
                    className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${
                      tab === "scans"
                        ? "bg-[#1B4332] text-white"
                        : "text-[#52606D] hover:text-[#143628]"
                    }`}
                  >
                    Scan History ({scans.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("journal")}
                    className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${
                      tab === "journal"
                        ? "bg-[#1B4332] text-white"
                        : "text-[#52606D] hover:text-[#143628]"
                    }`}
                  >
                    Crop Journal ({journal.length})
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              {loading ? (
                <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DDE6DC] bg-white p-8 text-sm text-[#52606D]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#2D6A4F]" />
                  <span>Loading your farm records...</span>
                </div>
              ) : tab === "scans" ? (
                <div className="space-y-6">
                  {selectedScan && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-[#143628]">
                          Selected Scan Detail
                        </h2>
                        <button
                          type="button"
                          onClick={() => setSelectedScan(null)}
                          className="text-xs font-medium text-[#52606D] hover:underline"
                        >
                          Close detail
                        </button>
                      </div>
                      <PredictionCard scan={selectedScan} />
                    </div>
                  )}

                  {scans.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#D4E4D7] bg-white p-10 text-center text-sm text-[#52606D]">
                      No pest scans recorded yet. Visit the AI Pest Scanner to
                      analyze your first image.
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {scans.map((scan) => (
                        <div
                          key={scan.id}
                          className="overflow-hidden rounded-2xl border border-[#DDE6DC] bg-white shadow-xs"
                        >
                          <div className="h-44 bg-[#ECF4EE]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={resolveImageUrl(scan.image_url)}
                              alt={scan.predicted_label}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="space-y-2 p-4">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="truncate font-bold text-[#18222F]">
                                {scan.predicted_label}
                              </h3>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                                  scan.is_uncertain
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-[#E2F0E6] text-[#143628]"
                                }`}
                              >
                                {(scan.confidence * 100).toFixed(1)}%
                              </span>
                            </div>
                            {scan.pest_info?.scientific_name && (
                              <p className="truncate text-xs italic text-[#52606D]">
                                {scan.pest_info.scientific_name}
                              </p>
                            )}
                            <p className="text-xs text-[#52606D]">
                              {new Date(scan.created_at).toLocaleString()}
                              {scan.crop_name ? ` • ${scan.crop_name}` : ""}
                            </p>
                            {scan.notes && (
                              <p className="line-clamp-2 text-xs text-[#3E4C59]">
                                {scan.notes}
                              </p>
                            )}
                            <div className="flex items-center justify-between gap-2 pt-2">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedScan(scan)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#ECF4EE] px-3 py-1.5 text-xs font-semibold text-[#143628] hover:bg-[#E2F0E6]"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Details
                                </button>
                                <Link
                                  href={`/dashboard/assistant?pest=${encodeURIComponent(
                                    scan.predicted_label
                                  )}&confidence=${encodeURIComponent(
                                    scan.confidence.toFixed(4)
                                  )}&classId=${scan.ip102_class_id}${
                                    scan.crop_name
                                      ? `&crop=${encodeURIComponent(scan.crop_name)}`
                                      : ""
                                  }`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#D4E4D7] px-2.5 py-1.5 text-xs font-semibold text-[#143628] hover:bg-[#F7F9F5]"
                                >
                                  <MessageSquareText className="h-3.5 w-3.5" />
                                  Ask AI
                                </Link>
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleDeleteScan(scan.id)}
                                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={handleCreateJournal}
                    className="space-y-4 rounded-2xl border border-[#DDE6DC] bg-white p-6 shadow-xs lg:col-span-5"
                  >
                    <h2 className="flex items-center gap-2 text-base font-bold text-[#143628]">
                      <Plus className="h-4 w-4" />
                      New Crop Journal Entry
                    </h2>
                    <FormInput
                      label="Crop Name"
                      name="crop_name"
                      value={cropName}
                      onChange={setCropName}
                      placeholder="e.g. Basmati Rice"
                      required
                    />
                    <FormInput
                      label="Farm / Field Name"
                      name="field_name"
                      value={fieldName}
                      onChange={setFieldName}
                      placeholder="e.g. North Plot B"
                      required
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <FormInput
                        label="Planting Date"
                        name="planting_date"
                        type="date"
                        value={plantingDate}
                        onChange={setPlantingDate}
                        required
                      />
                      <FormInput
                        label="Observation Date"
                        name="observation_date"
                        type="date"
                        value={observationDate}
                        onChange={setObservationDate}
                        required
                      />
                    </div>
                    <FormInput
                      label="Observation Notes"
                      name="notes"
                      value={notes}
                      onChange={setNotes}
                      multiline
                      rows={3}
                      placeholder="Growth stage, leaf condition, irrigation, or pest sighting..."
                      required
                    />

                    <div className="space-y-1.5">
                      <label className="block text-sm font-medium text-[#18222F]">
                        Link Insect Scan (Optional)
                      </label>
                      <select
                        value={linkedScanId}
                        onChange={(e) => setLinkedScanId(e.target.value)}
                        className="w-full rounded-xl border border-[#D5E0D4] bg-white px-3 py-2 text-sm focus:border-[#2D6A4F] focus:outline-none"
                      >
                        <option value="">No linked scan</option>
                        {scans.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.predicted_label} ({(s.confidence * 100).toFixed(0)}%)
                            — {new Date(s.created_at).toLocaleDateString()}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-sm font-medium text-[#18222F]">
                        Optional Field Photo
                      </label>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        onChange={(e) =>
                          setJournalImage(e.target.files?.[0] || null)
                        }
                        className="block w-full text-xs text-[#52606D] file:mr-3 file:rounded-lg file:border-0 file:bg-[#E2F0E6] file:px-3 file:py-1.5 file:font-semibold file:text-[#143628]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={savingJournal}
                      className="w-full rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-60"
                    >
                      {savingJournal ? "Saving..." : "Add Journal Entry"}
                    </button>
                  </form>

                  <div className="space-y-4 lg:col-span-7">
                    {journal.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-[#D4E4D7] bg-white p-10 text-center text-sm text-[#52606D]">
                        Your crop journal is empty. Add your first field
                        observation on the left.
                      </div>
                    ) : (
                      journal.map((entry) => (
                        <div
                          key={entry.id}
                          className="rounded-2xl border border-[#DDE6DC] bg-white p-5 shadow-xs"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#E2F0E6] px-2.5 py-0.5 text-xs font-semibold text-[#143628]">
                                  <Sprout className="h-3.5 w-3.5" />
                                  {entry.crop_name}
                                </span>
                                <span className="text-xs font-medium text-[#52606D]">
                                  {entry.field_name}
                                </span>
                              </div>
                              <p className="mt-2 flex items-center gap-2 text-xs text-[#52606D]">
                                <Calendar className="h-3.5 w-3.5" />
                                Observed: {entry.observation_date} • Planted:{" "}
                                {entry.planting_date}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleDeleteJournal(entry.id)}
                              className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                              aria-label="Delete journal entry"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <p className="mt-3 text-sm leading-relaxed text-[#3E4C59]">
                            {entry.notes}
                          </p>

                          {entry.linked_scan_label && (
                            <p className="mt-3 inline-block rounded-lg bg-[#ECF4EE] px-2.5 py-1 text-xs font-medium text-[#143628]">
                              Linked Scan: {entry.linked_scan_label}
                            </p>
                          )}

                          {entry.image_url && (
                            <div className="mt-3 overflow-hidden rounded-xl border border-[#DDE6DC]">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={resolveImageUrl(entry.image_url)}
                                alt={entry.crop_name}
                                className="max-h-48 w-full object-cover"
                              />
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
