"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  Blocks,
  LayoutDashboard,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  UserCircle2,
} from "lucide-react";

export function AppShell({
  children,
  searchQuery,
  onSearchChange,
}: {
  children: React.ReactNode;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}) {
  const pathname = usePathname();
  const [notifOpen, setNotifOpen] = useState(false);

  const navItems = [
    { href: "/", label: "Integration Dashboard", icon: LayoutDashboard, match: (p: string) => p === "/" },
    { href: "/integrations/new", label: "Create Integration", icon: Plus, match: (p: string) => p === "/integrations/new" },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Left Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight text-slate-900">CloudEagle AI</div>
            <div className="text-[11px] font-medium text-slate-500">Integration Builder</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}

          <div className="pt-5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Guardrails & Trust
          </div>
          <div className="mx-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-slate-800">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              3-Stage Safety Gate
            </div>
            <p className="leading-relaxed text-[11px] text-slate-500">
              Every AI-generated connector is statically checked, tested in an isolated sandbox, and explicitly approved before production.
            </p>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-brand-700">
              <Blocks className="h-3.5 w-3.5" />
              No-code business workflow
            </div>
          </div>
        </nav>

        <div className="border-t border-slate-200 p-4 text-xs text-slate-500 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-emerald-500" />
            Sandbox Ready
          </span>
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">MVP v1.0</span>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-8">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery ?? ""}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder="Search integrations (e.g. Calendly, Slack, Zoom)..."
                aria-label="Search integrations"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-elevated z-30">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-800">Notifications</span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] text-slate-500 hover:text-slate-800"
                    >
                      Close
                    </button>
                  </div>
                  <div className="mt-2 space-y-2 text-xs">
                    <div className="rounded-lg bg-rose-50 p-2.5 text-rose-800">
                      <div className="font-medium">Zoom Enterprise Meetings · 401 Alert</div>
                      <div className="text-[11px] text-rose-600 mt-0.5">OAuth token needs rotation in Production settings.</div>
                    </div>
                    <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-800">
                      <div className="font-medium">Slack Workspace Directory · Synced</div>
                      <div className="text-[11px] text-emerald-600 mt-0.5">412 users synchronized with zero rate-limit errors.</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="hidden sm:flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <UserCircle2 className="h-4 w-4 text-brand-600" />
              <div className="text-left leading-tight">
                <div className="text-xs font-medium text-slate-800">Alex Rivera</div>
                <div className="text-[10px] text-slate-500">IT Operations Admin</div>
              </div>
            </div>

            <Link
              href="/integrations/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Integration
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
