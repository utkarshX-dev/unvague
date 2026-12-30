from typing import List, Optional
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from app.ai.groq_client import groq_service

router = APIRouter(prefix="/brief", tags=["BriefReady Analysis"])


class BriefAnalyzeRequest(BaseModel):
    request_text: str = Field(min_length=10, max_length=30000)
    model_id: Optional[str] = None


class ConfirmedFinding(BaseModel):
    id: str
    title: str
    description: str
    evidence: str
    category: str = "General"


class UnclearFinding(BaseModel):
    id: str
    title: str
    phrase: str
    explanation: str
    evidence: str
    clarification_needed: str


class MissingDecision(BaseModel):
    id: str
    title: str
    category: str
    reason: str
    clarification_needed: str


class DeliverableItem(BaseModel):
    id: str
    title: str
    description: str
    source_status: str = "confirmed"


class ClientQuestion(BaseModel):
    id: str
    question: str
    priority: str = "high"
    reason: str
    related_finding_id: str = ""


class BriefAnalysisOutput(BaseModel):
    project_title: str
    project_overview: str
    confirmed: List[ConfirmedFinding] = Field(default_factory=list)
    unclear: List[UnclearFinding] = Field(default_factory=list)
    missing: List[MissingDecision] = Field(default_factory=list)
    deliverables: List[DeliverableItem] = Field(default_factory=list)
    questions: List[ClientQuestion] = Field(default_factory=list)


@router.post("/analyze", response_model=BriefAnalysisOutput)
async def analyze_brief(payload: BriefAnalyzeRequest):
    text = payload.request_text.strip()
    if len(text) < 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a client request with at least 10 characters.",
        )

    system_prompt = (
        "You are UNVAGUE's Brief Intelligence Engine. Analyze the client request and separate "
        "what is explicitly confirmed, what is unclear/ambiguous, and what critical decisions are missing.\n\n"
        "STRICT RULES:\n"
        "1. Never invent client requirements.\n"
        "2. Every 'confirmed' and 'unclear' finding MUST include an 'evidence' field that is an EXACT verbatim substring of the client request.\n"
        "3. Never fabricate quotes for 'missing' decisions.\n"
        "4. Prioritize client questions (high | medium | low) by impact on scope, cost, and delivery."
    )

    result = await groq_service.generate_structured(
        system_prompt=system_prompt,
        user_prompt=f"CLIENT REQUEST:\n{text}",
        response_model=BriefAnalysisOutput,
        model_id=payload.model_id,
    )

    # Deterministic evidence validation against original request
    lower_text = text.lower()
    validated_confirmed = []
    downgraded_unclear = list(result.unclear)

    for item in result.confirmed:
        if item.evidence and item.evidence.strip().lower() in lower_text:
            validated_confirmed.append(item)
        else:
            downgraded_unclear.append(
                UnclearFinding(
                    id=item.id,
                    title=item.title,
                    phrase=item.description,
                    explanation="AI extracted this requirement, but exact verbatim evidence could not be verified in the source text.",
                    evidence=item.evidence or "",
                    clarification_needed=f"Please confirm: {item.description}",
                )
            )

    result.confirmed = validated_confirmed
    result.unclear = downgraded_unclear
    return result
