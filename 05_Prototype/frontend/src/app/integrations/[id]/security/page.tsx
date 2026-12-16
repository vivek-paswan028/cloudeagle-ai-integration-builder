"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  ShieldCheck,
} from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { WorkflowStepper } from "@/components/WorkflowStepper";
import { api } from "@/lib/api";
import type { Integration } from "@/lib/types";

export default function SecurityReviewPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<Integration | null>(null);
  const [loading, setLoading] = useState(true);
  const [approver, setApprover] = useState("Alex Rivera (IT Operations Admin)");
  const [ackScopes, setAckScopes] = useState(false);
  const [ackData, setAckData] = useState(false);
  const [notes, setNotes] = useState("Reviewed least-privilege read scopes and sandbox test results.");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        setItem(await api.getIntegration(params.id));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load security review");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id]);

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;
    setSubmitting(true);
    setError(null);
    try {
      const updated = await api.approveSecurity(item.id, {
        approved_by: approver,
        acknowledge_scopes: ackScopes,
        acknowledge_data_access: ackData,
        notes,
      });
      setItem(updated);
      router.push(`/integrations/${item.id}/deploy`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed");
      setSubmitting(false);
    }
  };

  const review = item?.security_review;
  const sandboxPassed = item?.sandbox_report?.overall_status === "passed";

  return (
    <AppShell>
      {item && (
        <WorkflowStepper integrationId={item.id} currentStep="security" status={item.status} />
      )}

      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Security & Permissions Review
            </h1>
            {item && <StatusBadge value={review?.approved ? "approved" : item.status} />}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Review requested permissions in plain English and explicitly approve before production deployment.
          </p>
        </div>
        {review?.approved && item && (
          <Link
            href={`/integrations/${item.id}/deploy`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Proceed to Deployment
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {!sandboxPassed && !loading && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-center justify-between gap-3">
          <span>
            <strong>Stage 2 Gate:</strong> Sandbox testing must pass before Security Approval can be submitted.
          </span>
          {item && (
            <Link
              href={`/integrations/${item.id}/sandbox`}
              className="rounded-lg bg-white px-3 py-1.5 font-semibold text-amber-800 border border-amber-200"
            >
              Go to Sandbox Testing
            </Link>
          )}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading security review...
        </div>
      ) : review ? (
        <div className="space-y-6">
          {/* Security Safeguards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <KeyRound className="h-4 w-4 text-brand-600" />
                Authentication Method
              </div>
              <div className="mt-2 text-sm font-medium text-slate-900">{review.auth_method}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <Lock className="h-4 w-4 text-emerald-600" />
                Credential Storage Status
              </div>
              <div className="mt-2 text-xs text-slate-600 leading-relaxed">
                {review.credential_storage}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Security Validation Results
              </div>
              <div className="mt-2 text-xs text-slate-600">
                Prompt Injection: <strong>{review.prompt_injection_status}</strong>
                <br />
                Static AST & Ruff: <strong>{review.static_validation_status.toUpperCase()}</strong>
              </div>
            </div>
          </div>

          {/* Plain-English Requested API Permissions */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-card overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-sm font-semibold text-slate-900">
                Requested API Permissions & Data Access Scope
              </h2>
              <p className="text-xs text-slate-500">
                Read-only least-privilege scopes translated into business-friendly language.
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {review.permissions.map((p, idx) => (
                <div key={idx} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                        {p.scope}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        Risk: {p.risk_level}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-800">{p.plain_english}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Data accessed: {p.data_accessed}
                    </p>
                  </div>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                </div>
              ))}
            </div>
          </div>

          {/* Potential Risks */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-950 mb-2">
              <AlertCircle className="h-4 w-4 text-amber-700" />
              Disclosed Risks & Operational Notes
            </div>
            <ul className="list-disc pl-5 space-y-1 text-xs text-amber-900">
              {review.risks.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>

          {/* Explicit Customer Approval Form */}
          <form
            onSubmit={handleApprove}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-card space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900">
              Explicit Customer Security Approval
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Approving Administrator Name
              </label>
              <input
                type="text"
                value={approver}
                onChange={(e) => setApprover(e.target.value)}
                className="w-full max-w-md rounded-lg border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={ackScopes}
                onChange={(e) => setAckScopes(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-brand-600"
              />
              <span>
                I have reviewed the read-only API scopes and understand what data CloudEagle will retrieve from {item?.app_name}.
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={ackData}
                onChange={(e) => setAckData(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-brand-600"
              />
              <span>
                I confirm sandbox tests passed and authorize advancing this integration to Stage 3 Production Deployment.
              </span>
            </label>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Approval Audit Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={submitting || !sandboxPassed || !ackScopes || !ackData}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
              >
                <ShieldCheck className="h-4 w-4" />
                {submitting ? "Recording Approval..." : "Approve Security & Continue to Deploy"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </AppShell>
  );
}
