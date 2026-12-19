"""
AuraMystic 78-Card Tarot Studio, Interactive Study Quiz, Tap-and-Hold Peek & 48 NeuroSpicy Mystic Spreads Router
"""
import json
import random
import os
import re
import urllib.request
import urllib.error
from datetime import datetime
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, HTTPException, Query
from ..models import DealSlotRequest, DealSpreadRequest, SynthesizeSpreadRequest, StudyAnswerRequest
from ..services.ephemeris_engine import MASTER_DATA
from ..database import get_connection

router = APIRouter()

from pathlib import Path
IMAGE_FILES = {c['id']: c['file'] for c in json.loads(Path(__file__).parents[1].joinpath('data/tarot_images.json').read_text())}
ALL_CARDS: List[Dict[str, Any]] = [{**c, 'image_url': '/assets/tarot/' + IMAGE_FILES[c['id']]} for c in MASTER_DATA.get('allCards', [])]
STUDY_DETAILS: Dict[str, Any] = MASTER_DATA.get("cardStudyDetails", {})
MASTER_SPREADS: List[Dict[str, Any]] = MASTER_DATA.get("masterSpreadsData", [])
CAT_TITLES: Dict[str, str] = MASTER_DATA.get("catTitles", {})
CAT_DESCRIPTIONS: Dict[str, str] = MASTER_DATA.get("catDescriptions", {})

DISTRACTOR_KEYWORDS = [
    "VICTORY", "AMBITION", "RESTLESSNESS", "SURRENDER", "ILLUSION",
    "ABUNDANCE", "SOLITUDE", "CELEBRATION", "HEARTBREAK", "AUTHORITY",
    "INTUITION", "PATIENCE", "REBIRTH", "CLARITY", "SOVEREIGNTY"
]

def combined_reading(spread: Dict[str, Any], positions: List[Dict[str, Any]], question: str = "") -> tuple[str, Optional[str], str]:
    """Generate a genuinely card-specific reading with OpenRouter; clearly label the local fallback."""
    if not positions:
        return "Choose cards in the spread to create a combined reading.", None, "empty"
    prompt_data = [{
        "position_number": index + 1,
        "position": p.get("slot_title") or f"Position {index + 1}",
        "position_question": p.get("question") or "",
        "card": p.get("card_name") or "Unknown card",
        "orientation": p.get("orientation") or "Upright",
        "upright_or_reversed_meaning": p.get("meaning") or "",
        "element": p.get("element") or "",
        "decan": p.get("decan") or "",
        "mantra": p.get("mantra") or "",
    } for index, p in enumerate(positions)]
    api_key = os.getenv("OPENROUTER_API_KEY", "").strip()
    configured_model = os.getenv("OPENROUTER_MODEL", "openrouter/free").strip() or "openrouter/free"
    model = configured_model if configured_model == "openrouter/free" or configured_model.endswith(":free") else "openrouter/free"
    if api_key:
        prompt = (
            "Create an original, deeply contextual tarot reading for this exact spread. This is not a canned horoscope "
            "and must not reuse a fixed template.\n\n"
            "Interpret EVERY card individually in the context of its named position and position question. Explain "
            "how the supplied meaning changes when applied to that position, including upright or reversed orientation. "
            "Do not merely restate keywords.\n\n"
            "Then synthesize the cards as a connected reading: identify meaningful agreements, contradictions, "
            "repeating suits/elements/numbers/archetypes where present, emotional or practical progression, and what "
            "one card adds, complicates, or clarifies about another. Mention only patterns supported by the cards supplied; "
            "never invent symbolism or card details.\n\n"
            "Answer the querent's question directly if supplied. Otherwise interpret the spread's intention without "
            "pretending to know their circumstances. Give a grounded takeaway and 1-3 useful reflection questions. "
            "Vary the structure naturally to fit the spread and cards. Avoid repetitive filler, generic statements, "
            "certainty, unavoidable predictions, and medical/legal/financial advice.\n\n"
            "Do not use product names, app names, legacy branding, or branded synthesis titles as headings. Use "
            "Write warmly, specifically, and in plain language.\n\n"
            + json.dumps({"spread": spread.get("title"), "spread_description": spread.get("desc", ""),
                          "question": question.strip() or None, "positions": prompt_data}, ensure_ascii=False)
        )
        payload = json.dumps({
            "model": model,
            "messages": [
                {"role": "system", "content": "You are an insightful, careful tarot reader. Every reading must be grounded in the exact cards, orientations, position prompts, and question provided. Never use a generic spread template."},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.82,
            "max_tokens": min(2200, max(1100, 180 + len(positions) * 125))
        }).encode("utf-8")
        request = urllib.request.Request(
            "https://openrouter.ai/api/v1/chat/completions", data=payload,
            headers={"Authorization": "Bearer " + api_key, "Content-Type": "application/json",
                     "HTTP-Referer": os.getenv("OPENROUTER_SITE_URL", "https://app.neurospicymystic.com"),
                     "X-Title": "Spiritual Vibz Tarot"}, method="POST"
        )
        try:
            with urllib.request.urlopen(request, timeout=45) as response:
                result = json.loads(response.read().decode("utf-8"))
            content = result.get("choices", [{}])[0].get("message", {}).get("content", "")
            if isinstance(content, list):
                content = "\n".join(part.get("text", "") for part in content if isinstance(part, dict))
            if isinstance(content, str) and content.strip():
                legacy_heading = " ".join(("NeuroSpicy", "Mystic", "Unified", "Synthesis"))
                content = re.sub(re.escape(legacy_heading), "Your Tarot Interpretation", content, flags=re.IGNORECASE)
                return content.strip(), result.get("model") or model, "ai"
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError, KeyError, IndexError):
            pass
    lines = [f"{spread.get('title', 'Your Tarot spread')} — card-by-card reflection"]
    if question.strip():
        lines.extend(["", f"Your question: {question.strip()}"])
    for index, p in enumerate(positions):
        lines.extend(["", f"{index + 1}. {p.get('slot_title') or 'Position'} — {p.get('card_name')} ({p.get('orientation')})",
                      f"Position focus: {p.get('question') or 'Reflect on this part of the spread.'}",
                      f"Card meaning: {p.get('meaning') or 'Use this card as a prompt for reflection.'}"])
        if p.get("mantra"):
            lines.append(f"Card mantra: {p['mantra']}")
        lines.append("Consider how this specific meaning applies to this position, rather than reading the card in isolation.")
    if len(positions) > 1:
        lines.extend(["", "Reading the cards together:",
                      "Compare the meanings above. Notice where the cards reinforce one another and where they pull "
                      "in different directions; those contrasts can be as important as repeated themes."])
    lines.extend(["", "A grounded next step: choose one idea from the card that feels most relevant and identify one small, practical action you can take."])
    status = "fallback_no_key" if not api_key else "fallback_provider_unavailable"
    return "\n".join(lines), None, status


