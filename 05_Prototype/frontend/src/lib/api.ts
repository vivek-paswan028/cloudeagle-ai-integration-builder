import type { DashboardSummary, Integration, MonitoringResponse } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errJson = await res.json();
      detail = errJson.detail || detail;
    } catch {
      // ignore json parse failure
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getDashboard: (search = "") =>
    request<DashboardSummary>(`/api/dashboard${search ? `?search=${encodeURIComponent(search)}` : ""}`),

  createIntegration: (payload: {
    name: string;
    app_name: string;
    doc_url: string;
    auth_method: string;
    requested_data: string[];
    natural_language_prompt: string;
  }) =>
    request<Integration>("/api/integrations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getIntegration: (id: string) => request<Integration>(`/api/integrations/${id}`),

  analyzeAndGenerate: (id: string) =>
    request<Integration>(`/api/integrations/${id}/analyze-and-generate`, {
      method: "POST",
    }),

  regenerateModule: (id: string, moduleId: string, instruction?: string) =>
    request<Integration>(`/api/integrations/${id}/modules/${moduleId}/regenerate`, {
      method: "POST",
      body: JSON.stringify({ instruction: instruction || null }),
    }),

  runSandboxTests: (
    id: string,
    payload: { execution_mode: "mock" | "live"; api_token?: string }
  ) =>
    request<Integration>(`/api/integrations/${id}/sandbox-test`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  approveSecurity: (
    id: string,
    payload: {
      approved_by: string;
      acknowledge_scopes: boolean;
      acknowledge_data_access: boolean;
      notes: string;
    }
  ) =>
    request<Integration>(`/api/integrations/${id}/security-approve`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deployProduction: (
    id: string,
    payload: {
      environment: string;
      credential_mode: string;
      production_token?: string;
      sync_schedule: string;
      explicit_confirmation: boolean;
      deployed_by: string;
    }
  ) =>
    request<Integration>(`/api/integrations/${id}/deploy`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMonitoring: (id: string) => request<MonitoringResponse>(`/api/integrations/${id}/monitoring`),

  triggerSync: (id: string, simulateFailure = false) =>
    request<Integration>(`/api/integrations/${id}/sync`, {
      method: "POST",
      body: JSON.stringify({ simulate_failure: simulateFailure }),
    }),

  toggleStatus: (id: string) =>
    request<Integration>(`/api/integrations/${id}/toggle-status`, {
      method: "POST",
    }),

  rollbackVersion: (id: string, targetVersion: number) =>
    request<Integration>(`/api/integrations/${id}/rollback`, {
      method: "POST",
      body: JSON.stringify({ target_version: targetVersion }),
    }),
};
