"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCode2,
  Layers,
  Plus,
  RefreshCw,
} from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { api } from "@/lib/api";
import type { DashboardSummary, Integration } from "@/lib/types";

function getResumePath(item: Integration): string {
  switch (item.status) {
    case "deployed":
    case "disabled":
      return `/integrations/${item.id}/monitor`;
    case "approved":
      return `/integrations/${item.id}/deploy`;
    case "sandbox_passed":
    case "sandbox_failed":
      return `/integrations/${item.id}/security`;
    case "validated":
    case "generated":
      return `/integrations/${item.id}/modules`;
    case "analyzed":
      return `/integrations/${item.id}/analysis`;
    default:
      return `/integrations/${item.id}/analysis`;
  }
}

function getActionLabel(item: Integration): string {
  switch (item.status) {
    case "deployed":
    case "disabled":
      return "Monitor";
    case "approved":
      return "Deploy";
    case "sandbox_passed":
      return "Review Security";
    case "validated":
    case "generated":
      return "Open Modules";
    default:
      return "Continue Setup";
  }
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (q = search) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getDashboard(q);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      load(search);
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const formatTime = (iso?: string | null) => {
    if (!iso) return "Not synced yet";
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <AppShell searchQuery={search} onSearchChange={setSearch}>
      {/* Hero Banner */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Integration Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            From API Documentation to Working Integrations — Without Writing Code.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => load(search)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <Link
            href="/integrations/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" />
            Create Integration
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-center justify-between">
          <span>Unable to reach backend API: {error}</span>
          <button
            type="button"
            onClick={() => load(search)}
            className="rounded-lg bg-white px-3 py-1 text-xs font-medium text-rose-700 border border-rose-200"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            Total Integrations
            <Layers className="h-4 w-4 text-brand-600" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-900">
            {data ? data.total_integrations : "—"}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Across connected SaaS</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            Active Integrations
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-emerald-700">
            {data ? data.active_integrations : "—"}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Approved & running</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            Draft / In Progress
            <FileCode2 className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-900">
            {data ? data.draft_integrations : "—"}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Awaiting test or approval</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            Failed Integrations
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-rose-700">
            {data ? data.failed_integrations : "—"}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Requires attention</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            Integration Health
            <Activity className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-900">
            {data ? `${data.overall_health_pct}%` : "—"}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Active connector uptime</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            Last Sync Time
            <Clock className="h-4 w-4 text-slate-500" />
          </div>
          <div className="mt-2 text-sm font-semibold text-slate-900 leading-snug">
            {data ? formatTime(data.last_sync_at) : "—"}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Most recent production run</div>
        </div>
      </div>

      {/* Recently Created Integrations Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recently Created Integrations</h2>
            <p className="text-xs text-slate-500">
              Monitor live connectors or resume draft AI-generated workflows.
            </p>
          </div>
          <span className="text-xs text-slate-500">
            {data ? `${data.integrations.length} shown` : ""}
          </span>
        </div>

        {loading && !data ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading integrations...</div>
        ) : data && data.integrations.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-700">No integrations match your search.</p>
            <p className="mt-1 text-xs text-slate-500">
              Try clearing the search filter or create a new Calendly integration.
            </p>
            <Link
              href="/integrations/new"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Integration
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Integration</th>
                  <th className="px-5 py-3">Application</th>
                  <th className="px-5 py-3">Workflow Stage</th>
                  <th className="px-5 py-3">Health</th>
                  <th className="px-5 py-3">Last Synchronization</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.integrations.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{item.name}</div>
                      <div className="text-xs text-slate-500 truncate max-w-xs">
                        {item.requested_data.join(" · ")}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 font-medium">{item.app_name}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge value={item.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge value={item.health} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {formatTime(item.last_sync_at)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={getResumePath(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-brand-300 hover:text-brand-700 transition-colors"
                      >
                        {getActionLabel(item)}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
