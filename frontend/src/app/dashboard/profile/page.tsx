"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Save, UserCheck } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { FormInput } from "@/components/FormInput";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiError } from "@/lib/api";
import {
  normalizeSpaces,
  sanitizeLettersOnly,
  validateCity,
  validateFarmName,
  validateFullName,
} from "@/lib/validation";
import type { UserPublic } from "@/lib/types";

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();

  const [fullName, setFullName] = useState("");
  const [location, setLocation] = useState("");
  const [farmName, setFarmName] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    location?: string;
    farmName?: string;
  }>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setLocation(user.location);
      setFarmName(user.farm_name || "");
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const nextErrors = {
      fullName: validateFullName(fullName),
      location: validateCity(location),
      farmName: validateFarmName(farmName),
    };
    setFieldErrors(nextErrors);
    if (nextErrors.fullName || nextErrors.location || nextErrors.farmName) {
      return;
    }

    setSaving(true);
    try {
      await apiFetch<UserPublic>("/api/auth/me", {
        method: "PUT",
        body: JSON.stringify({
          full_name: normalizeSpaces(fullName),
          location: normalizeSpaces(location),
          farm_name: normalizeSpaces(farmName),
        }),
      });
      await refreshUser();
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-[#F7F9F5]">
        <Navbar />
        <div className="flex flex-col lg:flex-row">
          <Sidebar />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-2xl space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-[#18222F]">My Profile</h1>
                <p className="mt-1 text-sm text-[#52606D]">
                  Manage your personal details and default farm weather location.
                </p>
              </div>

              <div className="rounded-2xl border border-[#DDE6DC] bg-white p-6 shadow-xs">
                <div className="mb-5 flex items-center gap-3 rounded-xl bg-[#ECF4EE] p-4">
                  <UserCheck className="h-5 w-5 text-[#143628]" />
                  <div className="text-xs">
                    <p className="font-semibold text-[#143628]">
                      Account Role: {user?.role.toUpperCase()}
                    </p>
                    <p className="text-[#52606D]">{user?.email}</p>
                  </div>
                </div>

                {message && (
                  <div className="mb-4 rounded-xl border border-[#C6DEC9] bg-[#E2F0E6] px-4 py-2.5 text-xs font-medium text-[#143628]">
                    {message}
                  </div>
                )}
                {error && (
                  <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSave} noValidate className="space-y-4">
                  <FormInput
                    label="Full Name"
                    name="full_name"
                    value={fullName}
                    onChange={(val) => {
                      const { sanitized, hadInvalidChars } = sanitizeLettersOnly(val);
                      setFullName(sanitized);
                      setFieldErrors((p) => ({
                        ...p,
                        fullName: hadInvalidChars
                          ? "Numbers and special characters are not allowed in full name."
                          : validateFullName(sanitized),
                      }));
                    }}
                    error={fieldErrors.fullName}
                    required
                  />
                  <FormInput
                    label="Location (City / District)"
                    name="location"
                    value={location}
                    onChange={(val) => {
                      const { sanitized, hadInvalidChars } = sanitizeLettersOnly(val);
                      setLocation(sanitized);
                      setFieldErrors((p) => ({
                        ...p,
                        location: hadInvalidChars
                          ? "Numbers and special characters are not allowed in city."
                          : validateCity(sanitized),
                      }));
                    }}
                    error={fieldErrors.location}
                    required
                  />
                  <FormInput
                    label="Farm Name (Optional)"
                    name="farm_name"
                    value={farmName}
                    onChange={(val) => {
                      const { sanitized, hadInvalidChars } = sanitizeLettersOnly(val);
                      setFarmName(sanitized);
                      setFieldErrors((p) => ({
                        ...p,
                        farmName: hadInvalidChars
                          ? "Numbers and special characters are not allowed in farm name."
                          : validateFarmName(sanitized),
                      }));
                    }}
                    error={fieldErrors.farmName}
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-60"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </form>
              </div>
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
