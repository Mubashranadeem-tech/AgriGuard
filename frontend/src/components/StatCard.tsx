import React from "react";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: "green" | "amber" | "slate";
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "green",
}: StatCardProps) {
  const badgeClasses =
    accent === "amber"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : accent === "slate"
      ? "bg-slate-100 text-slate-700 border-slate-200"
      : "bg-[#E6EFE0] text-[#1B4332] border-[#D0E1C6]";

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E2E8DC] bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#52606D]">
            {title}
          </p>
          <p
            className="mt-2 break-words text-xl font-bold leading-tight text-[#1F2933] sm:text-2xl [overflow-wrap:anywhere]"
            title={typeof value === "string" ? value : undefined}
          >
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 break-words text-xs text-[#52606D]">{subtitle}</p>
          )}
        </div>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${badgeClasses}`}
        >
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </div>
  );
}
