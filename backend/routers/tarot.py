"""
AuraMystic 78-Card Tarot Studio, Interactive Study Quiz, Tap-and-Hold Peek & 48 NeuroSpicy Mystic Spreads Router
"""
import json
import random
import os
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

def combined_reading(spread: Dict[str, Any], positions: List[Dict[str, Any]], question: str = "") -> tuple[str, Optional[str]]:
    """Build a position-aware reading; use OpenRouter only when a server key is configured."""
    if not positions:
        return "Choose cards in the spread to create a combined reading.", None

    prompt_data = [{
        "position": p.get("slot_title"),
        "position_question": p.get("question"),
        "card": p.get("card_name"),
        "orientation": p.get("orientation"),
        "meaning": p.get("meaning"),
        "element": p.get("element", "not supplied"),
    } for p in positions]
    api_key = os.getenv("OPENROUTER_API_KEY", "").strip()
    configured_model = os.getenv("OPENROUTER_MODEL", "openrouter/free").strip() or "openrouter/free"
    # Keep this integration on free inference unless a future, explicit code change
    # introduces a separately approved paid-provider setting.
    model = configured_model if configured_model == "openrouter/free" or configured_model.endswith(":free") else "openrouter/free"
    if api_key:
        prompt = (
            "Write a specific, thoughtful Tarot spread interpretation using every supplied position. "
            "Do not repeat a generic template. Start by answering the querent's question in a nuanced way, "
            "then explain each position in the context of its exact prompt, how the cards support or challenge "
            "one another, repeated elements or themes, tensions, and a practical closing takeaway. "
            "Do not claim certainty or predict unavoidable events. Avoid medical, legal, or financial advice. "
            "Do not invent card meanings; interpret only the supplied data. Use clear headings and warm, grounded language.\n\n"
            + json.dumps({"spread": spread.get("title"), "question": question or "No question supplied",
                          "positions": prompt_data}, ensure_ascii=False)
        )
        payload = json.dumps({
            "model": model,
            "messages": [
                {"role": "system", "content": "You are a careful Tarot interpreter. Give a genuinely card-specific, position-aware reading."},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.65,
            "max_tokens": 900
        }).encode("utf-8")
        request = urllib.request.Request(
            "https://openrouter.ai/api/v1/chat/completions",
            data=payload,
            headers={"Authorization": "Bearer " + api_key, "Content-Type": "application/json",
                     "HTTP-Referer": os.getenv("OPENROUTER_SITE_URL", "https://app.neurospicymystic.com"),
                     "X-Title": "Spiritual Vibz Tarot"},
            method="POST"
        )
        try:
            with urllib.request.urlopen(request, timeout=25) as response:
                result = json.loads(response.read().decode("utf-8"))
            content = result.get("choices", [{}])[0].get("message", {}).get("content", "")
            if isinstance(content, list):
                content = "\n".join(part.get("text", "") for part in content if isinstance(part, dict))
            if isinstance(content, str) and content.strip():
                return content.strip(), result.get("model") or model
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError, KeyError, IndexError):
            # Keep readings usable if a free provider is busy or unavailable.
            pass

    elements = [str(p.get("element", "")).strip() for p in positions if p.get("element")]
    repeated = [name for name in sorted(set(elements)) if elements.count(name) > 1]
    lines = [f"{spread.get('title', 'Your Tarot spread')} — combined reading"]
    if question.strip():
        lines.append(f"Your question: {question.strip()}")
    lines.append("")
    lines.append("The story across these cards:")
    for index, p in enumerate(positions):
        meaning = str(p.get("meaning", "")).strip()
        lines.append(
            f"{index + 1}. {p.get('slot_title', 'Position')} — {p.get('card_name')} ({p.get('orientation')}). "
            f"For “{p.get('question', 'this position')},” this card brings {meaning[:1].lower()+meaning[1:] if meaning else 'a prompt for reflection'}."
        )
    if len(positions) > 1:
        first, last = positions[0], positions[-1]
        lines.append("")
        lines.append(
            f"How the positions connect: {first.get('card_name')} in “{first.get('slot_title')}” "
            f"sets the opening theme, while {last.get('card_name')} in “{last.get('slot_title')}” "
            "offers the closing direction. Read the middle cards as the bridge between those two points."
        )
    if repeated:
        lines.append("Recurring element: " + ", ".join(repeated) + ". Notice where that element's themes recur across the spread.")
    lines.append("Reflection: Which card feels most relevant to your situation right now, and what is one realistic next step it suggests? These cards are reflective prompts, not fixed predictions.")
    return "\n\n".join(lines), None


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
            "orientation": orientation,
            "meaning": meaning,
            "position_synthesis": f"{card['name']} ({orientation}) answers '{q_obj['q']}' through {meaning.lower()}."
        })

    holistic_synthesis, synthesis_model = combined_reading(spread, dealt_positions, req.question)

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
        "synthesis_model": synthesis_model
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
            "meaning": meaning,
            "interpretation": f"{card['name']} ({item.orientation}) illuminates '{q_obj['title']}': {meaning}."
        })

    positions.sort(key=lambda position: position["slot"])
    synthesis, synthesis_model = combined_reading(spread, positions, req.question)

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
        "synthesis_model": synthesis_model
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
