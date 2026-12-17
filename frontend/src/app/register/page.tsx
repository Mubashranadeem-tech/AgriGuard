"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Circle,
  Leaf,
  Loader2,
  UserPlus,
} from "lucide-react";
import { FormInput } from "@/components/FormInput";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import {
  normalizeSpaces,
  sanitizeLettersOnly,
  validateCity,
  validateEmail,
  validateFarmName,
  validateFullName,
} from "@/lib/validation";

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  location?: string;
  farmName?: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [location, setLocation] = useState("");
  const [farmName, setFarmName] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passwordRules = useMemo(
    () => [
      { label: "At least 8 characters", met: password.length >= 8 },
      { label: "One uppercase letter (A-Z)", met: /[A-Z]/.test(password) },
      { label: "One lowercase letter (a-z)", met: /[a-z]/.test(password) },
      { label: "One number (0-9)", met: /\d/.test(password) },
      { label: "One special character (!@#$...)", met: /[^A-Za-z0-9]/.test(password) },
    ],
    [password]
  );

  const validate = (): boolean => {
    const next: FieldErrors = {};
    const nameErr = validateFullName(fullName);
    if (nameErr) next.fullName = nameErr;

    const emailErr = validateEmail(email);
    if (emailErr) next.email = emailErr;

    const unmetRule = passwordRules.find((r) => !r.met);
    if (!password) {
      next.password = "Password is required.";
    } else if (unmetRule) {
      next.password = `Password requirement missing: ${unmetRule.label.toLowerCase()}.`;
    }
    if (!confirmPassword) {
      next.confirmPassword = "Please confirm your password.";
    } else if (password !== confirmPassword) {
      next.confirmPassword = "Passwords do not match.";
    }

    const cityErr = validateCity(location);
    if (cityErr) next.location = cityErr;

    const farmErr = validateFarmName(farmName);
    if (farmErr) next.farmName = farmErr;

    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await register({
        full_name: normalizeSpaces(fullName),
        email: email.trim().toLowerCase(),
        password,
        location: normalizeSpaces(location),
        farm_name: normalizeSpaces(farmName) || undefined,
      });
      router.replace("/dashboard");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to connect to the server. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F7F9F5]">
      {/* Left Insect Photo Panel */}
      <div className="relative hidden w-[42%] overflow-hidden border-r border-[#DDE6DC] bg-[#143628] lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/insect-grasshopper.jpg"
          alt="Grasshopper on green crop leaf"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/35" />
        <div className="absolute inset-0 flex flex-col justify-between p-8 text-white">
          <Link href="/" className="flex items-center gap-3 w-fit">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
              <Leaf className="h-5 w-5 text-white" />
            </span>
            <div>
              <span className="block text-lg font-bold tracking-tight">
                AgriGuard
              </span>
              <span className="block text-xs text-white/80">
                Crop Protection &amp; Pest Scanner
              </span>
            </div>
          </Link>

          <div className="max-w-sm space-y-1.5">
            <p className="text-base font-bold">
              Track Pests, Weather &amp; Field History
            </p>
            <p className="text-xs leading-relaxed text-white/85">
              Create your account to save pest scans, check 7-day spray weather,
              and keep seasonal field records.
            </p>
          </div>
        </div>
      </div>

      {/* Right Register Form */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-8">
        <div className="w-full max-w-lg rounded-3xl border border-[#DDE6DC] bg-white p-7 shadow-sm sm:p-9">
          <div className="flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B4332] text-white">
              <Leaf className="h-5 w-5" />
            </span>
            <span className="text-base font-bold text-[#143628]">
              AgriGuard AI
            </span>
          </div>

          <div className="mt-4 lg:mt-0">
            <h1 className="text-2xl font-bold text-[#18222F]">
              Create Farmer Account
            </h1>
            <p className="mt-1 text-sm text-[#52606D]">
              Register to access pest scanning, AI chat, and crop records.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <FormInput
              label="Full Name"
              name="full_name"
              value={fullName}
              onChange={(val) => {
                const { sanitized, hadInvalidChars } = sanitizeLettersOnly(val);
                setFullName(sanitized);
                if (hadInvalidChars) {
                  setFieldErrors((p) => ({
                    ...p,
                    fullName: "Numbers and special characters are not allowed in full name.",
                  }));
                } else {
                  setFieldErrors((p) => ({
                    ...p,
                    fullName: sanitized.trim() ? validateFullName(sanitized) : undefined,
                  }));
                }
              }}
              onBlur={() =>
                setFieldErrors((p) => ({
                  ...p,
                  fullName: validateFullName(fullName),
                }))
              }
              error={fieldErrors.fullName}
              helperText="Letters only, more than 3 letters."
              placeholder="e.g. Muhammad Ali"
              autoComplete="name"
              required
            />

            <FormInput
              label="Email Address"
              name="email"
              type="email"
              value={email}
              onChange={(val) => {
                setEmail(val);
                if (fieldErrors.email) {
                  setFieldErrors((p) => ({ ...p, email: validateEmail(val) }));
                }
              }}
              onBlur={() =>
                setFieldErrors((p) => ({ ...p, email: validateEmail(email) }))
              }
              error={fieldErrors.email}
              placeholder="farmer@example.com"
              autoComplete="email"
              required
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput
                label="Password"
                name="password"
                type="password"
                value={password}
                onChange={(val) => {
                  setPassword(val);
                  if (fieldErrors.password) {
                    setFieldErrors((p) => ({ ...p, password: undefined }));
                  }
                }}
                error={fieldErrors.password}
                placeholder="Strong password"
                autoComplete="new-password"
                required
              />
              <FormInput
                label="Confirm Password"
                name="confirm_password"
                type="password"
                value={confirmPassword}
                onChange={(val) => {
                  setConfirmPassword(val);
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
                  }
                }}
                error={fieldErrors.confirmPassword}
                placeholder="Re-enter password"
                autoComplete="new-password"
                required
              />
            </div>

            {/* Live Password Strength Checklist */}
            <div className="rounded-xl border border-[#E2ECE4] bg-[#F7F9F5] p-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#52606D]">
                Password Strength Requirements
              </p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {passwordRules.map((rule) => (
                  <div
                    key={rule.label}
                    className={`flex items-center gap-1.5 text-xs ${
                      rule.met ? "font-medium text-[#1B4332]" : "text-[#52606D]"
                    }`}
                  >
                    {rule.met ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2D6A4F]" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0 text-[#9AA5B1]" />
                    )}
                    <span>{rule.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput
                label="Location (City / District)"
                name="location"
                value={location}
                onChange={(val) => {
                  const { sanitized, hadInvalidChars } = sanitizeLettersOnly(val);
                  setLocation(sanitized);
                  if (hadInvalidChars) {
                    setFieldErrors((p) => ({
                      ...p,
                      location: "Numbers and special characters are not allowed in city.",
                    }));
                  } else {
                    setFieldErrors((p) => ({
                      ...p,
                      location: sanitized.trim() ? validateCity(sanitized) : undefined,
                    }));
                  }
                }}
                onBlur={() =>
                  setFieldErrors((p) => ({
                    ...p,
                    location: validateCity(location),
                  }))
                }
                error={fieldErrors.location}
                placeholder="e.g. Multan"
                required
              />
              <FormInput
                label="Farm Name (Optional)"
                name="farm_name"
                value={farmName}
                onChange={(val) => {
                  const { sanitized, hadInvalidChars } = sanitizeLettersOnly(val);
                  setFarmName(sanitized);
                  if (hadInvalidChars) {
                    setFieldErrors((p) => ({
                      ...p,
                      farmName: "Numbers and special characters are not allowed in farm name.",
                    }));
                  } else {
                    setFieldErrors((p) => ({
                      ...p,
                      farmName: validateFarmName(sanitized),
                    }));
                  }
                }}
                onBlur={() =>
                  setFieldErrors((p) => ({
                    ...p,
                    farmName: validateFarmName(farmName),
                  }))
                }
                error={fieldErrors.farmName}
                placeholder="e.g. Green Valley Farm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#2D6A4F] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  Create Account
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#52606D]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#1B4332] hover:underline"
            >
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
