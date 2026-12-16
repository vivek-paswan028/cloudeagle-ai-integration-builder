"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Play,
  Shield,
  Terminal,
  XCircle,
} from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { WorkflowStepper } from "@/components/WorkflowStepper";
import { api } from "@/lib/api";
import type { Integration } from "@/lib/types";

export default function SandboxTestingPage() {
  const params = useParams<{ id: string }>();
  const [item, setItem] = useState<Integration | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [execMode, setExecMode] = useState<"mock" | "live">("mock");
  const [liveToken, setLiveToken] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setItem(await api.getIntegration(params.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sandbox state");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const handleRunTests = async () => {
    if (!item) return;
    setRunning(true);
    setError(null);
    try {
      const updated = await api.runSandboxTests(item.id, {
        execution_mode: execMode,
        api_token: execMode === "live" ? liveToken : undefined,
      });
      setItem(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sandbox execution failed");
    } finally {
      setRunning(false);
    }
  };

  const report = item?.sandbox_report;

  return (
    <AppShell>
      {item && (
        <WorkflowStepper integrationId={item.id} currentStep="sandbox" status={item.status} />
      )}

      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Sandbox Testing Dashboard
            </h1>
            {report && <StatusBadge value={report.overall_status} />}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Execute the generated integration in an isolated sandbox before granting production access.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleRunTests}
            disabled={running || loading}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {running ? "Running Isolated Tests..." : "Run Sandbox Tests"}
          </button>
          {report?.overall_status === "passed" && item && (
            <Link
              href={`/integrations/${item.id}/security`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              Review Security & Permissions
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Sandbox Configuration & Isolation Banner */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-card space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-brand-700">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900">
                Isolated Execution Environment
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {report?.isolation_environment ||
                  "Generated code never executes inside the production server. Runs in an isolated sandbox with memory/CPU caps and strict timeouts."}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-1 text-xs font-medium shrink-0">
            <button
              type="button"
              onClick={() => setExecMode("mock")}
              className={`rounded-md px-3 py-1.5 transition-colors ${
                execMode === "mock" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
              }`}
            >
              Mock Calendly API v2
            </button>
            <button
              type="button"
              onClick={() => setExecMode("live")}
              className={`rounded-md px-3 py-1.5 transition-colors ${
                execMode === "live" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
              }`}
            >
              Live API Token
            </button>
          </div>
        </div>

        {execMode === "live" && (
          <div className="pt-2 border-t border-slate-100">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Calendly Sandbox Personal Access Token (Encrypted before storage, masked in logs)
            </label>
            <input
              type="password"
              value={liveToken}
              onChange={(e) => setLiveToken(e.target.value)}
              placeholder="Paste Calendly PAT to run live read-only sandbox checks..."
              className="w-full max-w-lg rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
        )}
      </div>

      {!report ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Shield className="mx-auto h-9 w-9 text-brand-600 mb-3" />
          <h2 className="text-base font-semibold text-slate-900">
            Ready to verify generated integration in Sandbox
          </h2>
          <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
            Click <strong>Run Sandbox Tests</strong> above to execute automated verification across authentication,
            connectivity, user & event retrieval, cursor pagination, HTTP 429 backoff, and error handling.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Test Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="text-xs text-slate-500">Passed Tests</div>
              <div className="mt-1 text-2xl font-semibold text-emerald-700">
                {report.summary.passed}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="text-xs text-slate-500">Failed Tests</div>
              <div className="mt-1 text-2xl font-semibold text-rose-700">
                {report.summary.failed}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="text-xs text-slate-500">Warnings</div>
              <div className="mt-1 text-2xl font-semibold text-amber-600">
                {report.summary.warnings}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="text-xs text-slate-500">API Requests Made</div>
              <div className="mt-1 text-2xl font-semibold text-slate-900">
                {report.summary.api_requests_made}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="text-xs text-slate-500">Execution Duration</div>
              <div className="mt-1 text-2xl font-semibold text-slate-900">
                {report.summary.execution_duration_ms} ms
              </div>
            </div>
          </div>

          {/* Individual Test Report Cards */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Detailed Sandbox Test Report</h2>
                <p className="text-xs text-slate-500">Mode: {report.execution_mode}</p>
              </div>
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700">
                {report.is_mock ? "Explicit Mock Environment" : "Live Read-Only Verification"}
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {report.test_cases.map((tc) => (
                <div key={tc.id} className="flex items-start justify-between gap-4 px-5 py-3.5">
                  <div className="flex items-start gap-3">
                    {tc.status === "passed" ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                    ) : tc.status === "warning" ? (
                      <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-600 mt-0.5 shrink-0" />
                    )}
                    <div>
                      <div className="text-xs font-semibold text-slate-900">{tc.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{tc.detail}</div>
                    </div>
                  </div>
                  <StatusBadge value={tc.status} />
                </div>
              ))}
            </div>
          </div>

          {/* Derived Usage Metrics Preview */}
          {report.derived_usage_preview?.metrics && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Sample Derived Usage Output (Sandbox)
                </h2>
                <span className="text-[11px] text-slate-500">
                  Derived from /organization_memberships, /scheduled_events, /event_types
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {Object.entries(report.derived_usage_preview.metrics).slice(0, 4).map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                    <div className="text-slate-500 capitalize">{k.replace(/_/g, " ")}</div>
                    <div className="mt-1 text-lg font-semibold text-slate-900">{v}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Execution Logs */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3">
              <Terminal className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900">
                Sanitized Sandbox Execution Logs
              </h2>
            </div>
            <pre className="max-h-64 overflow-auto bg-slate-950 p-4 text-xs font-mono text-slate-200 leading-relaxed">
              {report.execution_logs.join("\n") || "No log lines recorded."}
            </pre>
          </div>
        </div>
      )}
    </AppShell>
  );
}