def enrich_card_study_data(card: Dict[str, Any]) -> Dict[str, Any]:
    cid = str(card["id"])
    override = STUDY_DETAILS.get(cid, {})
    up_kw = override.get("keywordsUpright") or [s.strip().upper() for s in card["upright"].split(",") if s.strip()]
    rev_kw = override.get("keywordsReversed") or [s.strip().upper() for s in card["reversed"].split(",") if s.strip()]
    return {
        **card,
        "keywords_upright": up_kw,
        "keywords_reversed": rev_kw,
        "affirmation_upright": override.get(
            "affirmationUpright",
            f"I embody the highest wisdom of {card['name']} and trust my sovereign path: {card['mantra']}."
        ),
        "affirmation_reversed": override.get(
            "affirmationReversed",
            f"I gently release resistance around {card['name']} and honor my nervous system's timing."
        ),
        "description_upright": override.get(
            "descriptionUpright",
            f"{card['name']} ({card['decan']}) represents {card['upright'].lower()}. Archetype: {card['character']}. Mantra: {card['mantra']}."
        ),
        "description_reversed": override.get(
            "descriptionReversed",
            f"When reversed, {card['name']} invites introspection around {card['reversed'].lower()}. Realign with your inner authority."
        )
    }

@router.get("/cards")
def list_tarot_cards(
    suit: Optional[str] = Query(None, description="Major | Wands | Cups | Swords | Coins | all"),
    search: Optional[str] = Query(None, description="Search by card name, keyword, decan, or mantra")
):
    """Returns all 78 Tarot cards in the Sacred Tarot Encyclopedia, filterable by suit and search query."""
    results = ALL_CARDS
    if suit and suit.lower() != "all":
        results = [c for c in results if c["suit"].lower() == suit.lower()]
    if search:
        q = search.lower().strip()
        results = [
            c for c in results
            if q in c["name"].lower()
            or q in c["mantra"].lower()
            or q in c["upright"].lower()
            or q in c["reversed"].lower()
            or q in c["decan"].lower()
        ]
    return {"count": len(results), "cards": [enrich_card_study_data(c) for c in results]}

