"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Lock, Sparkles, Wand2 } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";

const DATA_OPTIONS = [
  { id: "Users", desc: "Member profiles, emails, roles" },
  { id: "Events", desc: "Scheduled meetings & invitee status" },
  { id: "Activities", desc: "Audit & activity log entries (Enterprise)" },
  { id: "Usage Metrics", desc: "Seat utilization & booking volume" },
  { id: "Organizations", desc: "Organization plan, stage & memberships" },
  { id: "Event Types", desc: "Configured booking templates" },
];

const CALENDLY_PRESET = {
  name: "Calendly SaaS Ops Integration",
  app_name: "Calendly",
  doc_url: "https://developer.calendly.com/api-docs/4b402d5ab3edd-calendly-developer",
  auth_method: "Personal Access Token / OAuth 2.1",
  requested_data: ["Users", "Events", "Activities", "Usage Metrics", "Organizations"],
  natural_language_prompt:
    "Retrieve all users, their email addresses, scheduled events, and activity data.",
};

export default function CreateIntegrationPage() {
  const router = useRouter();
  const [name, setName] = useState(CALENDLY_PRESET.name);
  const [appName, setAppName] = useState(CALENDLY_PRESET.app_name);
  const [docUrl, setDocUrl] = useState(CALENDLY_PRESET.doc_url);
  const [authMethod, setAuthMethod] = useState(CALENDLY_PRESET.auth_method);
  const [selectedData, setSelectedData] = useState<string[]>(CALENDLY_PRESET.requested_data);
  const [prompt, setPrompt] = useState(CALENDLY_PRESET.natural_language_prompt);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleData = (item: string) => {
    setSelectedData((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const applyCalendlyPreset = () => {
    setName(CALENDLY_PRESET.name);
    setAppName(CALENDLY_PRESET.app_name);
    setDocUrl(CALENDLY_PRESET.doc_url);
    setAuthMethod(CALENDLY_PRESET.auth_method);
    setSelectedData(CALENDLY_PRESET.requested_data);
    setPrompt(CALENDLY_PRESET.natural_language_prompt);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !appName.trim() || !docUrl.trim()) {
      setError("Please provide an Integration Name, Application Name, and API Documentation URL.");
      return;
    }
    if (selectedData.length === 0) {
      setError("Select at least one data resource to retrieve.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createIntegration({
        name: name.trim(),
        app_name: appName.trim(),
        doc_url: docUrl.trim(),
        auth_method: authMethod,
        requested_data: selectedData,
        natural_language_prompt: prompt.trim(),
      });
      await api.analyzeAndGenerate(created.id);
      router.push(`/integrations/${created.id}/analysis`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze documentation");
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Create New Integration
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Provide an API documentation link and describe what business data you need — no coding required.
            </p>
          </div>
          <button
            type="button"
            onClick={applyCalendlyPreset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-medium text-brand-700 hover:bg-brand-100"
          >
            <Wand2 className="h-3.5 w-3.5" />
            Load Calendly Preset
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-card"
        >
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Integration Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Calendly SaaS Ops Integration"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Application Name
              </label>
              <input
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                placeholder="e.g., Calendly"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              API Documentation URL
            </label>
            <input
              type="url"
              value={docUrl}
              onChange={(e) => setDocUrl(e.target.value)}
              placeholder="https://developer.calendly.com/api-docs/..."
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500">
              <Lock className="h-3 w-3 text-emerald-600" />
              Protected against SSRF & prompt injection: external docs are sanitized as untrusted input.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Authentication Method
            </label>
            <select
              value={authMethod}
              onChange={(e) => setAuthMethod(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="Personal Access Token / OAuth 2.1">
                Personal Access Token / OAuth 2.1 (Recommended for Calendly)
              </option>
              <option value="Auto-detect from Documentation">Auto-detect from Documentation</option>
              <option value="OAuth 2.1 Authorization Code">OAuth 2.1 Authorization Code</option>
              <option value="API Key / Bearer Token">API Key / Bearer Token</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Data to Retrieve
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DATA_OPTIONS.map((opt) => {
                const active = selectedData.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleData(opt.id)}
                    className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                      active
                        ? "border-brand-500 bg-brand-50/70 ring-1 ring-brand-500/30"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        active
                          ? "border-brand-600 bg-brand-600 text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-800">{opt.id}</div>
                      <div className="text-[11px] text-slate-500">{opt.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              What data would you like to retrieve from this application?
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Retrieve all users, their email addresses, scheduled events, and activity data."
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-xs text-slate-500">
              Next: AI will validate docs, map endpoints, and generate modules for sandbox testing.
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {submitting ? "Analyzing Documentation..." : "Analyze Documentation"}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
