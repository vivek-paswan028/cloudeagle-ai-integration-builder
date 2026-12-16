from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, field_validator


class CreateIntegrationRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    app_name: str = Field(..., min_length=2, max_length=120)
    doc_url: str = Field(..., min_length=8, max_length=500)
    auth_method: str = Field(default="Auto-detect from Documentation")
    requested_data: List[str] = Field(default_factory=lambda: ["Users", "Events", "Organizations"])
    natural_language_prompt: str = Field(default="", max_length=2000)

    @field_validator("doc_url")
    @classmethod
    def validate_url_scheme(cls, v: str) -> str:
        stripped = v.strip()
        if not (stripped.startswith("https://") or stripped.startswith("http://")):
            raise ValueError("Documentation URL must start with https:// or http://")
        return stripped


class RegenerateModuleRequest(BaseModel):
    instruction: Optional[str] = Field(default=None, max_length=500)


class SandboxRunRequest(BaseModel):
    execution_mode: str = Field(default="mock")  # mock | live
    api_token: Optional[str] = Field(default=None, max_length=1000)
    simulate_rate_limit: bool = Field(default=True)
    simulate_error_recovery: bool = Field(default=True)


class SecurityApprovalRequest(BaseModel):
    approved_by: str = Field(..., min_length=2, max_length=120)
    acknowledge_scopes: bool = Field(...)
    acknowledge_data_access: bool = Field(...)
    notes: str = Field(default="", max_length=1000)


class ProductionDeployRequest(BaseModel):
    environment: str = Field(default="Production-US")  # Production-US | Production-EU
    credential_mode: str = Field(default="sandbox_demo")  # sandbox_demo | live_token
    production_token: Optional[str] = Field(default=None, max_length=1000)
    sync_schedule: str = Field(default="Every 6 hours")
    explicit_confirmation: bool = Field(...)
    deployed_by: str = Field(default="IT Administrator")


class RollbackRequest(BaseModel):
    target_version: int = Field(..., ge=1)
    actor: str = Field(default="IT Administrator")
    reason: str = Field(default="Manual rollback from Monitoring console", max_length=400)


class SyncTriggerRequest(BaseModel):
    simulate_failure: bool = Field(default=False)


class IntegrationModuleOut(BaseModel):
    id: str
    module_key: str
    module_name: str
    filename: str
    description: str
    plain_english_summary: str
    code: str
    generation_status: str
    validation_status: str
    validation_issues: List[Any]
    version: int
    updated_at: datetime

    class Config:
        from_attributes = True


class IntegrationOut(BaseModel):
    id: str
    name: str
    app_name: str
    doc_url: str
    auth_method: str
    requested_data: List[str]
    natural_language_prompt: str
    status: str
    health: str
    ai_provider_used: str
    analysis_result: Optional[Dict[str, Any]] = None
    validation_report: Optional[Dict[str, Any]] = None
    sandbox_report: Optional[Dict[str, Any]] = None
    security_review: Optional[Dict[str, Any]] = None
    deployment_config: Optional[Dict[str, Any]] = None
    active_version: int
    last_sync_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    modules: List[IntegrationModuleOut] = []

    class Config:
        from_attributes = True


class DashboardSummaryOut(BaseModel):
    total_integrations: int
    active_integrations: int
    draft_integrations: int
    failed_integrations: int
    overall_health_pct: float
    last_sync_at: Optional[datetime]
    integrations: List[IntegrationOut]
