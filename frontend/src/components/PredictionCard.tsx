import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  MessageSquareText,
  Sprout,
} from "lucide-react";
import { resolveImageUrl } from "@/lib/api";
import type { ScanRecord } from "@/lib/types";

interface PredictionCardProps {
  scan: ScanRecord;
}

export function PredictionCard({ scan }: PredictionCardProps) {
  const confidencePct = Math.round(scan.confidence * 1000) / 10;
  const pest = scan.pest_info;

  const advisorHref = `/dashboard/assistant?pest=${encodeURIComponent(
    scan.predicted_label
  )}&confidence=${encodeURIComponent(
    scan.confidence.toFixed(4)
  )}&classId=${scan.ip102_class_id}${
    scan.crop_name ? `&crop=${encodeURIComponent(scan.crop_name)}` : ""
  }`;

  return (
    <div className="space-y-5 rounded-3xl border border-[#DDE6DC] bg-white p-6 shadow-xs">
      {/* Top Banner */}
      <div className="flex flex-col gap-5 md:flex-row">
        <div className="w-full shrink-0 overflow-hidden rounded-2xl border border-[#DDE6DC] bg-[#ECF4EE] md:w-56">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolveImageUrl(scan.image_url)}
            alt={scan.predicted_label}
            className="h-52 w-full object-cover"
          />
        </div>

        <div className="flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {scan.is_uncertain ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                <AlertTriangle className="h-3.5 w-3.5" />
                Low Confidence: Verify with Advisor
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E2F0E6] px-3 py-1 text-xs font-semibold text-[#143628]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                IP102 Class #{scan.ip102_class_id} Match
              </span>
            )}
            {scan.crop_name && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECF4EE] px-3 py-1 text-xs font-medium text-[#2D6A4F]">
                <Sprout className="h-3.5 w-3.5" />
                Crop: {scan.crop_name}
              </span>
            )}
          </div>

          <div>
            <h2 className="text-2xl font-bold text-[#18222F]">
              {scan.predicted_label}
            </h2>
            {pest?.scientific_name && (
              <p className="text-sm italic text-[#52606D]">
                {pest.scientific_name}
                {pest.urdu_name ? ` (${pest.urdu_name})` : ""}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-medium text-[#52606D]">
              <span>Prediction Confidence</span>
              <span className="font-bold text-[#143628]">{confidencePct}%</span>
            </div>
            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#ECF4EE]">
              <div
                className={`h-full rounded-full transition-all ${
                  scan.is_uncertain ? "bg-amber-500" : "bg-[#2D6A4F]"
                }`}
                style={{ width: `${Math.min(100, Math.max(2, confidencePct))}%` }}
              />
            </div>
          </div>

          {scan.is_uncertain && scan.uncertainty_message && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
              {scan.uncertainty_message}
            </div>
          )}

          <div className="pt-1">
            <Link
              href={advisorHref}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#2D6A4F]"
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              Ask AI Advisor About This Pest
            </Link>
          </div>
        </div>
      </div>

      {/* Top-5 Class Probabilities across 102 IP102 classes */}
      {scan.probabilities.length > 0 && (
        <div className="border-t border-[#DDE6DC] pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#52606D]">
            Top Model Predictions (102-Class IP102 ResNet-50)
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {scan.probabilities.slice(0, 5).map((prob) => {
              const pct = Math.round(prob.probability * 1000) / 10;
              return (
                <div
                  key={prob.class_index}
                  className="rounded-xl border border-[#DDE6DC] bg-[#F7F9F5] px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-[#18222F]">
                      {prob.label}
                    </span>
                    <span className="font-semibold text-[#143628]">{pct}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#DDE6DC]">
                    <div
                      className="h-full rounded-full bg-[#40916C]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Agricultural Guidance from Knowledge Base */}
      {pest && (
        <div className="space-y-4 border-t border-[#DDE6DC] pt-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-[#F7F9F5] p-4">
              <h4 className="text-sm font-semibold text-[#143628]">
                Possible Affected Crops
              </h4>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {pest.affected_crops.map((crop) => (
                  <span
                    key={crop}
                    className="rounded-lg border border-[#D4E4D7] bg-white px-2.5 py-1 text-xs font-medium text-[#18222F]"
                  >
                    {crop}
                  </span>
                ))}
              </div>
              <h4 className="mt-4 text-sm font-semibold text-[#143628]">
                Potential Crop Damage
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#3E4C59]">
                {pest.potential_damage}
              </p>
            </div>

            <div className="rounded-xl bg-[#F7F9F5] p-4">
              <h4 className="text-sm font-semibold text-[#143628]">
                Common Field Symptoms
              </h4>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#3E4C59]">
                {pest.symptoms.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#DDE6DC] p-4">
              <h4 className="text-sm font-semibold text-[#143628]">
                Prevention Methods
              </h4>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#3E4C59]">
                {pest.prevention_methods.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#DDE6DC] p-4">
              <h4 className="text-sm font-semibold text-[#143628]">
                Safe Crop Protection Guidance
              </h4>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#3E4C59]">
                {pest.protection_guidance.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#ECF4EE] px-4 py-3 text-xs text-[#3E4C59]">
            <div className="flex flex-wrap items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#143628]" />
              <span className="font-semibold text-[#143628]">Sources:</span>
              <span>{pest.sources.join(" • ")}</span>
            </div>
            <Link
              href={`/pests/${pest.slug}`}
              className="inline-flex items-center gap-1 font-semibold text-[#143628] hover:underline"
            >
              View Full Pest Profile
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
