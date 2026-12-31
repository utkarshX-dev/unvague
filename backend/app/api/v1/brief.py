import io
import re
from typing import List, Optional
from fastapi import APIRouter, File, HTTPException, Response, UploadFile, status
from pydantic import BaseModel, Field
from pypdf import PdfReader
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable
from app.ai.groq_client import groq_service

router = APIRouter(prefix="/brief", tags=["BriefReady Analysis"])


class BriefAnalyzeRequest(BaseModel):
    request_text: str = Field(min_length=10, max_length=30000)
    model_id: Optional[str] = None
    previous_analysis: Optional[dict] = None


class BriefChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=4000)
    analysis: dict


class BriefChatResponse(BaseModel):
    answer: str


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
    source_finding_id: Optional[str] = None


class OutOfScopeItem(BaseModel):
    id: str
    title: str
    description: str
    evidence: str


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
    out_of_scope: List[OutOfScopeItem] = Field(default_factory=list)


VAGUE_LANGUAGE = re.compile(
    r"\b(?:soon|simple|clean|limited|modern|fast|asap|quickly|quick|"
    r"professional|easy|intuitive|user[- ]friendly)\b",
    re.IGNORECASE,
)
BUDGET_LANGUAGE = re.compile(r"\b(?:budget|cost|price|spend|afford)\b", re.IGNORECASE)
EXPLICIT_EXCLUSION = re.compile(
    r"\b(?:out of scope|not now|not at this stage|not needed|not required|"
    r"not included|not in scope|not planned|no\s+\w+(?:\s+\w+){0,2}\s+"
    r"(?:needed|required|planned|for now)|later.{0,40}but not now)\b",
    re.IGNORECASE,
)
DEADLINE_QUESTION = re.compile(r"\b(?:deadline|date|launch|due|when|timeline)\b", re.IGNORECASE)
BUDGET_QUESTION = re.compile(r"\b(?:budget|cost|price|spend|afford)\b", re.IGNORECASE)
BOOKING_RULE_QUESTION = re.compile(
    r"\b(?:booking|book|capacity|cancel|cancellation|login|log in|class size|waitlist)\b",
    re.IGNORECASE,
)


def _has_exact_evidence(evidence: str, request_text: str) -> bool:
    return bool(evidence.strip()) and evidence.strip() in request_text


def _is_explicitly_excluded(evidence: str) -> bool:
    return bool(EXPLICIT_EXCLUSION.search(evidence))


def _clarification_for_vague_phrase(phrase: str) -> str:
    if BUDGET_LANGUAGE.search(phrase):
        return "What approximate budget range should we plan for?"
    if re.search(r"\b(?:soon|asap|quickly|quick)\b", phrase, re.IGNORECASE):
        return "What is the target launch date?"
    if re.search(r"\bflyer\b", phrase, re.IGNORECASE):
        return "Could you share the flyer and point out what you like about its colors, font, or layout?"
    return f"Could you clarify what you mean by {phrase.strip()!r}?"


def _finding_to_unclear(item: ConfirmedFinding) -> UnclearFinding:
    return UnclearFinding(
        id=item.id,
        title=item.title,
        phrase=item.evidence.strip(),
        explanation="This wording is subjective or does not define a measurable scope.",
        evidence=item.evidence.strip(),
        clarification_needed=_clarification_for_vague_phrase(item.evidence),
    )


