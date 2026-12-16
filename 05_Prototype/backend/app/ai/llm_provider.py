import json
from abc import ABC, abstractmethod
from typing import Any, Dict, Optional

from app.config import settings


class BaseLLMClient(ABC):
    provider_label: str = "base"

    @abstractmethod
    async def generate_structured_json(self, system_prompt: str, user_prompt: str) -> Dict[str, Any]:
        raise NotImplementedError


class AnthropicSonnetClient(BaseLLMClient):
    """Primary proposed LLM: Anthropic Claude Sonnet with structured output support."""

    def __init__(self, api_key: str, model: str):
        self.api_key = api_key
        self.model = model
        self.provider_label = f"anthropic:{model}"

    async def generate_structured_json(self, system_prompt: str, user_prompt: str) -> Dict[str, Any]:
        import anthropic

        client = anthropic.AsyncAnthropic(api_key=self.api_key)
        msg = await client.messages.create(
            model=self.model,
            max_tokens=2048,
            system=system_prompt + "\nRespond strictly with valid JSON.",
            messages=[{"role": "user", "content": user_prompt}],
        )
        text = msg.content[0].text
        return json.loads(_extract_json_block(text))


class OpenAIGPTClient(BaseLLMClient):
    """Alternative LLM adapter: OpenAI GPT."""

    def __init__(self, api_key: str, model: str):
        self.api_key = api_key
        self.model = model
        self.provider_label = f"openai:{model}"

    async def generate_structured_json(self, system_prompt: str, user_prompt: str) -> Dict[str, Any]:
        import openai

        client = openai.AsyncOpenAI(api_key=self.api_key)
        resp = await client.chat.completions.create(
            model=self.model,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        )
        return json.loads(resp.choices[0].message.content or "{}")


class GoogleGeminiClient(BaseLLMClient):
    """Alternative LLM adapter: Google Gemini."""

    def __init__(self, api_key: str, model: str):
        self.api_key = api_key
        self.model = model
        self.provider_label = f"gemini:{model}"

    async def generate_structured_json(self, system_prompt: str, user_prompt: str) -> Dict[str, Any]:
        from google import genai

        client = genai.Client(api_key=self.api_key)
        resp = client.models.generate_content(
            model=self.model,
            contents=f"{system_prompt}\n\n{user_prompt}\n\nReturn valid JSON only.",
        )
        return json.loads(_extract_json_block(resp.text or "{}"))


class DeterministicFallbackLLM(BaseLLMClient):
    """
    Offline/Mock AI synthesizer used when no external LLM API key is configured.
    Ensures the full MVP workflow operates deterministically and transparently.
    """

    def __init__(self, configured_model: str):
        self.provider_label = f"{configured_model} (deterministic-fallback-mode)"

    async def generate_structured_json(self, system_prompt: str, user_prompt: str) -> Dict[str, Any]:
        return {"mode": "deterministic_fallback", "note": "Synthesized via verified OpenAPI contract rules."}


def _extract_json_block(raw: str) -> str:
    cleaned = raw.strip()
    if "```json" in cleaned:
        cleaned = cleaned.split("```json", 1)[1].split("```", 1)[0].strip()
    elif "```" in cleaned:
        cleaned = cleaned.split("```", 1)[1].split("```", 1)[0].strip()
    return cleaned


def get_llm_client(provider_override: Optional[str] = None) -> BaseLLMClient:
    provider = (provider_override or settings.llm_provider).lower()
    if provider == "anthropic" and settings.anthropic_api_key:
        return AnthropicSonnetClient(settings.anthropic_api_key, settings.anthropic_model)
    if provider == "openai" and settings.openai_api_key:
        return OpenAIGPTClient(settings.openai_api_key, settings.openai_model)
    if provider == "gemini" and settings.gemini_api_key:
        return GoogleGeminiClient(settings.gemini_api_key, settings.gemini_model)
    return DeterministicFallbackLLM(settings.anthropic_model)
