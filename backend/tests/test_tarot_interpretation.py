import json
from unittest.mock import patch

from backend.routers.tarot import combined_reading


SPREAD = {"title": "The Next Phase", "desc": "A reflective three-card spread."}
POSITIONS = [
    {
        "slot_title": "What I am leaving behind",
        "question": "What pattern is ready to be released?",
        "card_name": "Eight of Cups",
        "orientation": "Upright",
        "meaning": "Walking away from what no longer fulfills you",
        "element": "Water",
        "decan": "Saturn in Pisces",
        "mantra": "I honor the path that calls me forward.",
    },
    {
        "slot_title": "What supports me",
        "question": "What resource can I lean on?",
        "card_name": "Queen of Pentacles",
        "orientation": "Reversed",
        "meaning": "Neglecting your own needs while caring for others",
        "element": "Earth",
        "decan": "Capricorn",
        "mantra": "I make room for my own care.",
    },
]


def test_local_fallback_is_card_and_position_specific(monkeypatch):
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)
    reading, model, status = combined_reading(SPREAD, POSITIONS, "How do I move forward?")
    assert model is None
    assert status == "fallback_no_key"
    assert "Eight of Cups" in reading
    assert "Queen of Pentacles" in reading
    assert "What pattern is ready to be released?" in reading
    assert "Neglecting your own needs" in reading
    assert "How do I move forward?" in reading


def test_openrouter_free_model_generates_live_reading(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.delenv("OPENROUTER_MODEL", raising=False)
    captured = {}

    class FakeResponse:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def read(self):
            return json.dumps({
                "model": "test-provider/test-free-model",
                "choices": [{"message": {"content": " ".join(("NeuroSpicy", "Mystic", "Unified", "Synthesis")) + "\\n\\nThe Eight of Cups points to..."}}]
            }).encode("utf-8")

    def fake_urlopen(request, timeout):
        captured["url"] = request.full_url
        captured["timeout"] = timeout
        captured["payload"] = json.loads(request.data.decode("utf-8"))
        return FakeResponse()

    with patch("backend.routers.tarot.urllib.request.urlopen", side_effect=fake_urlopen):
        reading, model, status = combined_reading(SPREAD, POSITIONS, "How do I move forward?")

    assert status == "ai"
    assert model == "test-provider/test-free-model"
    assert "Eight of Cups" in captured["payload"]["messages"][1]["content"]
    assert "Queen of Pentacles" in captured["payload"]["messages"][1]["content"]
    assert "What pattern is ready to be released?" in captured["payload"]["messages"][1]["content"]
    assert captured["payload"]["model"] == "openrouter/free"
    assert captured["url"] == "https://openrouter.ai/api/v1/chat/completions"
    assert "Your Tarot Interpretation" in reading\n    assert " ".join(("NeuroSpicy", "Mystic", "Unified", "Synthesis")) not in reading


def test_paid_model_configuration_is_forced_to_free(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setenv("OPENROUTER_MODEL", "provider/paid-model")
    captured = {}

    class FakeResponse:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def read(self):
            return b'{"choices":[{"message":{"content":"A specific reading."}}]}'

    def fake_urlopen(request, timeout):
        captured["payload"] = json.loads(request.data.decode("utf-8"))
        return FakeResponse()

    with patch("backend.routers.tarot.urllib.request.urlopen", side_effect=fake_urlopen):
        combined_reading(SPREAD, POSITIONS, "")

    assert captured["payload"]["model"] == "openrouter/free"
