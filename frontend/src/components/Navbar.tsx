"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Leaf,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  User as UserIcon,
  ScanSearch,
  MessageSquareText,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setOpen(false);
    router.replace("/login");
  };

  const navLinkClass = (href: string) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
      pathname === href
        ? "bg-[#E2F0E6] text-[#143628]"
        : "text-[#52606D] hover:text-[#143628] hover:bg-[#ECF4EE]"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#DDE6DC] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#143628] to-[#2D6A4F] text-white shadow-xs">
            <Leaf className="h-5 w-5" />
          </span>
          <div>
            <span className="block text-base font-bold tracking-tight text-[#143628]">
              AgriGuard
            </span>
            <span className="hidden text-[11px] font-medium text-[#52606D] sm:block">
              Crop Pest &amp; Field Tracker
            </span>
          </div>
        </Link>

        {user && (
          <nav className="hidden items-center gap-1 md:flex">
            <Link href="/dashboard" className={navLinkClass("/dashboard")}>
              Dashboard
            </Link>
            <Link
              href="/dashboard/scanner"
              className={navLinkClass("/dashboard/scanner")}
            >
              <span className="inline-flex items-center gap-1.5">
                <ScanSearch className="h-4 w-4" />
                Pest Scanner
              </span>
            </Link>
            <Link
              href="/dashboard/assistant"
              className={navLinkClass("/dashboard/assistant")}
            >
              <span className="inline-flex items-center gap-1.5">
                <MessageSquareText className="h-4 w-4" />
                AI Advisor
              </span>
            </Link>
            <Link href="/pests" className={navLinkClass("/pests")}>
              Pest Library
            </Link>
            {user.role === "admin" && (
              <Link href="/admin" className={navLinkClass("/admin")}>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </span>
              </Link>
            )}
          </nav>
        )}

        <div className="hidden items-center gap-2.5 md:flex">
          {user && (
            <>
              <Link
                href="/dashboard/profile"
                className="flex items-center gap-2 rounded-xl border border-[#DDE6DC] bg-[#F7F9F5] px-3 py-1.5 text-sm text-[#18222F] transition-colors hover:border-[#40916C] hover:bg-white"
              >
                <UserIcon className="h-4 w-4 text-[#2D6A4F]" />
                <span className="max-w-[140px] truncate font-medium">
                  {user.full_name}
                </span>
                <span className="rounded-md bg-[#E2F0E6] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#143628]">
                  {user.role}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE6DC] bg-white px-3 py-1.5 text-sm font-medium text-[#52606D] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          )}
        </div>

        {user && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="rounded-lg border border-[#DDE6DC] bg-white p-2 text-[#143628] md:hidden"
            aria-label="Toggle navigation menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        )}
      </div>

      {open && user && (
        <div className="border-t border-[#DDE6DC] bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <Link
              href="/dashboard"
              onClick={() => setOpen(false)}
              className={navLinkClass("/dashboard")}
            >
              Dashboard
            </Link>
            <Link
              href="/dashboard/scanner"
              onClick={() => setOpen(false)}
              className={navLinkClass("/dashboard/scanner")}
            >
              AI Pest Scanner
            </Link>
            <Link
              href="/dashboard/assistant"
              onClick={() => setOpen(false)}
              className={navLinkClass("/dashboard/assistant")}
            >
              AI Farming Advisor
            </Link>
            <Link
              href="/pests"
              onClick={() => setOpen(false)}
              className={navLinkClass("/pests")}
            >
              Pest Library
            </Link>
            {user.role === "admin" && (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className={navLinkClass("/admin")}
              >
                Admin Dashboard
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="mt-2 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-left text-sm font-medium text-red-700"
            >
              <LogOut className="h-4 w-4" />
              Logout ({user.full_name})
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
