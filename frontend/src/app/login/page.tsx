"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Leaf,
  Loader2,
  LogIn,
} from "lucide-react";
import { FormInput } from "@/components/FormInput";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { validateEmail, validateLoginPassword } from "@/lib/validation";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    const nextErrors: { email?: string; password?: string } = {};
    const emailErr = validateEmail(email);
    if (emailErr) nextErrors.email = emailErr;
    const passErr = validateLoginPassword(password);
    if (passErr) nextErrors.password = passErr;
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim().toLowerCase(), password);
      router.replace(loggedIn.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to connect to the server. Please check your backend connection."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F7F9F5]">
      {/* Left Insect Photo Panel */}
      <div className="relative hidden w-[44%] overflow-hidden border-r border-[#DDE6DC] bg-[#143628] lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/insect-ladybug.jpg"
          alt="Crop insect on green leaf"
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
              IP102 ResNet-50 Pest Identification
            </p>
            <p className="text-xs leading-relaxed text-white/85">
              Upload field insect photos for 102-class detection, check 7-day
              weather spray conditions, and keep your seasonal crop logs.
            </p>
          </div>
        </div>
      </div>

      {/* Right Sign In Form */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md rounded-3xl border border-[#DDE6DC] bg-white p-7 shadow-sm sm:p-9">
          <div className="flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B4332] text-white">
              <Leaf className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-base font-bold text-[#143628]">
                AgriGuard AI
              </span>
              <span className="block text-xs text-[#52606D]">
                Smart Crop Protection
              </span>
            </div>
          </div>

          <div className="mt-4 lg:mt-0">
            <h1 className="text-2xl font-bold text-[#18222F]">Welcome back</h1>
            <p className="mt-1 text-sm text-[#52606D]">
              Sign in to access your farm dashboard and AI tools.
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
              label="Email Address"
              name="email"
              type="email"
              value={email}
              onChange={(val) => {
                setEmail(val);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    email: validateEmail(val),
                  }));
                }
              }}
              onBlur={() =>
                setFieldErrors((prev) => ({
                  ...prev,
                  email: validateEmail(email),
                }))
              }
              error={fieldErrors.email}
              placeholder="farmer@example.com"
              autoComplete="email"
              required
            />
            <FormInput
              label="Password"
              name="password"
              type="password"
              value={password}
              onChange={(val) => {
                setPassword(val);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    password: validateLoginPassword(val),
                  }));
                }
              }}
              onBlur={() =>
                setFieldErrors((prev) => ({
                  ...prev,
                  password: validateLoginPassword(password),
                }))
              }
              error={fieldErrors.password}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#2D6A4F] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Sign In
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#52606D]">
            Don&apos;t have an account yet?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#1B4332] hover:underline"
            >
              Create a farmer account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
