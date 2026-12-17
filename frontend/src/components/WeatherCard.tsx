import React from "react";
import { CloudRain, Droplets, Thermometer, Wind } from "lucide-react";
import type { WeatherDay } from "@/lib/types";

interface WeatherCardProps {
  day: WeatherDay;
}

export function WeatherCard({ day }: WeatherCardProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E2E8DC] bg-white p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="shrink-0 text-sm font-semibold text-[#1B4332]">{day.date}</span>
        <span className="truncate rounded-lg bg-[#F1F5EC] px-2 py-0.5 text-xs font-medium text-[#2D6A4F]">
          {day.weather_label}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-[#3E4C59]">
        <div className="flex items-center gap-1.5">
          <Thermometer className="h-3.5 w-3.5 text-[#D97706]" />
          <span>
            {day.temp_min_c ?? "—"}° / {day.temp_max_c ?? "—"}°C
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <CloudRain className="h-3.5 w-3.5 text-sky-600" />
          <span>{day.precipitation_mm ?? 0} mm</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Wind className="h-3.5 w-3.5 text-[#52606D]" />
          <span>{day.wind_max_kmh ?? "—"} km/h</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Droplets className="h-3.5 w-3.5 text-[#2D6A4F]" />
          <span>{day.humidity_mean_pct ?? "—"}% RH</span>
        </div>
      </div>
    </div>
  );
}
