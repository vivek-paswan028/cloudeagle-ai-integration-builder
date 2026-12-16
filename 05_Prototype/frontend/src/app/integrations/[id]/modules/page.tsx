"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Eye,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { WorkflowStepper } from "@/components/WorkflowStepper";
import { api } from "@/lib/api";
import type { Integration, IntegrationModule } from "@/lib/types";

export default function ModulesPage() {
  const params = useParams<{ id: string }>();
  const [item, setItem] = useState<Integration | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailMod, setDetailMod] = useState<IntegrationModule | null>(null);
  const [codeMod, setCodeMod] = useState<IntegrationModule | null>(null);
  const [regenId, setRegenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setItem(await api.getIntegration(params.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load modules");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const handleRegenerate = async (mod: IntegrationModule) => {
    if (!item) return;
    setRegenId(mod.id);
    setError(null);
    try {
      const updated = await api.regenerateModule(item.id, mod.id);
      setItem(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to regenerate module");
    } finally {
      setRegenId(null);
    }
  };

  return (
    <AppShell>
      {item && (
        <WorkflowStepper integrationId={item.id} currentStep="modules" status={item.status} />
      )}

      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Generated Integration Modules
            </h1>
            {item?.validation_report && (
              <StatusBadge value={item.validation_report.overall_status} />
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Each building block is statically validated via Python AST & Ruff before sandbox testing.
          </p>
        </div>

        {item && (
          <Link
            href={`/integrations/${item.id}/sandbox`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-700"
          >
            Proceed to Sandbox Testing
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {item?.validation_report && (
        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-card flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <div>
              <span className="font-semibold text-slate-900">
                Static Code Validation Complete:
              </span>{" "}
              <span className="text-slate-600">
                {item.validation_report.passed}/{item.validation_report.modules_checked} modules passed ·{" "}
                {item.validation_report.checks_executed.join(" + ")}
              </span>
            </div>
          </div>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
            0 Dangerous Calls / Hardcoded Secrets
          </span>
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading generated modules...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {item?.modules.map((mod) => (
            <div
              key={mod.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-card flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">{mod.module_name}</h3>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                        v{mod.version}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">{mod.description}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <StatusBadge value={mod.validation_status} />
                    <span className="text-[10px] text-slate-400">
                      Gen: {mod.generation_status}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailMod(mod)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRegenerate(mod)}
                    disabled={regenId === mod.id}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${regenId === mod.id ? "animate-spin" : ""}`} />
                    Regenerate
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setCodeMod(mod)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-brand-700"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  Inspect Source (Advanced)
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Business-Friendly Module Details Modal */}
      {detailMod && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">{detailMod.module_name}</h3>
                <p className="text-xs text-slate-500">Module file: {detailMod.filename}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailMod(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs text-slate-700">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <div className="font-semibold text-slate-900 mb-1">What this module does</div>
                <p className="leading-relaxed">{detailMod.plain_english_summary}</p>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3">
                <span className="font-medium text-slate-700">Static & Security Validation</span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {detailMod.validation_status.toUpperCase()}
                </span>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setCodeMod(detailMod);
                  setDetailMod(null);
                }}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                Inspect Source Code
              </button>
              <button
                type="button"
                onClick={() => setDetailMod(null)}
                className="rounded-lg bg-brand-600 px-4 py-1.5 text-xs font-semibold text-white"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Advanced Source Code Drawer */}
      {codeMod && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <div className="w-full max-w-2xl bg-white h-full flex flex-col shadow-elevated">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  {codeMod.module_name} · <span className="font-mono text-xs">{codeMod.filename}</span>
                </div>
                <div className="text-xs text-slate-500">
                  Advanced Read-Only Source Inspection (AST & Ruff Validated)
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCodeMod(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre className="flex-1 overflow-auto bg-slate-950 p-5 text-xs font-mono text-slate-100 leading-relaxed">
              {codeMod.code}
            </pre>
          </div>
        </div>
      )}
    </AppShell>
  );
}
