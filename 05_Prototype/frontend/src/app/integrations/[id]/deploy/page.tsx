"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Rocket,
  RotateCcw,
  Server,
} from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { WorkflowStepper } from "@/components/WorkflowStepper";
import { api } from "@/lib/api";
import type { Integration } from "@/lib/types";

export default function ProductionDeployPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<Integration | null>(null);
  const [loading, setLoading] = useState(true);
  const [env, setEnv] = useState("Production-US");
  const [credMode, setCredMode] = useState("sandbox_demo");
  const [prodToken, setProdToken] = useState("");
  const [schedule, setSchedule] = useState("Every 6 hours");
  const [confirmed, setConfirmed] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        setItem(await api.getIntegration(params.id));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load deployment page");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id]);

  const handleDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;
    setDeploying(true);
    setError(null);
    try {
      const updated = await api.deployProduction(item.id, {
        environment: env,
        credential_mode: credMode,
        production_token: credMode === "live_token" ? prodToken : undefined,
        sync_schedule: schedule,
        explicit_confirmation: confirmed,
        deployed_by: item.security_review?.approved_by || "IT Administrator",
      });
      setItem(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deployment failed");
    } finally {
      setDeploying(false);
    }
  };

  const securityApproved = Boolean(item?.security_review?.approved);

  return (
    <AppShell>
      {item && (
        <WorkflowStepper integrationId={item.id} currentStep="deploy" status={item.status} />
      )}

      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Production Deployment
            </h1>
            {item && <StatusBadge value={item.status} />}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Stage 3 Gate: Final configuration review, encrypted credential binding, and explicit release confirmation.
          </p>
        </div>

        {item?.status === "deployed" && (
          <Link
            href={`/integrations/${item.id}/monitor`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            Open Live Monitoring
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {!securityApproved && !loading && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-center justify-between">
          <span>
            <strong>Mandatory Gate:</strong> Security & Permissions Approval must be completed before deploying to production.
          </span>
          {item && (
            <Link
              href={`/integrations/${item.id}/security`}
              className="rounded-lg bg-white px-3 py-1.5 font-semibold text-amber-800 border border-amber-200"
            >
              Complete Security Review
            </Link>
          )}
        </div>
      )}

      {item?.status === "deployed" && (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-700 mt-0.5" />
            <div className="text-xs text-emerald-950">
              <div className="font-semibold text-sm">
                Deployed to {item.deployment_config?.environment} (Version v{item.active_version})
              </div>
              <div className="mt-0.5 text-emerald-800">
                Schedule: {item.deployment_config?.sync_schedule} · Credential: {item.deployment_config?.credential_preview}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push(`/integrations/${item.id}/monitor`)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-emerald-800 border border-emerald-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Version & Rollback Console
            </button>
          </div>
        </div>
      )}

      {!loading && item && (
        <form
          onSubmit={handleDeploy}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-card space-y-6"
        >
          {/* Final Configuration Review */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-xl bg-slate-50 p-4 border border-slate-100 text-xs">
            <div>
              <div className="text-slate-500">Integration</div>
              <div className="mt-1 font-semibold text-slate-900">{item.name}</div>
            </div>
            <div>
              <div className="text-slate-500">Validated Modules</div>
              <div className="mt-1 font-semibold text-slate-900">{item.modules.length} modules ready</div>
            </div>
            <div>
              <div className="text-slate-500">Security Sign-Off</div>
              <div className="mt-1 font-semibold text-emerald-700">
                {item.security_review?.approved
                  ? `Approved by ${item.security_review.approved_by}`
                  : "Pending Approval"}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
                <Server className="h-3.5 w-3.5 text-brand-600" />
                Production Environment
              </label>
              <select
                value={env}
                onChange={(e) => setEnv(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm"
              >
                <option value="Production-US">Production-US (us-east-1)</option>
                <option value="Production-EU">Production-EU (eu-central-1 GDPR)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Synchronization Schedule
              </label>
              <select
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm"
              >
                <option value="Every 1 hour">Every 1 hour</option>
                <option value="Every 6 hours">Every 6 hours (Recommended)</option>
                <option value="Daily at 02:00 UTC">Daily at 02:00 UTC</option>
              </select>
            </div>
          </div>

          {/* Production Credential Connection */}
          <div className="space-y-3">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <KeyRound className="h-3.5 w-3.5 text-brand-600" />
              Production Credential Connection
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCredMode("sandbox_demo")}
                className={`rounded-xl border p-3.5 text-left text-xs ${
                  credMode === "sandbox_demo"
                    ? "border-brand-500 bg-brand-50/70"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="font-semibold text-slate-900">
                  Demo Vault Credential (Mock Production)
                </div>
                <div className="mt-1 text-slate-500">
                  Uses realistic simulated Calendly API v2 responses without external credentials.
                </div>
              </button>
              <button
                type="button"
                onClick={() => setCredMode("live_token")}
                className={`rounded-xl border p-3.5 text-left text-xs ${
                  credMode === "live_token"
                    ? "border-brand-500 bg-brand-50/70"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="font-semibold text-slate-900">
                  Live Calendly Production Token
                </div>
                <div className="mt-1 text-slate-500">
                  Encrypted with Fernet AES-128-CBC + HMAC-SHA256 before vault storage.
                </div>
              </button>
            </div>

            {credMode === "live_token" && (
              <input
                type="password"
                value={prodToken}
                onChange={(e) => setProdToken(e.target.value)}
                placeholder="Enter production Calendly Personal Access Token or OAuth Bearer token..."
                className="w-full max-w-lg rounded-lg border border-slate-200 px-3.5 py-2 text-sm"
              />
            )}
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer pt-2 border-t border-slate-100">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-brand-600"
            />
            <span>
              I explicitly confirm deploying <strong>{item.name}</strong> to{" "}
              <strong>{env}</strong>. I understand I can pause or roll back to any previous version from the Monitoring dashboard.
            </span>
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={deploying || !securityApproved || !confirmed}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
            >
              <Rocket className="h-4 w-4" />
              {deploying ? "Deploying Integration..." : "Confirm & Deploy to Production"}
            </button>
          </div>
        </form>
      )}
    </AppShell>
  );
}
