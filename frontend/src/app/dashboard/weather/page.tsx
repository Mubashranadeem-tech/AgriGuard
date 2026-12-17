"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CloudRain,
  Droplets,
  Info,
  Loader2,
  MapPin,
  Search,
  Thermometer,
  Wind,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StatCard } from "@/components/StatCard";
import { WeatherCard } from "@/components/WeatherCard";
import { ChartCard } from "@/components/ChartCard";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiError } from "@/lib/api";
import type { WeatherResponse } from "@/lib/types";

export default function WeatherAdvisoryPage() {
  const { user } = useAuth();

  const [locationInput, setLocationInput] = useState("");
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadWeather = async (loc: string) => {
    const trimmed = loc.trim();
    if (trimmed.length < 2) {
      setError("Please enter at least 2 characters for a city or district name.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<WeatherResponse>(
        `/api/weather?location=${encodeURIComponent(trimmed)}`
      );
      setWeather(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load weather forecast right now."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.location) {
      setLocationInput(user.location);
      void loadWeather(user.location);
    }
  }, [user]);

  const chartData = useMemo(() => {
    if (!weather) return [];
    return weather.daily_forecast.map((d) => ({
      name: d.date.slice(5),
      tempMax: d.temp_max_c ?? 0,
      tempMin: d.temp_min_c ?? 0,
      rain: d.precipitation_mm ?? 0,
    }));
  }, [weather]);

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-[#F7F9F5]">
        <Navbar />
        <div className="flex flex-col lg:flex-row">
          <Sidebar />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-6xl space-y-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <h1 className="text-2xl font-bold text-[#18222F]">
                    Weather Advisory
                  </h1>
                  <p className="mt-1 text-sm text-[#52606D]">
                    Live field weather and 7-day spray &amp; irrigation forecast
                    powered by Open-Meteo.
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void loadWeather(locationInput);
                  }}
                  className="flex w-full max-w-sm gap-2"
                >
                  <div className="relative flex-1">
                    <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-[#52606D]" />
                    <input
                      type="text"
                      value={locationInput}
                      onChange={(e) => setLocationInput(e.target.value)}
                      placeholder="City or district (e.g. Lahore)"
                      className="w-full rounded-xl border border-[#D5E0D4] bg-white py-2 pl-9 pr-3 text-sm focus:border-[#2D6A4F] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                    Check
                  </button>
                </form>
              </div>

              {error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {error}
                </div>
              )}

              {loading && (
                <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DDE6DC] bg-white p-8 text-sm text-[#52606D]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#2D6A4F]" />
                  <span>Fetching Open-Meteo forecast for {locationInput}...</span>
                </div>
              )}

              {!loading && weather && (
                <>
                  <div className="rounded-2xl border border-[#DDE6DC] bg-white p-5 shadow-xs">
                    <h2 className="text-lg font-bold text-[#143628]">
                      {weather.location_name}
                      {weather.country ? `, ${weather.country}` : ""}
                    </h2>
                    <p className="text-xs text-[#52606D]">
                      Condition: {weather.current_condition} • Coordinates:{" "}
                      {weather.latitude.toFixed(2)}, {weather.longitude.toFixed(2)}
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                      title="Temperature"
                      value={`${weather.current_temp_c ?? "—"} °C`}
                      subtitle="Current air temp"
                      icon={Thermometer}
                      accent="amber"
                    />
                    <StatCard
                      title="Humidity"
                      value={`${weather.current_humidity_pct ?? "—"}%`}
                      subtitle="Relative humidity"
                      icon={Droplets}
                    />
                    <StatCard
                      title="Wind Speed"
                      value={`${weather.current_wind_kmh ?? "—"} km/h`}
                      subtitle="Surface wind"
                      icon={Wind}
                      accent="slate"
                    />
                    <StatCard
                      title="Precipitation"
                      value={`${weather.current_precipitation_mm ?? 0} mm`}
                      subtitle="Current rainfall"
                      icon={CloudRain}
                    />
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    <ChartCard
                      title="7-Day Temperature Trend (°C)"
                      subtitle="Daily high and low forecast"
                      type="line"
                      data={chartData}
                      dataKey="tempMax"
                      secondaryDataKey="tempMin"
                      primaryLabel="Max °C"
                      secondaryLabel="Min °C"
                    />
                    <ChartCard
                      title="7-Day Expected Rainfall (mm)"
                      subtitle="Daily precipitation sum"
                      type="bar"
                      data={chartData}
                      dataKey="rain"
                      primaryLabel="Rainfall (mm)"
                    />
                  </div>

                  <div className="rounded-2xl border border-[#DDE6DC] bg-white p-5 shadow-xs">
                    <h3 className="text-base font-semibold text-[#18222F]">
                      Field Activity &amp; Spray Notes
                    </h3>
                    <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[#3E4C59]">
                      {weather.farming_notes.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                    <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#ECF4EE] p-3 text-xs text-[#3E4C59]">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#143628]" />
                      <span>{weather.disclaimer}</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-3 text-base font-semibold text-[#18222F]">
                      7-Day Daily Breakdown
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {weather.daily_forecast.map((day) => (
                        <WeatherCard key={day.date} day={day} />
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
