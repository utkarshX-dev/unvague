import json
import re
from typing import Any, Optional, Type, TypeVar
from groq import AsyncGroq
from pydantic import BaseModel
from fastapi import HTTPException
from app.core.config import get_settings

T = TypeVar("T", bound=BaseModel)


class GroqService:
    def __init__(self) -> None:
        self.settings = get_settings()
        self._client: Optional[AsyncGroq] = None

    def _get_client(self) -> AsyncGroq:
        if not self.settings.is_groq_configured:
            raise HTTPException(status_code=503, detail={"code": "GROQ_NOT_CONFIGURED", "message": "GROQ_API_KEY not configured."})
        if self._client is None:
            self._client = AsyncGroq(api_key=self.settings.GROQ_API_KEY, timeout=60.0)
        return self._client

    @staticmethod
    def _extract_json(raw_text: str) -> Any:
        text = raw_text.strip()
        if text.startswith("```"):
            text = re.sub(r"^```(?:json)?\s*", "", text)
            text = re.sub(r"\s*```$", "", text)
        return json.loads(text)

    async def generate_structured(
        self,
        system_prompt: str,
        user_prompt: str,
        response_model: Type[T],
        model_id: Optional[str] = None,
        temperature: float = 0.1,
        max_tokens: int = 4096,
    ) -> T:
        client = self._get_client()
        target_model = model_id or self.settings.DEFAULT_GROQ_MODEL
        schema_json = json.dumps(response_model.model_json_schema(), indent=2)
        full_system = f"{system_prompt}\n\nReturn ONLY valid JSON matching this schema:\n{schema_json}"

        try:
            completion = await client.chat.completions.create(
                model=target_model,
                messages=[{"role": "system", "content": full_system}, {"role": "user", "content": user_prompt}],
                temperature=temperature,
                max_tokens=max_tokens,
                response_format={"type": "json_object"},
            )
        except Exception:
            # Fallback to first available active text model on this Groq account
            models_resp = await client.models.list()
            fallback = next(
                (
                    m.id for m in models_resp.data
                    if getattr(m, "active", True)
                    and not any(x in m.id.lower() for x in ("whisper", "guard", "orpheus", "playai"))
                ),
                None,
            )
            if not fallback:
                raise HTTPException(status_code=502, detail="No active Groq text models available.")
            completion = await client.chat.completions.create(
                model=fallback,
                messages=[{"role": "system", "content": full_system}, {"role": "user", "content": user_prompt}],
                temperature=temperature,
                max_tokens=max_tokens,
                response_format={"type": "json_object"},
            )
        content = completion.choices[0].message.content or "{}"
        parsed = self._extract_json(content)
        if isinstance(parsed, list) and len(parsed) > 0 and isinstance(parsed[0], dict):
            parsed = parsed[0]
        if isinstance(parsed, dict) and response_model.__name__ in parsed and len(parsed) == 1:
            parsed = parsed[response_model.__name__]
        return response_model.model_validate(parsed)


groq_service = GroqService()
