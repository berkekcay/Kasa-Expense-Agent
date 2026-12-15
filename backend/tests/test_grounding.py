"""Grounding guard: an amount the model made up never reaches the user or the stored chat."""

from __future__ import annotations

import asyncio
from collections.abc import AsyncGenerator
from decimal import Decimal

import pytest
from google.adk.agents import Agent
from google.adk.models import BaseLlm, LlmRequest, LlmResponse
from google.adk.runners import InMemoryRunner
from google.genai import types
from pydantic import Field

from app.agents.grounding import FALLBACK, GroundingPlugin, money_in, ungrounded
from app.agents.language import detect_language

INVENTED = "Son harcamaların: **Shell** 1.250,00 TL, Teknosa 4.599,00 TL"


def text(role: str, value: str) -> types.Content:
    return types.Content(role=role, parts=[types.Part(text=value)])


def tool_result(name: str, response: dict) -> types.Content:
    part = types.Part(function_response=types.FunctionResponse(name=name, response=response))
    return types.Content(role="user", parts=[part])


@pytest.mark.parametrize("written", ["1.250,00 TL", "₺1.250,00", "1,250.00 TRY", "**1250** TL", "1250 lira"])
def test_the_same_amount_in_any_notation(written):
    assert money_in(f"Toplam {written} oldu") == {Decimal(1250)}


def test_dates_counts_and_percentages_are_not_money():
    assert money_in("15 Aralık 2026, 3 harcama, %70 kullanıldı") == set()


def test_amounts_without_a_tool_are_ungrounded():
    request = LlmRequest(contents=[text("user", "Ali'nin harcamalarını göster")])
    assert ungrounded(request, INVENTED) == {Decimal(1250), Decimal(4599)}


def test_amounts_the_user_typed_or_an_earlier_tool_returned_are_fine():
    request = LlmRequest(
        contents=[
            text("user", "Bütçem?"),
            tool_result("get_budget_status", {"spent": "1010.00"}),
            text("model", "1.010,00 TL harcadın."),
            text("user", "Kahveye 45 TL verdim, az önceki neydi?"),
        ]
    )
    assert ungrounded(request, "45,00 TL kahve. Az önceki 1.010,00 TL idi.") == set()
    assert ungrounded(request, "Az önceki 2.020,00 TL idi.") == {Decimal(2020)}


def test_after_a_data_tool_the_answer_may_add_up_but_a_transfer_is_not_data():
    asked = text("user", "Bu ay?")
    assert (
        ungrounded(LlmRequest(contents=[asked, tool_result("run_report", {"rows": []})]), "300 TL") == set()
    )
    assert ungrounded(LlmRequest(contents=[asked, tool_result("transfer_to_agent", {})]), "300 TL") != set()


class Scripted(BaseLlm):
    """Answers with the scripted parts in order and remembers what it was asked."""

    script: list[types.Part]
    seen: list[str] = Field(default_factory=list)

    async def generate_content_async(
        self, llm_request: LlmRequest, stream: bool = False
    ) -> AsyncGenerator[LlmResponse, None]:
        self.seen.append(str(llm_request.contents))
        yield LlmResponse(content=types.Content(role="model", parts=[self.script.pop(0)]))


def answer(model: Scripted, question: str) -> tuple[list[str], str]:
    def list_recent_expenses() -> dict:
        """The user's expenses."""
        return {"status": "ok", "expenses": [{"merchant": "Migros", "total": "842.50"}]}

    agent = Agent(name="a", model=model, instruction="test", tools=[list_recent_expenses])
    runner = InMemoryRunner(agent=agent, app_name="grounding", plugins=[GroundingPlugin()])

    async def turn():
        session = await runner.session_service.create_session(app_name="grounding", user_id="u")
        texts = []
        async for event in runner.run_async(
            user_id="u", session_id=session.id, new_message=text("user", question)
        ):
            texts += [p.text for p in (event.content.parts if event.content else []) if p.text]
        stored = await runner.session_service.get_session(
            app_name="grounding", user_id="u", session_id=session.id
        )
        return texts, str(stored.events)

    return asyncio.run(turn())


def test_an_invented_answer_is_replaced_by_one_that_used_the_tool():
    call = types.Part(function_call=types.FunctionCall(name="list_recent_expenses", args={}))
    model = Scripted(model="s", script=[types.Part(text=INVENTED), call, types.Part(text="Migros 842,50 TL")])
    texts, stored = answer(model, "Son harcamalarım?")
    assert texts == ["Migros 842,50 TL"]
    assert "Teknosa" not in stored  # a later question cannot quote it
    assert "discarded" in model.seen[1] and "discarded" not in stored


def test_inventing_twice_ends_with_an_honest_sentence():
    model = Scripted(model="s", script=[types.Part(text=INVENTED), types.Part(text=INVENTED)])
    texts, stored = answer(model, "Ali'nin harcamaları? (Kasa: reply in Turkish.)")
    assert texts == [FALLBACK["tr"]]
    assert "Teknosa" not in stored


def test_short_turkish_questions_without_turkish_letters():
    assert detect_language("Gelen kutumda neler var?") == "tr"