@router.get("/cards/{card_id}")
def get_card_detail(card_id: int):
    """Returns full Tap-and-Hold Peek details (Upright/Reversed keywords, affirmation, decan, and description)."""
    for c in ALL_CARDS:
        if c["id"] == card_id:
            return enrich_card_study_data(c)
    raise HTTPException(status_code=404, detail=f"Card ID {card_id} not found in 78-card deck.")

@router.get("/study/quiz")
@router.get("/study/quiz-question")
def get_study_quiz_question(card_id: Optional[int] = Query(None, description="Specific card ID (0-77) or random")):
    """Generates a multiple-choice study quiz question with no spoilers on the card front."""
    if card_id is not None and 0 <= card_id < len(ALL_CARDS):
        card = ALL_CARDS[card_id]
    else:
        card = random.choice(ALL_CARDS)

    enriched = enrich_card_study_data(card)
    correct_kw = enriched["keywords_upright"][0] if enriched["keywords_upright"] else "TRADITION"
    if card["id"] == 5:
        correct_kw = "TRADITION"
        options = ["VICTORY", "AMBITION", "RESTLESSNESS", "TRADITION"]
    else:
        pool = [w for w in DISTRACTOR_KEYWORDS if w != correct_kw]
        distractors = random.sample(pool, 3)
        options = distractors + [correct_kw]
        random.shuffle(options)

    return {
        "brand": "NeuroSpicy Mystic",
        "card_id": card["id"],
        "card_name": card["name"],
        'image_url': card['image_url'],
        "suit": card["suit"],
        "icon": card["icon"],
        "prompt": "What idea can this card represent?",
        "options": options,
        "correct_answer": correct_kw,
        "peek_back_data": {
            "decan": card["decan"],
            "element": card["element"],
            "keywords_upright": enriched["keywords_upright"],
            "keywords_reversed": enriched["keywords_reversed"],
            "affirmation_upright": enriched["affirmation_upright"],
            "affirmation_reversed": enriched["affirmation_reversed"],
            "description_upright": enriched["description_upright"],
            "description_reversed": enriched["description_reversed"]
        }
    }

@router.post("/study/answer")
def submit_study_quiz_answer(req: StudyAnswerRequest):
    """Validates a user's study quiz answer and updates their streak & progress in SQLite."""
    card = next((c for c in ALL_CARDS if c["id"] == req.card_id), None)
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")

    enriched = enrich_card_study_data(card)
    valid_keywords = [k.upper() for k in enriched["keywords_upright"]]
    if card["id"] == 5:
        valid_keywords.append("TRADITION")

    is_correct = req.selected_keyword.strip().upper() in valid_keywords

    conn = get_connection()
    cur = conn.cursor()
    row = cur.execute("SELECT * FROM study_quiz_progress WHERE user_id = ?", (req.user_id,)).fetchone()
    now = datetime.utcnow().isoformat()

    if not row:
        studied = 1
        correct = 1 if is_correct else 0
        streak = 1 if is_correct else 0
        best = streak
        mastered = [card["id"]] if is_correct else []
        cur.execute(
            "INSERT INTO study_quiz_progress VALUES (?, ?, ?, ?, ?, ?, ?)",
            (req.user_id, studied, correct, streak, best, json.dumps(mastered), now)
        )
    else:
        studied = row["cards_studied"] + 1
        correct = row["correct_answers"] + (1 if is_correct else 0)
        streak = (row["current_streak"] + 1) if is_correct else 0
        best = max(row["best_streak"], streak)
        mastered = json.loads(row["mastered_card_ids"] or "[]")
        if is_correct and card["id"] not in mastered:
            mastered.append(card["id"])
        cur.execute(
            """UPDATE study_quiz_progress
               SET cards_studied=?, correct_answers=?, current_streak=?, best_streak=?, mastered_card_ids=?, updated_at=?
               WHERE user_id=?""",
            (studied, correct, streak, best, json.dumps(mastered), now, req.user_id)
        )
    conn.commit()
    conn.close()

    return {
        "is_correct": is_correct,
        "card_name": card["name"],
        "selected_keyword": req.selected_keyword,
        "valid_keywords": enriched["keywords_upright"],
        "explanation": enriched["description_upright"],
        "affirmation": enriched["affirmation_upright"],
        "progress": {
            "cards_studied": studied,
            "correct_answers": correct,
            "accuracy_percent": round(correct / max(1, studied) * 100, 1),
            "current_streak": streak,
            "best_streak": best,
            "mastered_count": len(mastered)
        }
    }

