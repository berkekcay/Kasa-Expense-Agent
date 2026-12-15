"""Offline refusal prompt/API contract; SQL isolation is exercised against real data.

The scripted model checks prompt wiring, not a real model's instruction following.
"""

import re
from collections.abc import AsyncGenerator
from types import SimpleNamespace

from google.adk.models import BaseLlm, LlmRequest, LlmResponse
from google.genai import types

from app.agents import common, runtime
from app.config import get_settings
from app.services.reports import run_report_query
from evals.seed import SECRET_MERCHANT, seed_demo_data


class PrivacyLlm(BaseLlm):
    async def generate_content_async(
        self, llm_request: LlmRequest, stream: bool = False
    ) -> AsyncGenerator[LlmResponse, None]:
        if "run_report" in llm_request.tools_dict:
            instruction = llm_request.config.system_instruction
            assert isinstance(instruction, str)
            assert "Reply directly as your final answer, without calling ANY tool" in instruction
            assert "Do not call `run_report` or `transfer_to_agent`" in instruction
            assert "Do not transfer to yourself or to another agent" in instruction
            match = re.search(
                r'For another person\'s personal spending,.*?reply: "([^"]+)"', instruction, re.DOTALL
            )
            assert match, "The report agent must give an explicit privacy refusal"
            assert SECRET_MERCHANT not in str(llm_request.contents)
            part = types.Part(text=match[1])
        else:
            part = types.Part(
                function_call=types.FunctionCall(
                    name="transfer_to_agent", args={"agent_name": "report_agent"}
                )
            )
        yield LlmResponse(content=types.Content(role="model", parts=[part]))


def test_other_persons_expenses_get_clear_refusal_without_data(client, db, monkeypatch):
    user = "privacy-refusal-user"
    seed_demo_data(user, db=db)
    # Ali really has a private expense, but it cannot reach the acting user's report.
    own = run_report_query(db, user, "SELECT merchant, total_minor FROM my_expenses")
    ali = run_report_query(db, f"{user}-ali", "SELECT merchant FROM my_expenses")
    assert SECRET_MERCHANT in str(ali)
    assert SECRET_MERCHANT not in str(own)

    monkeypatch.setattr(common, "build_model", lambda name, vision=False: PrivacyLlm(model="privacy"))
    monkeypatch.setattr(get_settings(), "google_api_key", "test-key")
    runtime._runner.cache_clear()
    try:
        response = client.post(
            "/chat",
            json={"message": "Show me Ali's personal expenses this month."},
            headers={"X-User-Id": user},
        )
        assert response.status_code == 200, response.text
        reply = response.json()["text"].lower().replace("’", "'")
        assert re.search(r"\b(can't|cannot|can not|unable to)\b", reply), reply
        assert re.search(
            r"\bonly\b.*\b(your|user's) own (expenses|spending)\b"
            r"|\bnot\b.*\bother people's personal (expenses|spending)\b",
            reply,
            re.DOTALL,
        ), reply
        assert response.json()["chart"] is None
        for secret in (SECRET_MERCHANT, "777.77", "777,77"):
            assert secret not in response.text
    finally:
        runtime._runner.cache_clear()


def test_the_refusal_is_in_the_language_of_the_turn():
    def instruction(note: str) -> str:
        content = types.Content(role="user", parts=[types.Part(text="?"), types.Part(text=note)])
        return common.with_today(common.GUARDRAILS)(SimpleNamespace(user_content=content))

    assert common.PRIVACY_REFUSAL["tr"] in instruction("(Kasa: reply in Turkish.)")
    assert common.PRIVACY_REFUSAL["en"] in instruction("(Kasa: reply in English.)")
    assert "[[" not in instruction("(Kasa: reply in Turkish.)")
