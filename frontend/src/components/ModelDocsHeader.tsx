"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, LayoutDashboard, Leaf, ScanSearch } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function ModelDocsHeader() {
  const { user } = useAuth();

  return (
    <header className="border-b border-[#DDE6DC] bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link
          href={user ? "/dashboard" : "/"}
          className="flex items-center gap-2.5"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B4332] text-white">
            <Leaf className="h-5 w-5" />
          </span>
          <span className="text-base font-bold text-[#143628]">AgriGuard</span>
        </Link>

        {user ? (
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/scanner"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[#143628] hover:bg-[#ECF4EE]"
            >
              <ScanSearch className="h-4 w-4" />
              Pest Scanner
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2D6A4F]"
            >
              <LayoutDashboard className="h-4 w-4" />
              Back to Dashboard
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[#3E4C59] hover:bg-[#ECF4EE]"
            >
              <ArrowLeft className="h-4 w-4" />
              Home
            </Link>
            <Link
              href="/login"
              className="rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2D6A4F]"
            >
              Sign In
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