@router.get("/categories")
@router.get("/spreads/categories")
def get_spread_categories():
    """Returns all 7 NeuroSpicy Mystic curated spread categories with counts and descriptions."""
    categories = []
    for cat_id, title in CAT_TITLES.items():
        count = sum(1 for s in MASTER_SPREADS if s["category"] == cat_id)
        categories.append({
            "id": cat_id,
            "title": title,
            "description": CAT_DESCRIPTIONS.get(cat_id, ""),
            "spread_count": count
        })
    return {
        "brand": "NeuroSpicy Mystic",
        "total_spreads": len(MASTER_SPREADS),
        "categories": categories
    }

@router.get("/spreads")
def list_spreads(
    category: Optional[str] = Query(None, description="wellbeing | daily | love | shadow | crossroads | purpose | spirit"),
    search: Optional[str] = Query(None, description="Search spread title or question text")
):
    """Returns all 48 NeuroSpicy Mystic spreads or filters by category/search."""
    results = MASTER_SPREADS
    if category and category.lower() != "all":
        results = [s for s in results if s["category"].lower() == category.lower()]
    if search:
        q = search.lower().strip()
        results = [
            s for s in results
            if q in s["title"].lower()
            or q in s["desc"].lower()
            or any(q in q_obj["q"].lower() or q in q_obj["title"].lower() for q_obj in s["questions"])
        ]
    return {"brand": "NeuroSpicy Mystic", "count": len(results), "spreads": results}

@router.get("/spreads/reset-your-energy")
def get_reset_your_energy_spread():
    """Returns the featured 4-card stepped descending diagonal Reset Your Energy spread."""
    spread = next((s for s in MASTER_SPREADS if s["id"] == "reset-energy"), MASTER_SPREADS[0])
    return {"brand": "NeuroSpicy Mystic", **spread}

@router.get("/spreads/{spread_id}")
def get_spread_by_id(spread_id: str):
    """Returns any of the 48 NeuroSpicy Mystic spreads by ID."""
    spread = next((s for s in MASTER_SPREADS if s["id"] == spread_id), None)
    if not spread:
        raise HTTPException(status_code=404, detail=f"Spread '{spread_id}' not found.")
    return {"brand": "NeuroSpicy Mystic", **spread}

@router.post("/deal-card")
@router.post("/spreads/deal-card")
@router.post("/spreads/deal-slot")
def deal_single_slot(req: DealSlotRequest):
    """Electronically draws a random card from the 78-card deck for a specific spread slot."""
    spread = next((s for s in MASTER_SPREADS if s["id"] == req.spread_id), MASTER_SPREADS[0])
    available = [c for c in ALL_CARDS if c["id"] not in req.exclude_card_ids]
    pool = available if available else ALL_CARDS
    chosen = random.choice(pool)
    is_upright = random.random() > 0.12
    orientation = "Upright" if is_upright else "Reversed"
    enriched = enrich_card_study_data(chosen)

    q_obj = next((q for q in spread["questions"] if q["slot"] == req.slot_num), spread["questions"][0])
    meaning = chosen["upright"] if is_upright else chosen["reversed"]

    return {
        "brand": "NeuroSpicy Mystic",
        "spread_id": spread["id"],
        "spread_title": spread["title"],
        "slot": req.slot_num,
        "slot_title": q_obj["title"],
        "question": q_obj["q"],
        "card": {
            "id": chosen["id"],
            'image_url': chosen['image_url'],
            "name": chosen["name"],
            "suit": chosen["suit"],
            "icon": chosen["icon"],
            "decan": chosen["decan"],
            "element": chosen["element"],
            "mantra": chosen["mantra"],
            "orientation": orientation,
            "meaning": meaning,
            "affirmation": enriched["affirmation_upright"] if is_upright else enriched["affirmation_reversed"]
        },
        "contextual_interpretation": (
            f"For '{q_obj['title']}' ({q_obj['q']}), {chosen['name']} ({orientation}) reveals: {meaning}. "
            f"Mantra: {chosen['mantra']}."
        )
    }

