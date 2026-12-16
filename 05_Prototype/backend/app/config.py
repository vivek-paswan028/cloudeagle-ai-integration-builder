from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "CloudEagle AI Integration Builder API"
    database_url: str = "sqlite:///./cloudeagle.db"
    vault_encryption_key: str = ""
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    # LLM Provider Abstraction (Claude Sonnet is primary proposed model)
    llm_provider: str = "anthropic"  # anthropic | openai | gemini | mock
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-sonnet-5-5"
    openai_api_key: str = ""
    openai_model: str = "gpt-6.2-sol"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-4-neon"

    # Execution & Storage
    sandbox_timeout_seconds: int = 15
    generated_dir: str = str(
        Path(__file__).resolve().parents[2] / "generated_integrations"
    )


settings = Settings()
