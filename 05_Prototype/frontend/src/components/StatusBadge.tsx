import React from "react";

const STYLES: Record<string, string> = {
  deployed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  healthy: "bg-emerald-50 text-emerald-700 border-emerald-200",
  passed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  sandbox_passed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  approved: "bg-indigo-50 text-indigo-700 border-indigo-200",
  validated: "bg-indigo-50 text-indigo-700 border-indigo-200",
  generated: "bg-blue-50 text-blue-700 border-blue-200",
  draft: "bg-slate-100 text-slate-700 border-slate-200",
  pending: "bg-slate-100 text-slate-600 border-slate-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  disabled: "bg-slate-100 text-slate-500 border-slate-200",
  failed: "bg-rose-50 text-rose-700 border-rose-200",
  sandbox_failed: "bg-rose-50 text-rose-700 border-rose-200",
  error: "bg-rose-50 text-rose-700 border-rose-200",
};

const LABELS: Record<string, string> = {
  deployed: "Active in Production",
  sandbox_passed: "Sandbox Passed",
  sandbox_failed: "Sandbox Failed",
  validated: "Code Validated",
  approved: "Security Approved",
  healthy: "Healthy",
  pending: "In Setup",
  draft: "Draft",
  disabled: "Disabled",
  failed: "Failed",
  error: "Error",
  warning: "Warning",
  passed: "Passed",
  generated: "Generated",
};

export function StatusBadge({ value }: { value: string }) {
  const key = (value || "pending").toLowerCase();
  const cls = STYLES[key] || "bg-slate-100 text-slate-700 border-slate-200";
  const label = LABELS[key] || value;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          key === "deployed" || key === "healthy" || key === "passed" || key === "sandbox_passed"
            ? "bg-emerald-500"
            : key === "failed" || key === "error" || key === "sandbox_failed"
            ? "bg-rose-500"
            : key === "warning"
            ? "bg-amber-500"
            : key === "approved" || key === "validated"
            ? "bg-indigo-500"
            : "bg-slate-400"
        }`}
      />
      {label}
    </span>
  );
}