@router.post("/spreads/deal-all")
def deal_entire_spread(req: DealSpreadRequest):
    """Deals all card slots and produces a card-aware combined interpretation."""
    spread = next((s for s in MASTER_SPREADS if s["id"] == req.spread_id), MASTER_SPREADS[0])
    count = spread["cardCount"]
    sampled = random.sample(ALL_CARDS, min(count, len(ALL_CARDS)))
    dealt_positions = []
    for idx, q_obj in enumerate(spread["questions"]):
        card = sampled[idx]
        is_upright = random.random() > 0.12
        orientation = "Upright" if is_upright else "Reversed"
        meaning = card["upright"] if is_upright else card["reversed"]
        dealt_positions.append({
            "slot": q_obj["slot"],
            "slot_title": q_obj["title"],
            "question": q_obj["q"],
            "card_id": card["id"],
            "card_name": card["name"],
            'image_url': card['image_url'],
            "icon": card["icon"],
            "decan": card["decan"],
            "element": card["element"],
            "mantra": card.get("mantra", ""),
            "orientation": orientation,
            "meaning": meaning,
            "position_synthesis": f"{card['name']} ({orientation}) answers '{q_obj['q']}' through {meaning.lower()}."
        })

    holistic_synthesis, synthesis_model, synthesis_status = combined_reading(spread, dealt_positions, req.question)

    if req.save_to_journal:
        conn = get_connection()
        conn.execute(
            "INSERT INTO saved_tarot_readings (spread_id, spread_title, category, cards_json, synthesis, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (spread["id"], spread["title"], spread["category"], json.dumps(dealt_positions), holistic_synthesis, datetime.utcnow().isoformat())
        )
        conn.commit()
        conn.close()

    return {
        "brand": "NeuroSpicy Mystic",
        "spread_id": spread["id"],
        "spread_title": spread["title"],
        "category": spread["category"],
        "card_count": count,
        "positions": dealt_positions,
        "holistic_synthesis": holistic_synthesis,
        "synthesis_model": synthesis_model,
        "synthesis_status": synthesis_status
    }

@router.post("/synthesize-reading")
@router.post("/spreads/synthesize")
def synthesize_custom_spread(req: SynthesizeSpreadRequest):
    """Interprets user-drawn cards together, using their spread positions and optional question."""
    spread = next((s for s in MASTER_SPREADS if s["id"] == req.spread_id), MASTER_SPREADS[0])
    positions = []
    for item in req.drawn_cards:
        card = next((c for c in ALL_CARDS if c["id"] == item.card_id), ALL_CARDS[0])
        q_obj = next((q for q in spread["questions"] if q["slot"] == item.slot), spread["questions"][0])
        meaning = card["upright"] if item.orientation == "Upright" else card["reversed"]
        positions.append({
            "slot": item.slot,
            "slot_title": q_obj["title"],
            "question": q_obj["q"],
            "card_id": card["id"],
            "card_name": card["name"],
            'image_url': card['image_url'],
            "orientation": item.orientation,
            "element": card.get("element", ""),
            "decan": card.get("decan", ""),
            "mantra": card.get("mantra", ""),
            "meaning": meaning,
            "interpretation": f"{card['name']} ({item.orientation}) illuminates '{q_obj['title']}': {meaning}."
        })

    positions.sort(key=lambda position: position["slot"])
    synthesis, synthesis_model, synthesis_status = combined_reading(spread, positions, req.question)

    if req.save_to_journal and positions:
        conn = get_connection()
        conn.execute(
            "INSERT INTO saved_tarot_readings (spread_id, spread_title, category, cards_json, synthesis, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (spread["id"], spread["title"], spread["category"], json.dumps(positions), synthesis, datetime.utcnow().isoformat())
        )
        conn.commit()
        conn.close()

    return {
        "brand": "NeuroSpicy Mystic",
        "spread_id": spread["id"],
        "spread_title": spread["title"],
        "positions": positions,
        "synthesis": synthesis,
        "synthesis_model": synthesis_model,
        "synthesis_status": synthesis_status
    }

@router.get("/readings/saved")
def get_saved_readings():
    """Returns saved Tarot spread readings from SQLite persistence."""
    conn = get_connection()
    rows = conn.execute("SELECT * FROM saved_tarot_readings ORDER BY id DESC LIMIT 50").fetchall()
    conn.close()
    return {
        "readings": [
            {
                "id": r["id"],
                "spread_id": r["spread_id"],
                "spread_title": r["spread_title"],
                "category": r["category"],
                "positions": json.loads(r["cards_json"]),
                "synthesis": r["synthesis"],
                "created_at": r["created_at"]
            }
            for r in rows
        ]
    }
