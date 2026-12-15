"""Grounding guard for the chat: no amount reaches the user unless it came from somewhere.

The rule "every amount comes from a tool" is in the prompts, but a small model sometimes
skips the tool and writes a plausible list of expenses instead. This plugin checks it in
code. When a chat answer names money and no data tool ran in this turn, every amount must
already be in the conversation (the user typed it, or an earlier tool returned it). If one is
not, the answer is thrown away before it is stored and the model gets one more try with a
note. If that one is made up too, the user gets an honest sentence without numbers.
"""

from __future__ import annotations

import json
import logging
import re
from collections.abc import Iterable
from decimal import Decimal, InvalidOperation

from google.adk.models import LlmRequest, LlmResponse
from google.adk.plugins.base_plugin import BasePlugin
from google.genai import types

log = logging.getLogger(__name__)

_NUMBER = r"\d[\d.,]*"
_CURRENCY = r"(?:₺|TL\b|TRY\b|lira\b|\$|USD\b|€|EUR\b|£|GBP\b)"
# The markers around a number may be Markdown ("**1.250,00 TL**").
_MONEY = re.compile(rf"{_CURRENCY}\s*({_NUMBER})|({_NUMBER})[\s*_]*{_CURRENCY}", re.IGNORECASE)
_ANY_NUMBER = re.compile(_NUMBER)

RETRY_NOTE = (
    "(Kasa: your last draft was discarded because it named amounts that no tool returned. Call the "
    "right tool now and answer only from its result. If no tool can answer this, say so without amounts.)"
)
FALLBACK = {
    "tr": "Bunu kayıtlarına bakarak doğrulayamadım, o yüzden tutar yazmıyorum. Soruyu biraz daha açık yazar mısın?",
    "en": "I could not check this against your records, so I am not giving any amounts. Could you ask it "
    "a little more precisely?",
}


def _value(raw: str) -> Decimal | None:
    """ "1.250,00", "1,250.00" and "1250" are the same number."""
    raw = raw.strip(".,")
    cut = max(raw.rfind("."), raw.rfind(","))
    if cut >= 0 and len(raw) - cut - 1 in (1, 2):
        whole, cents = raw[:cut], raw[cut + 1 :]
    else:
        whole, cents = raw, ""
    try:
        return Decimal(re.sub(r"[.,]", "", whole) + ("." + cents if cents else ""))
    except InvalidOperation:
        return None


def money_in(text: str) -> set[Decimal]:
    found = (_value(a or b) for a, b in _MONEY.findall(text))
    return {v for v in found if v}  # zero ("₺0,00") claims nothing


def numbers_in(text: str) -> set[Decimal]:
    return {v for v in (_value(n) for n in _ANY_NUMBER.findall(text)) if v is not None}


def _text(part: types.Part) -> str:
    if part.function_response:
        return json.dumps(part.function_response.response, default=str, ensure_ascii=False)
    if part.function_call:
        return json.dumps(part.function_call.args, default=str, ensure_ascii=False)
    return part.text or ""


def _parts(contents: Iterable[types.Content]) -> list[types.Part]:
    return [p for c in contents for p in (c.parts or [])]


def _is_user_message(content: types.Content) -> bool:
    """What the user typed, not a tool result and not ADK's "For context" relay of an agent."""
    parts = content.parts or []
    return (
        content.role == "user"
        and any(p.text for p in parts)
        and not any(p.function_response for p in parts)
        and not (parts[0].text or "").startswith("For context:")
    )


def ungrounded(request: LlmRequest, answer: str) -> set[Decimal]:
    """Amounts in `answer` that appear nowhere in the conversation. Empty when a data tool ran
    in this turn (its result may be rephrased or added up) or the user sent a file."""
    claimed = money_in(answer)
    if not claimed:
        return set()
    starts = [i for i, c in enumerate(request.contents) if _is_user_message(c)]
    turn = _parts(request.contents[starts[-1] :] if starts else request.contents)
    if any(p.inline_data or p.file_data for p in turn):
        return set()
    if any(p.function_response and p.function_response.name != "transfer_to_agent" for p in turn):
        return set()
    known = str(request.config.system_instruction or "") if request.config else ""
    known += "\n".join(_text(p) for p in _parts(request.contents))
    return claimed - numbers_in(known)


def _language(request: LlmRequest) -> str:
    """The reply language the API asked for (see language.py), from the latest note."""
    notes = re.findall(
        r"\(Kasa: reply in (Turkish|English)\.\)", "\n".join(_text(p) for p in _parts(request.contents))
    )
    return "tr" if notes and notes[-1] == "Turkish" else "en"


class GroundingPlugin(BasePlugin):
    def __init__(self) -> None:
        super().__init__(name="kasa_grounding")
        self._requests: dict[str, LlmRequest] = {}

    async def before_model_callback(self, *, callback_context, llm_request: LlmRequest) -> None:
        self._requests[callback_context.invocation_id] = llm_request

    async def after_model_callback(
        self, *, callback_context, llm_response: LlmResponse
    ) -> LlmResponse | None:
        request = self._requests.get(callback_context.invocation_id)
        if request is None or llm_response.partial or not self._made_up(request, llm_response):
            return None
        log.warning(
            "grounding guard: %s named amounts without a tool, asking again", callback_context.agent_name
        )
        retry = request.model_copy(
            update={
                "contents": [
                    *request.contents,
                    types.Content(role="user", parts=[types.Part(text=RETRY_NOTE)]),
                ]
            }
        )
        model = callback_context._invocation_context.agent.canonical_model
        async for second in model.generate_content_async(retry, stream=False):
            if not second.partial and second.content and not self._made_up(request, second):
                return second
        log.warning(
            "grounding guard: %s made amounts up twice, answering without them", callback_context.agent_name
        )
        text = FALLBACK[_language(request)]
        return LlmResponse(content=types.Content(role="model", parts=[types.Part(text=text)]))

    @staticmethod
    def _made_up(request: LlmRequest, response: LlmResponse) -> bool:
        parts = (response.content.parts or []) if response.content else []
        if any(p.function_call for p in parts):
            return False
        answer = "\n".join(p.text for p in parts if p.text and not p.thought)
        return bool(ungrounded(request, answer))

    async def after_run_callback(self, *, invocation_context) -> None:
        self._requests.pop(invocation_context.invocation_id, None)
