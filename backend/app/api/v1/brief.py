import io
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
