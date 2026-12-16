"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Info,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { WorkflowStepper } from "@/components/WorkflowStepper";
import { api } from "@/lib/api";
import type { Integration } from "@/lib/types";

export default function AnalysisPage() {
  const params = useParams<{ id: string }>();
  const [item, setItem] = useState<Integration | null>(null);
  const [loading, setLoading] = useState(true);
  const [rerunning, setRerunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getIntegration(params.id);
      setItem(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load integration analysis");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const handleReanalyze = async () => {
    if (!item) return;
    setRerunning(true);
    setError(null);
    try {
      const updated = await api.analyzeAndGenerate(item.id);
      setItem(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setRerunning(false);
    }
  };

  const analysis = item?.analysis_result;

  return (
    <AppShell>
      {item && (
        <WorkflowStepper integrationId={item.id} currentStep="analysis" status={item.status} />
      )}

      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              AI Documentation Analysis
            </h1>
            {item && <StatusBadge value={item.status} />}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {item
              ? `${item.name} · ${item.doc_url}`
              : "Inspecting API documentation, authentication, schemas, pagination, and rate limits."}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleReanalyze}
            disabled={rerunning || loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${rerunning ? "animate-spin" : ""}`} />
            {rerunning ? "Re-analyzing..." : "Re-run AI Analysis"}
          </button>
          {item && (
            <Link
              href={`/integrations/${item.id}/modules`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-700"
            >
              View Generated Modules
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading AI analysis workflow...
        </div>
      ) : !analysis ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            This integration is still in draft state. Run AI Documentation Analysis to inspect endpoints.
          </p>
          <button
            type="button"
            onClick={handleReanalyze}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
          >
            <Sparkles className="h-4 w-4" />
            Analyze Documentation Now
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Provenance & Prompt Injection Guard Banner */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-emerald-700 mt-0.5 shrink-0" />
              <div className="text-xs text-emerald-900">
                <div className="font-semibold">
                  Untrusted Documentation Sanitized · Source: {analysis.doc_fetch?.source_mode}
                </div>
                <div className="text-emerald-700 mt-0.5">{analysis.doc_fetch?.fetch_note}</div>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-white px-3 py-1 text-[11px] font-medium text-emerald-700 border border-emerald-200">
              AI Engine: {item?.ai_provider_used}
            </span>
          </div>

          {/* 8-Step AI Pipeline Progress */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">
              AI Analysis Pipeline Stages
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {analysis.steps?.map((st, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-slate-800">{st.step}</div>
                    <div className="mt-0.5 text-xs text-slate-500 leading-relaxed">{st.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Honest Calendly Usage Metrics Capability Notice */}
          {analysis.usage_metrics_assessment && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-5">
              <div className="flex items-start gap-3">
                <Info className="h-5 w-5 text-amber-700 mt-0.5 shrink-0" />
                <div className="space-y-2 text-xs text-amber-950">
                  <div className="font-semibold text-sm">
                    Usage Metrics Transparency: Derived vs. Unavailable Metrics
                  </div>
                  <p className="leading-relaxed text-amber-900">
                    {analysis.usage_metrics_assessment.explanation}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    <div className="rounded-lg bg-white/80 p-3 border border-amber-200/80">
                      <div className="font-semibold text-emerald-800 mb-1">
                        Derivable from Verified Endpoints
                      </div>
                      <ul className="list-disc pl-4 space-y-1 text-slate-700">
                        {analysis.usage_metrics_assessment.derivable_metrics.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-lg bg-white/80 p-3 border border-amber-200/80">
                      <div className="font-semibold text-rose-800 mb-1">
                        Not Exposed by Calendly API v2
                      </div>
                      <ul className="list-disc pl-4 space-y-1 text-slate-700">
                        {analysis.usage_metrics_assessment.unavailable_metrics.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Discovered Endpoints Table */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-card overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-sm font-semibold text-slate-900">
                Discovered Verified API Endpoints
              </h2>
              <p className="text-xs text-slate-500">
                Mapped strictly from official API documentation with required scopes and plan tiers.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Endpoint</th>
                    <th className="px-4 py-3">Resource</th>
                    <th className="px-4 py-3">Scope</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Purpose</th>
                    <th className="px-4 py-3">Included</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analysis.discovered_endpoints?.map((ep) => (
                    <tr key={ep.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                        <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700 mr-1.5">
                          {ep.method}
                        </span>
                        {ep.path}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{ep.resource_category}</td>
                      <td className="px-4 py-3 font-mono text-slate-600">{ep.scope}</td>
                      <td className="px-4 py-3 text-slate-600">{ep.plan_requirement}</td>
                      <td className="px-4 py-3 text-slate-600 max-w-xs">{ep.description}</td>
                      <td className="px-4 py-3">
                        {ep.selected_for_integration ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                            Selected
                          </span>
                        ) : (
                          <span className="text-slate-400">Optional</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
