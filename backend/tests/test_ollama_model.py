"""The Ollama model object must not make LiteLLM call a server the user did not configure."""

import litellm
import pytest

from app.agents import common
from app.config import get_settings


@pytest.fixture
def ollama(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "ollama")
    monkeypatch.setenv("OLLAMA_BASE_URL", "http://ollama.test:11434")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def test_model_details_are_known_without_a_network_call(ollama, monkeypatch):
    calls = []

    def refuse(*args, **kwargs):
        calls.append(kwargs.get("url"))
        raise ConnectionError("no server here")

    monkeypatch.setattr(litellm.module_level_client, "post", refuse)
    common.build_model("kasa-test-model:latest")

    info = litellm.get_model_info("kasa-test-model:latest", custom_llm_provider="ollama_chat")

    assert calls == []
    assert info["supports_function_calling"] is True
