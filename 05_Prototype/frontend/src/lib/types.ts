export interface IntegrationModule {
  id: string;
  module_key: string;
  module_name: string;
  filename: string;
  description: string;
  plain_english_summary: string;
  code: string;
  generation_status: string;
  validation_status: string;
  validation_issues: Array<{ severity: string; rule: string; message: string }>;
  version: number;
  updated_at: string;
}

export interface DiscoveredEndpoint {
  id: string;
  method: string;
  path: string;
  resource_category: string;
  scope: string;
  plan_requirement: string;
  description: string;
  query_params: string[];
  response_key_fields: string[];
  selected_for_integration: boolean;
}

export interface Integration {
  id: string;
  name: string;
  app_name: string;
  doc_url: string;
  auth_method: string;
  requested_data: string[];
  natural_language_prompt: string;
  status: string;
  health: string;
  ai_provider_used: string;
  analysis_result?: {
    steps?: Array<{ step: string; status: string; detail: string }>;
    doc_fetch?: {
      source_mode: string;
      fetch_note: string;
      prompt_injection_safe: boolean;
      injection_alerts: Array<{ reason: string; quarantined_excerpt: string }>;
    };
    auth_analysis?: {
      methods: Array<Record<string, unknown>>;
      recommended_for_mvp: string;
    };
    discovered_endpoints?: DiscoveredEndpoint[];
    schemas?: Record<string, unknown>;
    usage_metrics_assessment?: {
      has_dedicated_analytics_endpoint: boolean;
      explanation: string;
      derivable_metrics: string[];
      unavailable_metrics: string[];
    };
    permission_explanations?: Array<{
      scope: string;
      plain_english: string;
      risk_level: string;
      data_accessed: string;
    }>;
    integration_plan?: {
      summary: string;
      package_name: string;
      modules_planned: number;
    };
  };
  validation_report?: {
    overall_status: string;
    modules_checked: number;
    passed: number;
    warnings: number;
    failed: number;
    checks_executed: string[];
  };
  sandbox_report?: {
    overall_status: string;
    execution_mode: string;
    is_mock: boolean;
    isolation_environment: string;
    summary: {
      passed: number;
      failed: number;
      warnings: number;
      api_requests_made: number;
      execution_duration_ms: number;
    };
    test_cases: Array<{ id: string; name: string; status: string; detail: string }>;
    derived_usage_preview?: {
      has_native_analytics_endpoint: boolean;
      derivation_source: string[];
      metrics: Record<string, number>;
      unavailable_metrics: string[];
    };
    execution_logs: string[];
  };
  security_review?: {
    permissions: Array<{
      scope: string;
      plain_english: string;
      risk_level: string;
      data_accessed: string;
    }>;
    auth_method: string;
    credential_storage: string;
    prompt_injection_status: string;
    static_validation_status: string;
    risks: string[];
    approved: boolean;
    approved_by?: string | null;
    approved_at?: string | null;
    approval_notes?: string;
  };
  deployment_config?: {
    environment: string;
    credential_mode: string;
    credential_preview: string;
    sync_schedule: string;
    deployed_by: string;
    deployed_at?: string;
  };
  active_version: number;
  last_sync_at?: string | null;
  created_at: string;
  updated_at: string;
  modules: IntegrationModule[];
}

export interface DashboardSummary {
  total_integrations: number;
  active_integrations: number;
  draft_integrations: number;
  failed_integrations: number;
  overall_health_pct: number;
  last_sync_at: string | null;
  integrations: Integration[];
}

export interface MonitoringResponse {
  integration_id: string;
  status: string;
  health: string;
  active_version: number;
  last_sync_at: string | null;
  deployment_config?: Integration["deployment_config"];
  metrics: {
    total_executions: number;
    api_failures: number;
    auth_errors: number;
    rate_limit_violations: number;
  };
  execution_logs: Array<{
    id: string;
    environment: string;
    event_type: string;
    status: string;
    http_status?: number | null;
    requests_made: number;
    duration_ms: number;
    rate_limit_remaining?: number | null;
    message: string;
    created_at: string;
  }>;
  versions: Array<{
    id: string;
    version_number: number;
    deployment_env: string;
    deployed_by: string;
    notes: string;
    is_active: boolean;
    created_at: string;
  }>;
  audit_trails: Array<{
    id: string;
    actor: string;
    action: string;
    details: Record<string, unknown>;
    created_at: string;
  }>;
}
