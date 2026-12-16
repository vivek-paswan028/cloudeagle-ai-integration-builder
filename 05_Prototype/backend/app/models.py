import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship

from app.db import Base


def utcnow():
    return datetime.now(timezone.utc)


def new_uuid():
    return str(uuid.uuid4())


class Integration(Base):
    __tablename__ = "integrations"

    id = Column(String(36), primary_key=True, default=new_uuid)
    name = Column(String(200), nullable=False)
    app_name = Column(String(120), nullable=False)
    doc_url = Column(String(500), nullable=False)
    auth_method = Column(String(80), nullable=False, default="Personal Access Token / OAuth 2.1")
    requested_data = Column(JSON, nullable=False, default=list)
    natural_language_prompt = Column(Text, nullable=False, default="")

    # Lifecycle stage:
    # draft -> analyzed -> generated -> validated -> sandbox_passed / sandbox_failed -> approved -> deployed / disabled
    status = Column(String(40), nullable=False, default="draft")
    health = Column(String(40), nullable=False, default="pending")  # healthy | warning | error | pending | disabled
    ai_provider_used = Column(String(80), nullable=False, default="claude-sonnet-5-5 (deterministic-fallback)")

    analysis_result = Column(JSON, nullable=True)
    validation_report = Column(JSON, nullable=True)
    sandbox_report = Column(JSON, nullable=True)
    security_review = Column(JSON, nullable=True)
    deployment_config = Column(JSON, nullable=True)

    active_version = Column(Integer, nullable=False, default=1)
    last_sync_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    modules = relationship("IntegrationModule", back_populates="integration", cascade="all, delete-orphan")
    credentials = relationship("EncryptedCredential", back_populates="integration", cascade="all, delete-orphan")
    execution_logs = relationship("ExecutionLog", back_populates="integration", cascade="all, delete-orphan")
    versions = relationship("IntegrationVersion", back_populates="integration", cascade="all, delete-orphan")
    audit_trails = relationship("AuditTrail", back_populates="integration", cascade="all, delete-orphan")


class IntegrationModule(Base):
    __tablename__ = "integration_modules"

    id = Column(String(36), primary_key=True, default=new_uuid)
    integration_id = Column(String(36), ForeignKey("integrations.id", ondelete="CASCADE"), nullable=False)
    module_key = Column(String(60), nullable=False)
    module_name = Column(String(120), nullable=False)
    filename = Column(String(120), nullable=False)
    description = Column(Text, nullable=False)
    plain_english_summary = Column(Text, nullable=False)
    code = Column(Text, nullable=False)
    generation_status = Column(String(40), nullable=False, default="generated")
    validation_status = Column(String(40), nullable=False, default="passed")
    validation_issues = Column(JSON, nullable=False, default=list)
    version = Column(Integer, nullable=False, default=1)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    integration = relationship("Integration", back_populates="modules")


class EncryptedCredential(Base):
    __tablename__ = "encrypted_credentials"

    id = Column(String(36), primary_key=True, default=new_uuid)
    integration_id = Column(String(36), ForeignKey("integrations.id", ondelete="CASCADE"), nullable=False)
    environment = Column(String(40), nullable=False, default="sandbox")  # sandbox | production
    auth_type = Column(String(60), nullable=False, default="bearer_pat")
    encrypted_payload = Column(Text, nullable=False)
    masked_preview = Column(String(80), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    rotated_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    integration = relationship("Integration", back_populates="credentials")


class ExecutionLog(Base):
    __tablename__ = "execution_logs"

    id = Column(String(36), primary_key=True, default=new_uuid)
    integration_id = Column(String(36), ForeignKey("integrations.id", ondelete="CASCADE"), nullable=False)
    environment = Column(String(40), nullable=False, default="sandbox")
    event_type = Column(String(80), nullable=False)
    status = Column(String(30), nullable=False)  # success | warning | error
    http_status = Column(Integer, nullable=True)
    requests_made = Column(Integer, nullable=False, default=0)
    duration_ms = Column(Integer, nullable=False, default=0)
    rate_limit_remaining = Column(Integer, nullable=True)
    message = Column(Text, nullable=False)
    details = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    integration = relationship("Integration", back_populates="execution_logs")


class IntegrationVersion(Base):
    __tablename__ = "integration_versions"

    id = Column(String(36), primary_key=True, default=new_uuid)
    integration_id = Column(String(36), ForeignKey("integrations.id", ondelete="CASCADE"), nullable=False)
    version_number = Column(Integer, nullable=False)
    deployment_env = Column(String(60), nullable=False, default="Production-US")
    deployed_by = Column(String(120), nullable=False, default="SaaS Admin")
    notes = Column(Text, nullable=False, default="")
    snapshot_json = Column(JSON, nullable=False, default=dict)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    integration = relationship("Integration", back_populates="versions")


class AuditTrail(Base):
    __tablename__ = "audit_trails"

    id = Column(String(36), primary_key=True, default=new_uuid)
    integration_id = Column(String(36), ForeignKey("integrations.id", ondelete="CASCADE"), nullable=False)
    actor = Column(String(120), nullable=False, default="Business User")
    action = Column(String(120), nullable=False)
    details = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    integration = relationship("Integration", back_populates="audit_trails")
