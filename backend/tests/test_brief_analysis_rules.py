import pytest

from app.api.v1.brief import (
    BriefAnalysisOutput,
    BriefAnalyzeRequest,
    ClientQuestion,
    ConfirmedFinding,
    DeliverableItem,
    MissingDecision,
    OutOfScopeItem,
    UnclearFinding,
    analyze_brief,
)
from app.ai.groq_client import groq_service


async def run_analysis(monkeypatch, request_text, analysis):
    async def generate_structured(**_kwargs):
        return analysis

    monkeypatch.setattr(groq_service, "generate_structured", generate_structured)
    return await analyze_brief(BriefAnalyzeRequest(request_text=request_text))


@pytest.mark.asyncio
async def test_vague_confirmed_budget_is_downgraded_and_budget_gap_is_deduplicated(monkeypatch):
    text = "Our budget is limited and we need a simple booking flow."
    analysis = BriefAnalysisOutput(
        project_title="Studio",
        project_overview="Booking flow",
        confirmed=[
            ConfirmedFinding(
                id="budget",
                title="Budget",
                description="The budget is limited.",
                evidence="budget is limited",
            ),
            ConfirmedFinding(
                id="booking",
                title="Booking",
                description="A simple booking flow.",
                evidence="simple booking flow",
            ),
        ],
        missing=[
            MissingDecision(
                id="budget-gap",
                title="Exact Budget Amount",
                category="Budget",
                reason="The amount is not specified.",
                clarification_needed="What is the budget range?",
            )
        ],
    )

    result = await run_analysis(monkeypatch, text, analysis)

    assert result.confirmed == []
    assert {item.id for item in result.unclear} == {"budget", "booking"}
    assert result.unclear[0].clarification_needed == "What approximate budget range should we plan for?"
    assert not result.missing


@pytest.mark.asyncio
async def test_unverifiable_quotes_are_never_returned_as_confirmed_or_unclear(monkeypatch):
    text = "We need a booking page for our yoga studio."
    analysis = BriefAnalysisOutput(
        project_title="Yoga Studio",
        project_overview="Booking page",
        confirmed=[
            ConfirmedFinding(
                id="booking",
                title="Booking page",
                description="The site needs a booking page.",
                evidence="The client needs a booking page",
            )
        ],
        unclear=[
            UnclearFinding(
                id="style",
                title="Professional style",
                phrase="professional",
                explanation="The design direction is unclear.",
                evidence="It should look professional",
                clarification_needed="What style do you prefer?",
            )
        ],
    )

    result = await run_analysis(monkeypatch, text, analysis)

    assert not result.confirmed
    assert not result.unclear
    assert {item.id for item in result.missing} == {"booking", "style"}


@pytest.mark.asyncio
async def test_explicit_exclusions_are_separated_from_scope(monkeypatch):
    text = "No mobile app needed. We may add online payments later, but not now."
    analysis = BriefAnalysisOutput(
        project_title="Yoga Studio",
        project_overview="Website",
        confirmed=[
            ConfirmedFinding(
                id="app",
                title="Mobile app",
                description="A mobile app is not needed.",
                evidence="No mobile app needed",
            )
        ],
        unclear=[
            UnclearFinding(
                id="payments",
                title="Online payments",
                phrase="later, but not now",
                explanation="Payments are deferred.",
                evidence="We may add online payments later, but not now",
                clarification_needed="Are online payments required now?",
            )
        ],
    )

    result = await run_analysis(monkeypatch, text, analysis)

    assert not result.confirmed
    assert not result.unclear
    assert {item.id for item in result.out_of_scope} == {"app", "payments"}


