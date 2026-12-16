"use client";

import Link from "next/link";
import { Check } from "lucide-react";

const STEPS = [
  { key: "analysis", label: "1. AI Analysis", path: "analysis" },
  { key: "modules", label: "2. Modules", path: "modules" },
  { key: "sandbox", label: "3. Sandbox Test", path: "sandbox" },
  { key: "security", label: "4. Security Review", path: "security" },
  { key: "deploy", label: "5. Production Deploy", path: "deploy" },
  { key: "monitor", label: "6. Monitoring", path: "monitor" },
];

export function WorkflowStepper({
  integrationId,
  currentStep,
  status,
}: {
  integrationId: string;
  currentStep: string;
  status?: string;
}) {
  const currentIdx = STEPS.findIndex((s) => s.key === currentStep);

  return (
    <div className="mb-6 rounded-xl border border-slate-200 bg-white p-3 shadow-card overflow-x-auto">
      <div className="flex items-center justify-between gap-2 min-w-[640px]">
        {STEPS.map((step, idx) => {
          const isCurrent = step.key === currentStep;
          const isDone =
            idx < currentIdx ||
            (status === "deployed" && step.key !== "monitor");

          return (
            <Link
              key={step.key}
              href={`/integrations/${integrationId}/${step.path}`}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                isCurrent
                  ? "bg-brand-600 text-white shadow-sm"
                  : isDone
                  ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {isDone && !isCurrent && <Check className="h-3.5 w-3.5 text-emerald-600" />}
              <span>{step.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
