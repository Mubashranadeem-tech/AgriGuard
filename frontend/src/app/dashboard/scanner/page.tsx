"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, History, Info, LayoutDashboard, Loader2, ScanSearch, Search } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ImageUploader } from "@/components/ImageUploader";
import { PredictionCard } from "@/components/PredictionCard";
import { FormInput } from "@/components/FormInput";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiError, setActivePestContext } from "@/lib/api";
import type { ModelInfo, ScanRecord } from "@/lib/types";

export default function ScannerPage() {
  const { user } = useAuth();

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cropName, setCropName] = useState("");
  const [notes, setNotes] = useState("");
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanRecord | null>(null);
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  const [classSearch, setClassSearch] = useState("");
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    apiFetch<ModelInfo>("/api/model/info")
      .then(setModelInfo)
      .catch(() => {});
  }, [user]);

  const filteredClasses = useMemo(() => {
    if (!modelInfo?.class_mapping) return [];
    const q = classSearch.trim().toLowerCase();
    if (!q) return modelInfo.class_mapping;
    return modelInfo.class_mapping.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        String(c.ip102_class_id).includes(q)
    );
  }, [modelInfo, classSearch]);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Please select or drop a pest image (JPG, PNG, or WEBP) first.");
      return;
    }
    setError(null);
    setScanning(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (cropName.trim()) formData.append("crop_name", cropName.trim());
      if (notes.trim()) formData.append("notes", notes.trim());

      const scan = await apiFetch<ScanRecord>("/api/scans/predict", {
        method: "POST",
        body: formData,
      });
      setResult(scan);
      setActivePestContext({
        predicted_label: scan.predicted_label,
        confidence: scan.confidence,
        ip102_class_id: scan.ip102_class_id,
        crop_name: scan.crop_name,
        scan_id: scan.id,
      });
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Prediction request failed. Check backend and model status."
      );
    } finally {
      setScanning(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-[#F7F9F5]">
        <Navbar />
        <div className="flex flex-col lg:flex-row">
          <Sidebar />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-5xl space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-[#18222F]">
                  AI Pest Scanner
                </h1>
                <p className="mt-1 text-sm text-[#52606D]">
                  Upload a field insect photo for instant classification across 102
                  IP102 agricultural pest species using ResNet-50.
                </p>
              </div>

              {modelInfo && !modelInfo.loaded && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
                  <p className="font-semibold">Model Not Loaded</p>
                  <p className="mt-1">
                    {modelInfo.error ||
                      `Checkpoint not found at ${modelInfo.checkpoint_path}.`}
                  </p>
                </div>
              )}

              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleScan}
                  className="relative space-y-4 rounded-2xl border border-[#DDE6DC] bg-white p-6 shadow-xs lg:col-span-7"
                >
                  <ImageUploader
                    file={file}
                    previewUrl={previewUrl}
                    onFileSelect={(nextFile, nextUrl) => {
                      setFile(nextFile);
                      setPreviewUrl(nextUrl);
                      setError(null);
                    }}
                    disabled={scanning}
                  />

                  <FormInput
                    label="Associated Crop (Optional)"
                    name="crop_name"
                    value={cropName}
                    onChange={setCropName}
                    placeholder="e.g. Rice, Wheat, Maize, Cotton, Citrus"
                    disabled={scanning}
                  />

                  <FormInput
                    label="Field Observation Notes (Optional)"
                    name="notes"
                    value={notes}
                    onChange={setNotes}
                    multiline
                    rows={2}
                    placeholder="e.g. Found on lower leaves near field border"
                    disabled={scanning}
                  />

                  {error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={scanning || !file}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#2D6A4F] disabled:opacity-55"
                  >
                    {scanning ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Analyzing pest image with ResNet-50...
                      </>
                    ) : (
                      <>
                        <ScanSearch className="h-4 w-4" />
                        Identify Pest
                      </>
                    )}
                  </button>
                </form>

                <div className="space-y-4 lg:col-span-5">
                  <div className="rounded-2xl border border-[#DDE6DC] bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#143628]">
                        <Info className="h-4 w-4" />
                        IP102 Model Coverage
                      </div>
                      <span className="rounded-full bg-[#E2F0E6] px-2.5 py-0.5 text-[11px] font-semibold text-[#143628]">
                        {modelInfo ? `${modelInfo.num_classes} Classes` : "Loading..."}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#52606D]">
                      Fine-tuned PyTorch ResNet-50 trained on the 102-class IP102
                      benchmark (rice, wheat, corn, beet, alfalfa, citrus, grapevine,
                      and mango pests).
                    </p>

                    <div className="relative mt-3">
                      <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#52606D]" />
                      <input
                        type="text"
                        value={classSearch}
                        onChange={(e) => setClassSearch(e.target.value)}
                        placeholder="Search 102 supported pests..."
                        className="w-full rounded-xl border border-[#D5E0D4] bg-[#F7F9F5] py-2 pl-8 pr-3 text-xs focus:border-[#2D6A4F] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <ul className="mt-3 max-h-64 space-y-1.5 overflow-y-auto pr-1 text-xs text-[#3E4C59]">
                      {filteredClasses.length > 0 ? (
                        filteredClasses.map((item) => (
                          <li
                            key={item.output_index}
                            className="flex items-center justify-between gap-2 rounded-lg bg-[#F7F9F5] px-3 py-1.5"
                          >
                            <span className="truncate font-medium text-[#18222F]">
                              {item.name}
                            </span>
                            <span className="shrink-0 text-[11px] text-[#52606D]">
                              #{item.ip102_class_id}
                            </span>
                          </li>
                        ))
                      ) : modelInfo ? (
                        <li className="py-2 text-center text-[#52606D]">
                          No pest class matched &ldquo;{classSearch}&rdquo;.
                        </li>
                      ) : (
                        <li className="text-[#52606D]">
                          Loading supported classes...
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>

              {result && (
                <div ref={resultRef} className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C6DEC9] bg-[#ECF4EE] px-4 py-3 text-xs text-[#143628]">
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2D6A4F]" />
                      Scan saved to your history and dashboard statistics.
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href="/dashboard/history"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-3 py-1.5 font-semibold text-white hover:bg-[#2D6A4F]"
                      >
                        <History className="h-3.5 w-3.5" />
                        View Scan History
                      </Link>
                      <Link
                        href="/dashboard"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#BBD4BF] bg-white px-3 py-1.5 font-semibold text-[#143628] hover:bg-[#F7F9F5]"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5" />
                        Dashboard
                      </Link>
                    </div>
                  </div>
                  <PredictionCard scan={result} />
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