@pytest.mark.asyncio
async def test_vague_unclear_copy_gets_a_concise_targeted_question(monkeypatch):
    text = "Keep it simple and clean, like our old flyer. We want to launch soon."
    analysis = BriefAnalysisOutput(
        project_title="Yoga Studio Website",
        project_overview="A studio website",
        confirmed=[
            ConfirmedFinding(
                id="launch",
                title="Launch",
                description="The launch should happen soon.",
                evidence="launch soon",
            )
        ],
        unclear=[
            UnclearFinding(
                id="style",
                title="Design style",
                phrase="simple and clean",
                explanation="The reference is not specific.",
                evidence="simple and clean, like our old flyer",
                clarification_needed="Can you tell us more about your preferences?",
            )
        ],
    )

    result = await run_analysis(monkeypatch, text, analysis)

    assert [item.id for item in result.confirmed] == []
    assert {item.id for item in result.unclear} == {"launch", "style"}
    assert next(item for item in result.unclear if item.id == "style").clarification_needed == (
        "Could you share the flyer and point out what you like about its colors, font, or layout?"
    )
    assert next(item for item in result.unclear if item.id == "launch").clarification_needed == (
        "What is the target launch date?"
    )
    assert result.confirmed == []


@pytest.mark.asyncio
async def test_out_of_scope_items_also_require_exact_source_quotes(monkeypatch):
    text = "We need a yoga studio website."
    analysis = BriefAnalysisOutput(
        project_title="Yoga Studio",
        project_overview="Website",
        out_of_scope=[
            OutOfScopeItem(
                id="unsupported",
                title="Mobile app",
                description="A mobile app is excluded.",
                evidence="No mobile app needed",
            )
        ],
    )

    result = await run_analysis(monkeypatch, text, analysis)

    assert not result.out_of_scope


@pytest.mark.asyncio
async def test_deliverables_must_reference_a_valid_confirmed_finding(monkeypatch):
    text = "Members can book a class online."
    analysis = BriefAnalysisOutput(
        project_title="Yoga Studio",
        project_overview="Online booking",
        confirmed=[
            ConfirmedFinding(
                id="booking",
                title="Online booking",
                description="Members can book a class online.",
                evidence="book a class online",
            )
        ],
        deliverables=[
            DeliverableItem(
                id="valid",
                title="Booking page",
                description="Enable class booking.",
                source_status="confirmed",
                source_finding_id="booking",
            ),
            DeliverableItem(
                id="invented",
                title="Payment gateway",
                description="Accept online payments.",
                source_status="confirmed",
                source_finding_id="missing-payment",
            ),
            DeliverableItem(
                id="unconfirmed",
                title="Waitlist",
                description="Provide a waitlist.",
                source_status="unclear",
                source_finding_id="booking",
            ),
        ],
    )

    result = await run_analysis(monkeypatch, text, analysis)

    assert [item.id for item in result.deliverables] == ["valid"]


@pytest.mark.asyncio
async def test_questions_are_sorted_by_priority_and_limited_to_twelve(monkeypatch):
    text = "We need a class schedule."
    analysis = BriefAnalysisOutput(
        project_title="Yoga Studio",
        project_overview="Class schedule",
        questions=[
            ClientQuestion(
                id=str(index),
                question=f"Question {index}?",
                priority="low" if index == 0 else "high",
                reason="Clarify scope.",
            )
            for index in range(14)
        ],
    )

    result = await run_analysis(monkeypatch, text, analysis)

    assert len(result.questions) == 12
    assert all(question.priority == "high" for question in result.questions)


@pytest.mark.asyncio
async def test_deadline_budget_and_booking_questions_are_promoted_first(monkeypatch):
    text = "We need a yoga studio website."
    analysis = BriefAnalysisOutput(
        project_title="Yoga Studio",
        project_overview="Website",
        questions=[
            ClientQuestion(
                id="schedule",
                question="Who will update the schedule?",
                priority="high",
                reason="Clarify ownership.",
            ),
            ClientQuestion(
                id="booking",
                question="What are the booking cancellation rules?",
                priority="low",
                reason="Clarify policy.",
            ),
            ClientQuestion(
                id="budget",
                question="What is the budget range?",
                priority="low",
                reason="Estimate scope.",
            ),
            ClientQuestion(
                id="deadline",
                question="What is the target launch date?",
                priority="low",
                reason="Plan delivery.",
            ),
        ],
    )

    result = await run_analysis(monkeypatch, text, analysis)

    assert [question.id for question in result.questions] == [
        "deadline",
        "budget",
        "booking",
        "schedule",
    ]
    assert all(question.priority == "high" for question in result.questions[:3])