def _deduplicate_budget_decisions(
    missing: List[MissingDecision], unclear: List[UnclearFinding]
) -> List[MissingDecision]:
    budget_is_unclear = any(
        BUDGET_LANGUAGE.search(f"{item.title} {item.phrase} {item.clarification_needed}")
        for item in unclear
    )
    if not budget_is_unclear:
        return missing
    return [
        item
        for item in missing
        if not BUDGET_LANGUAGE.search(
            f"{item.title} {item.reason} {item.clarification_needed}"
        )
    ]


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
        "explicitly confirmed requirements, vague/ambiguous wording, missing decisions, and explicit "
        "out-of-scope items.\n\n"
        "STRICT RULES:\n"
        "1. Never invent client requirements.\n"
        "2. Every confirmed, unclear, and out-of-scope item MUST include an exact, case-sensitive, "
        "verbatim evidence substring from the client request.\n"
        "3. Words such as soon, simple, clean, limited, modern, fast, ASAP, quickly, professional, "
        "easy, or intuitive are vague: do not classify a requirement containing them as confirmed.\n"
        "4. Put explicitly deferred or excluded work (for example 'not now', 'not needed', or "
        "'out of scope') into out_of_scope, never confirmed or unclear.\n"
        "5. Never fabricate quotes for missing decisions. Do not duplicate one decision across "
        "unclear and missing (especially a limited budget).\n"
        "6. Create deliverables only from confirmed features. Each deliverable MUST set "
        "source_finding_id to the id of the confirmed finding it implements; never create a "
        "deliverable from unclear, missing, or out-of-scope items. Put the primary requested "
        "product/deliverable first in the confirmed list.\n"
        "7. Generate concise, single-issue client questions, ordered by high/medium/low impact. "
        "Put deadline, budget, and booking/business rules first. Return at most 12 questions so "
        "the first six can be sent now and the rest reviewed later. Each question must ask one "
        "thing, be short, and end with a question mark.\n"
        "8. Check for missing decisions about authentication, cancellation and capacity rules, "
        "who updates schedules and how, domain/hosting ownership, promised asset delivery dates, "
        "and the client's definition of done whenever relevant to the request."
    )

    user_prompt = f"CLIENT REQUEST:\n{text}"
    if payload.previous_analysis:
        import json
        user_prompt = (
            f"PREVIOUS ANALYSIS (preserve confirmed items unless contradicted, and resolve any unclear/missing items answered by the new info):\n"
            f"{json.dumps(payload.previous_analysis)[:12000]}\n\n"
            f"UPDATED CLIENT REQUEST (including new information):\n{text}"
        )

    result = await groq_service.generate_structured(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        response_model=BriefAnalysisOutput,
        model_id=payload.model_id,
    )

    # Apply deterministic source-evidence, vagueness, and exclusion checks.
    validated_confirmed = []
    validated_unclear = []
    validated_missing = list(result.missing)
    out_of_scope = [
        item
        for item in result.out_of_scope
        if _has_exact_evidence(item.evidence, text)
        and _is_explicitly_excluded(item.evidence)
    ]

    for item in result.confirmed:
        if not _has_exact_evidence(item.evidence, text):
            validated_missing.append(
                MissingDecision(
                    id=item.id,
                    title=item.title,
                    category=item.category,
                    reason="The model's supporting quote was not found verbatim in the original request.",
                    clarification_needed=f"Please confirm whether this is in scope: {item.description}",
                )
            )
        elif _is_explicitly_excluded(item.evidence):
            out_of_scope.append(
                OutOfScopeItem(
                    id=item.id,
                    title=item.title,
                    description=item.description,
                    evidence=item.evidence.strip(),
                )
            )
        elif VAGUE_LANGUAGE.search(item.evidence):
            validated_unclear.append(_finding_to_unclear(item))
        else:
            validated_confirmed.append(item)

    for item in result.unclear:
        if not _has_exact_evidence(item.evidence, text):
            validated_missing.append(
                MissingDecision(
                    id=item.id,
                    title=item.title,
                    category="Unclear source evidence",
                    reason="The supporting quote could not be verified in the original request.",
                    clarification_needed=item.clarification_needed,
                )
            )
        elif _is_explicitly_excluded(item.evidence):
            out_of_scope.append(
                OutOfScopeItem(
                    id=item.id,
                    title=item.title,
                    description=item.explanation,
                    evidence=item.evidence.strip(),
                )
            )
        else:
            if VAGUE_LANGUAGE.search(item.evidence):
                validated_unclear.append(
                    item.model_copy(
                        update={
                            "clarification_needed": _clarification_for_vague_phrase(
                                item.evidence
                            )
                        }
                    )
                )
            else:
                validated_unclear.append(item)

    validated_confirmed.sort(
        key=lambda item: 0
        if re.search(
            r"\b(?:website|web site|web application)\b",
            f"{item.title} {item.description}",
            re.IGNORECASE,
        )
        else 1
    )
    confirmed_ids = {item.id for item in validated_confirmed}
    result.confirmed = validated_confirmed
    result.unclear = validated_unclear
    result.missing = _deduplicate_budget_decisions(validated_missing, validated_unclear)
    unique_out_of_scope = {}
    for item in out_of_scope:
        unique_out_of_scope[(item.title.casefold(), item.evidence.casefold())] = item
    result.out_of_scope = list(unique_out_of_scope.values())
    result.deliverables = [
        item
        for item in result.deliverables
        if item.source_status == "confirmed"
        and item.source_finding_id is not None
        and item.source_finding_id in confirmed_ids
    ]
    for question in result.questions:
        if (
            DEADLINE_QUESTION.search(question.question)
            or BUDGET_QUESTION.search(question.question)
            or BOOKING_RULE_QUESTION.search(question.question)
        ):
            question.priority = "high"

    priority_order = {"high": 0, "medium": 1, "low": 2}
    topic_order = (
        (DEADLINE_QUESTION, 0),
        (BUDGET_QUESTION, 1),
        (BOOKING_RULE_QUESTION, 2),
    )

    def question_sort_key(question: ClientQuestion) -> tuple[int, int]:
        topic_priority = next(
            (rank for pattern, rank in topic_order if pattern.search(question.question)),
            3,
        )
        return (
            topic_priority,
            priority_order.get(question.priority.lower(), 3),
        )

    result.questions = sorted(
        result.questions,
        key=question_sort_key,
    )[:12]
    return result


@router.post("/extract-pdf")
async def extract_pdf_text(file: UploadFile = File(...)):
    if not (file.filename or "").lower().endswith(".pdf") and file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    raw = await file.read()
    reader = PdfReader(io.BytesIO(raw))
    pages = [p.extract_text() or "" for p in reader.pages]
    text = "\n\n".join(p.strip() for p in pages if p.strip())
    if not text:
        raise HTTPException(status_code=400, detail="Could not extract readable text from this PDF.")
    return {"filename": file.filename, "text": text}


