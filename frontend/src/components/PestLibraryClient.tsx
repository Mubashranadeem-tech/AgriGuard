"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Search, Sprout } from "lucide-react";
import type { PestKnowledge } from "@/lib/types";

interface PestLibraryClientProps {
  initialPests: PestKnowledge[];
}

export function PestLibraryClient({ initialPests }: PestLibraryClientProps) {
  const [query, setQuery] = useState("");
  const [onlyModelSupported, setOnlyModelSupported] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialPests.filter((p) => {
      if (onlyModelSupported && !p.model_supported) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.scientific_name || "").toLowerCase().includes(q) ||
        (p.urdu_name || "").toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.affected_crops.some((c) => c.toLowerCase().includes(q)) ||
        p.symptoms.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [initialPests, query, onlyModelSupported]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E2E8DC] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#52606D]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by insect name, crop (e.g. rice, wheat, maize), or symptom..."
            className="w-full rounded-xl border border-[#D5DDD0] bg-[#FBFBF6] py-2 pl-9 pr-3 text-sm focus:border-[#2D6A4F] focus:bg-white focus:outline-none"
          />
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#18222F]">
          <input
            type="checkbox"
            checked={onlyModelSupported}
            onChange={(e) => setOnlyModelSupported(e.target.checked)}
            className="h-4 w-4 rounded border-[#D5E0D4] accent-[#1B4332]"
          />
          Scanner-supported classes only
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D5DDD0] bg-white p-10 text-center text-sm text-[#52606D]">
          No pest records matched your search. Ensure the backend API is running and
          MongoDB is seeded, or adjust your search term.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((pest) => (
            <div
              key={pest.slug}
              className="flex flex-col justify-between rounded-2xl border border-[#E2E8DC] bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {pest.model_supported ? (
                    <span className="rounded-full bg-[#E6EFE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                      Scanner Supported (IP102 #{pest.ip102_class_id})
                    </span>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      Reference Guide
                    </span>
                  )}
                </div>

                <h2 className="mt-3 text-lg font-bold text-[#1F2933]">
                  {pest.name}
                </h2>
                {pest.scientific_name && (
                  <p className="text-xs italic text-[#52606D]">
                    {pest.scientific_name}
                    {pest.urdu_name ? ` • ${pest.urdu_name}` : ""}
                  </p>
                )}

                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-[#3E4C59]">
                  {pest.description}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {pest.affected_crops.slice(0, 4).map((crop) => (
                    <span
                      key={crop}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5EC] px-2 py-0.5 text-[11px] font-medium text-[#2D6A4F]"
                    >
                      <Sprout className="h-3 w-3" />
                      {crop}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#E2E8DC] pt-3 text-xs">
                <span className="inline-flex items-center gap-1 text-[#52606D]">
                  <BookOpen className="h-3.5 w-3.5" />
                  {pest.sources[0] || "Agricultural Extension"}
                </span>
                <Link
                  href={`/pests/${pest.slug}`}
                  className="inline-flex items-center gap-1 font-semibold text-[#1B4332] hover:underline"
                >
                  Details
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
