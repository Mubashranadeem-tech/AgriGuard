"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ScanSearch,
  MessageSquareText,
  CloudSun,
  BookOpen,
  History,
  UserCircle,
  ShieldCheck,
  Menu,
  X,
  Cpu,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const FARMER_LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/scanner", label: "AI Pest Scanner", icon: ScanSearch },
  { href: "/dashboard/assistant", label: "AI Farming Advisor", icon: MessageSquareText },
  { href: "/dashboard/weather", label: "Weather Advisory", icon: CloudSun },
  { href: "/dashboard/history", label: "Scans & Crop Journal", icon: History },
  { href: "/pests", label: "Pest Library", icon: BookOpen },
  { href: "/model-docs", label: "Model Docs", icon: Cpu },
  { href: "/dashboard/profile", label: "My Profile", icon: UserCircle },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-1">
        <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-[#52606D]">
          Farm Workspace
        </p>
        {FARMER_LINKS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/pests"
              ? pathname === "/pests" || pathname.startsWith("/pests/")
              : pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                active
                  ? "bg-[#1B4332] text-white shadow-xs"
                  : "text-[#3E4C59] hover:bg-[#ECF4EE] hover:text-[#143628]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {user?.role === "admin" && (
          <div className="pt-4">
            <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-[#52606D]">
              Administration
            </p>
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                pathname === "/admin"
                  ? "bg-[#1B4332] text-white shadow-xs"
                  : "text-[#3E4C59] hover:bg-[#ECF4EE] hover:text-[#143628]"
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Admin Analytics</span>
            </Link>
          </div>
        )}
      </div>

      <div className="mt-6 rounded-2xl border border-[#DDE6DC] bg-[#F7F9F5] p-3.5 text-xs text-[#3E4C59]">
        <p className="font-semibold text-[#143628]">
          IP102 ResNet-50 Classifier
        </p>
        <p className="mt-1.5 leading-relaxed">
          Covers 102 crop pest classes with English &amp; Urdu guidance.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <div className="border-b border-[#DDE6DC] bg-white px-4 py-2.5 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg border border-[#DDE6DC] bg-[#F7F9F5] px-3 py-1.5 text-sm font-medium text-[#143628]"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          Workspace Menu
        </button>
        {mobileOpen && (
          <div className="mt-2 rounded-xl border border-[#DDE6DC] bg-white shadow-sm">
            {navContent}
          </div>
        )}
      </div>

      <aside className="hidden w-64 shrink-0 border-r border-[#DDE6DC] bg-white lg:block">
        <div className="sticky top-[61px] h-[calc(100vh-61px)] overflow-y-auto">
          {navContent}
        </div>
      </aside>
    </>
  );
}