class ExportPdfRequest(BaseModel):
    title: str
    markdown_content: str


@router.post("/export-pdf")
async def export_brief_pdf(payload: ExportPdfRequest):
    import html
    import re

    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=letter,
        leftMargin=50,
        rightMargin=50,
        topMargin=50,
        bottomMargin=50,
    )

    def draw_black_green_bg(canvas_obj, _doc):
        canvas_obj.saveState()
        w, h = letter
        canvas_obj.setFillColor(colors.HexColor("#070907"))
        canvas_obj.rect(0, 0, w, h, fill=1, stroke=0)
        canvas_obj.setStrokeColor(colors.HexColor("#22C55E"))
        canvas_obj.setLineWidth(1.5)
        canvas_obj.rect(24, 24, w - 48, h - 48, fill=0, stroke=1)
        # Subtle diagonal UNVAGUE watermark
        canvas_obj.saveState()
        canvas_obj.translate(w / 2, h / 2)
        canvas_obj.rotate(45)
        canvas_obj.setFont("Helvetica-Bold", 72)
        canvas_obj.setFillColor(colors.HexColor("#0E1D12"))
        canvas_obj.drawCentredString(0, 0, "UNVAGUE")
        canvas_obj.restoreState()
        canvas_obj.restoreState()

    styles = getSampleStyleSheet()
    brand_style = ParagraphStyle(
        "UnvagueBrand",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9,
        textColor=colors.HexColor("#00FF66"),
        spaceAfter=4,
    )
    title_style = ParagraphStyle(
        "BriefTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#00FF66"),
        spaceAfter=10,
    )
    h2_style = ParagraphStyle(
        "BriefH2",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=17,
        textColor=colors.HexColor("#86EFAC"),
        spaceBefore=14,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "BriefBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10,
        leading=15,
        textColor=colors.HexColor("#F0FDF4"),
        spaceAfter=5,
    )
    list_style = ParagraphStyle(
        "BriefList",
        parent=body_style,
        leftIndent=14,
        firstLineIndent=-10,
        spaceAfter=5,
    )

    story = [
        Paragraph("UNVAGUE &bull; PROJECT BRIEF &bull; DON'T BUILD ON ASSUMPTIONS", brand_style),
        HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#00FF66"), spaceAfter=12),
    ]

    for raw_line in payload.markdown_content.splitlines():
        line = raw_line.strip()
        if not line:
            story.append(Spacer(1, 4))
            continue
        if line == "---":
            story.append(HRFlowable(width="100%", thickness=0.75, color=colors.HexColor("#22C55E"), spaceBefore=8, spaceAfter=8))
            continue

        safe = html.escape(line)
        safe = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", safe)
        safe = re.sub(r"\*(.+?)\*", r"<i>\1</i>", safe)

        if line.startswith("# "):
            story.append(Paragraph(safe[2:], title_style))
        elif line.startswith("## "):
            story.append(Paragraph(safe[3:], h2_style))
        elif line.startswith("- [x] "):
            story.append(Paragraph(f"&#9745; {safe[6:]}", list_style))
        elif line.startswith("- [ ] "):
            story.append(Paragraph(f"&#9744; {safe[6:]}", list_style))
        elif line.startswith("- "):
            story.append(Paragraph(f"&bull; {safe[2:]}", list_style))
        else:
            story.append(Paragraph(safe, body_style))

    doc.build(story, onFirstPage=draw_black_green_bg, onLaterPages=draw_black_green_bg)
    buf.seek(0)
    return Response(
        content=buf.read(),
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="unvague-brief.pdf"'},
    )


@router.post("/chat", response_model=BriefChatResponse)
async def chat_about_brief(payload: BriefChatRequest):
    import json

    system_prompt = (
        "You are UNVAGUE's Brief Assistant. You ONLY answer questions about the provided project brief.\n"
        "- Simple greetings (hi, hello, hey, thanks) are allowed — reply warmly and offer help with the project.\n"
        "- If the user asks anything unrelated to this project brief, strictly refuse: "
        "'I can only answer questions related to this project brief. Please ask about its scope, confirmed items, unclear/missing details, deliverables, or client questions.'\n"
        "- If asked to draft a message, email, or query to ask the client, output ONLY a clean, ready-to-send client message listing the UNCLEAR and MISSING points / open questions. Do NOT include the project overview, confirmed requirements, or internal status labels.\n"
        "- Keep answers concise, accurate, and grounded in the brief JSON."
    )
    user_prompt = (
        f"Project Brief JSON:\n{json.dumps(payload.analysis, ensure_ascii=False)}\n\n"
        f"User Question: {payload.question}"
    )

    try:
        completion = groq_service.client.chat.completions.create(
            model=groq_service.default_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.3,
            max_tokens=600,
        )
        answer = (completion.choices[0].message.content or "").strip()
        if not answer:
            raise ValueError("Empty response from LLM")
        return BriefChatResponse(answer=answer)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to generate answer: {exc}",
        )
