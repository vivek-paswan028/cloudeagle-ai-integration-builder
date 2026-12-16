"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Clock,
  History,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { WorkflowStepper } from "@/components/WorkflowStepper";
import { api } from "@/lib/api";
import type { Integration, MonitoringResponse } from "@/lib/types";

export default function MonitoringPage() {
  const params = useParams<{ id: string }>();
  const [item, setItem] = useState<Integration | null>(null);
  const [mon, setMon] = useState<MonitoringResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [i, m] = await Promise.all([
        api.getIntegration(params.id),
        api.getMonitoring(params.id),
      ]);
      setItem(i);
      setMon(m);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load monitoring metrics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const handleSync = async (simulateFailure = false) => {
    if (!item) return;
    setBusy(true);
    setError(null);
    try {
      await api.triggerSync(item.id, simulateFailure);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async () => {
    if (!item) return;
    setBusy(true);
    try {
      await api.toggleStatus(item.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to toggle status");
    } finally {
      setBusy(false);
    }
  };

  const handleRollback = async (version: number) => {
    if (!item) return;
    setBusy(true);
    try {
      await api.rollbackVersion(item.id, version);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rollback failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      {item && (
        <WorkflowStepper integrationId={item.id} currentStep="monitor" status={item.status} />
      )}

      <div className="mb-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Integration Monitoring
            </h1>
            {mon && <StatusBadge value={mon.health} />}
            {mon && (
              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                Active v{mon.active_version}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {item?.name} · Real-time health, execution logs, rate-limit tracking, and version rollback.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy || mon?.status === "disabled"}
            onClick={() => handleSync(false)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} />
            Run Sync Now
          </button>
          <button
            type="button"
            disabled={busy || mon?.status === "disabled"}
            onClick={() => handleSync(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Simulate 429 Burst
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleToggle}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {mon?.status === "disabled" ? (
              <>
                <PlayCircle className="h-3.5 w-3.5 text-emerald-600" />
                Enable
              </>
            ) : (
              <>
                <PauseCircle className="h-3.5 w-3.5 text-rose-600" />
                Disable
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading || !mon ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading monitoring telemetry...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Monitoring KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="flex items-center justify-between text-xs text-slate-500">
                Integration Health
                <Activity className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2">
                <StatusBadge value={mon.health} />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="flex items-center justify-between text-xs text-slate-500">
                Last Successful Sync
                <Clock className="h-4 w-4 text-slate-400" />
              </div>
              <div className="mt-2 text-xs font-semibold text-slate-900">
                {mon.last_sync_at ? new Date(mon.last_sync_at).toLocaleString() : "Not synced yet"}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="flex items-center justify-between text-xs text-slate-500">
                API Failures
                <AlertTriangle className="h-4 w-4 text-rose-500" />
              </div>
              <div className="mt-2 text-2xl font-semibold text-slate-900">
                {mon.metrics.api_failures}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="flex items-center justify-between text-xs text-slate-500">
                Auth Errors (401)
                <ShieldAlert className="h-4 w-4 text-amber-500" />
              </div>
              <div className="mt-2 text-2xl font-semibold text-slate-900">
                {mon.metrics.auth_errors}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="flex items-center justify-between text-xs text-slate-500">
                Rate-Limit Hits (429)
                <History className="h-4 w-4 text-indigo-500" />
              </div>
              <div className="mt-2 text-2xl font-semibold text-slate-900">
                {mon.metrics.rate_limit_violations}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Execution & Error Logs */}
            <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white shadow-card overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Execution History & Error Logs
                </h2>
              </div>
              <div className="divide-y divide-slate-100 max-h-96 overflow-auto">
                {mon.execution_logs.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">No executions logged yet.</div>
                ) : (
                  mon.execution_logs.map((log) => (
                    <div key={log.id} className="px-5 py-3.5 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <StatusBadge value={log.status === "success" ? "passed" : log.status} />
                          <span className="font-mono text-[11px] font-medium text-slate-700">
                            {log.event_type}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {log.environment} · HTTP {log.http_status ?? "—"} · {log.duration_ms}ms
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">{log.message}</p>
                      </div>
                      <span className="text-[11px] text-slate-400 whitespace-nowrap">
                        {new Date(log.created_at).toLocaleTimeString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Version History & Rollback */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-card overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">Version History & Rollback</h2>
              </div>
              <div className="divide-y divide-slate-100">
                {mon.versions.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    Deploy to production to create version snapshots.
                  </div>
                ) : (
                  mon.versions.map((ver) => (
                    <div key={ver.id} className="p-4 flex items-start justify-between gap-3">
                      <div className="text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">v{ver.version_number}</span>
                          {ver.is_active && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-slate-500 mt-0.5">{ver.notes}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {ver.deployed_by} · {ver.deployment_env}
                        </div>
                      </div>
                      {!ver.is_active && (
                        <button
                          type="button"
                          onClick={() => handleRollback(ver.version_number)}
                          disabled={busy}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Rollback
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
