from datetime import datetime, timedelta, timezone
import re
from typing import List, Literal, Optional

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status
from groq import AsyncGroq
from pymongo import ASCENDING, DESCENDING
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError

from app.auth import get_current_user, require_admin
from app.config import settings
from app.database import get_db
from app.routes_scanner import serialize_pest_doc
from app.schemas import (
    ChatMessageIn,
    ChatResponseOut,
    ChatSource,
    PestCreate,
    PestOut,
    PestUpdate,
)

router = APIRouter(tags=["Pest Library & AI Assistant"])

URDU_SCRIPT_RE = re.compile(r"[\u0600-\u06FF]")
ROMAN_URDU_HINTS = {
    "kaise", "kya", "fasal", "keere", "keera", "keeday", "bachao", "ilaj",
    "chawal", "gandum", "kapas", "makai", "tiddi", "sundi", "mein", "karein",
    "karain", "roktham", "nuqsan", "alamat", "pani", "khad", "dawai", "spray",
    "kaunsa", "kab", "kyun", "khet", "zameen", "beej", "sabzi", "batao",
}

QUERY_SYNONYMS = {
    "chawal": "rice",
    "dhan": "rice",
    "gandum": "wheat",
    "makai": "maize",
    "bhutta": "maize",
    "kapas": "cotton",
    "angoor": "grapevine",
    "tiddi": "locustoidea",
    "sundi": "borer",
    "keera": "insect",
    "keere": "insect",
    "تیلا": "planthopper aphid",
    "دھان": "rice",
    "گندم": "wheat",
    "ٹڈی": "locustoidea",
    "سنڈی": "borer cutworm",
    "انگور": "ampelophaga grapevine",
    "کیڑوں": "insect pest",
    "بچاؤ": "prevention",
    "علامات": "symptoms",
}


def _detect_language_style(question: str, requested: str) -> tuple[Literal["en", "ur"], str]:
    """Return ('en'|'ur', style_hint) supporting English, Urdu script, and Roman Urdu."""
    if requested == "en":
        return "en", "English"
    if URDU_SCRIPT_RE.search(question):
        return "ur", "Urdu script (اردو)"
    words = set(re.findall(r"[a-zA-Z]+", question.lower()))
    if words & ROMAN_URDU_HINTS:
        return "ur", "Roman Urdu (or clear Urdu matching the farmer's style)"
    if requested == "ur":
        return "ur", "Urdu script (اردو)"
    return "en", "English"


def _score_pest_record(question: str, doc: dict) -> int:
    q_lower = question.lower()
    expanded_terms = set(re.findall(r"[a-zA-Z0-9\u0600-\u06FF]+", q_lower))
    for k, v in QUERY_SYNONYMS.items():
        if k in q_lower:
            expanded_terms.update(v.split())

    searchable_parts = [
        doc.get("name", ""),
        doc.get("urdu_name") or "",
        doc.get("scientific_name") or "",
        doc.get("description", ""),
        " ".join(doc.get("affected_crops", [])),
        " ".join(doc.get("symptoms", [])),
        doc.get("potential_damage", ""),
        " ".join(doc.get("prevention_methods", [])),
        " ".join(doc.get("protection_guidance", [])),
        doc.get("urdu_summary") or "",
    ]
    haystack = " ".join(searchable_parts).lower()
    haystack_words = set(re.findall(r"[a-zA-Z0-9\u0600-\u06FF]+", haystack))

    score = 0
    if doc.get("name", "").lower() in q_lower:
        score += 12
    for crop in doc.get("affected_crops", []):
        crop_words = set(re.findall(r"[a-zA-Z0-9]+", crop.lower()))
        if crop.lower() in q_lower or (crop_words & expanded_terms):
            score += 4

    stop_words = {
        "how", "what", "when", "where", "which", "does", "with", "from",
        "that", "this", "the", "for", "and", "are", "can", "you", "tell",
        "about", "please", "give", "show", "have",
    }
    name_words = set(re.findall(r"[a-zA-Z0-9\u0600-\u06FF]+", doc.get("name", "").lower()))
    for term in expanded_terms:
        if len(term) < 3 or term in stop_words:
            continue
        if term in name_words:
            score += 5
        elif term in haystack_words:
            score += 2
    return score


# ==================== PEST KNOWLEDGE LIBRARY ====================


@router.get("/api/pests", response_model=List[PestOut])
def list_pests(
    q: Optional[str] = Query(default=None),
    model_supported: Optional[bool] = Query(default=None),
    _: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> List[PestOut]:
    query_filter: dict = {}
    if model_supported is not None:
        query_filter["model_supported"] = model_supported
    if q and q.strip():
        pattern = {"$regex": re.escape(q.strip()), "$options": "i"}
        query_filter["$or"] = [
            {"name": pattern},
            {"scientific_name": pattern},
            {"urdu_name": pattern},
            {"description": pattern},
            {"affected_crops": pattern},
            {"symptoms": pattern},
        ]

    docs = db.pest_knowledge.find(query_filter).sort("name", ASCENDING)
    return [serialize_pest_doc(d) for d in docs if d]  # type: ignore[misc]


@router.get("/api/pests/{slug_or_id}", response_model=PestOut)
def get_pest(
    slug_or_id: str,
    _: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> PestOut:
    doc = db.pest_knowledge.find_one({"slug": slug_or_id})
    if not doc and ObjectId.is_valid(slug_or_id):
        doc = db.pest_knowledge.find_one({"_id": ObjectId(slug_or_id)})
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pest record not found.")
    return serialize_pest_doc(doc)  # type: ignore[return-value]


@router.post("/api/pests", response_model=PestOut, status_code=status.HTTP_201_CREATED)
def create_pest(
    payload: PestCreate,
    _: dict = Depends(require_admin),
    db: Database = Depends(get_db),
) -> PestOut:
    doc = payload.model_dump()
    doc["slug"] = doc["slug"].strip().lower()
    doc["updated_at"] = datetime.now(timezone.utc)
    try:
        res = db.pest_knowledge.insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="A pest record with this slug already exists.")
    doc["_id"] = res.inserted_id
    return serialize_pest_doc(doc)  # type: ignore[return-value]


@router.put("/api/pests/{pest_id}", response_model=PestOut)
def update_pest(
    pest_id: str,
    payload: PestUpdate,
    _: dict = Depends(require_admin),
    db: Database = Depends(get_db),
) -> PestOut:
    if not ObjectId.is_valid(pest_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid pest ID.")
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    updates["updated_at"] = datetime.now(timezone.utc)
    res = db.pest_knowledge.find_one_and_update(
        {"_id": ObjectId(pest_id)},
        {"$set": updates},
        return_document=True,
    )
    if not res:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pest record not found.")
    return serialize_pest_doc(res)  # type: ignore[return-value]


@router.delete("/api/pests/{pest_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_pest(
    pest_id: str,
    _: dict = Depends(require_admin),
    db: Database = Depends(get_db),
) -> None:
    if not ObjectId.is_valid(pest_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid pest ID.")
    res = db.pest_knowledge.delete_one({"_id": ObjectId(pest_id)})
    if res.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pest record not found.")


# ==================== DYNAMIC AI AGRICULTURAL ADVISOR ====================


def _build_retrieval_fallback(
    question: str,
    docs: List[dict],
    lang: Literal["en", "ur"],
) -> str:
    if docs:
        sections = []
        for doc in docs:
            if lang == "ur":
                title = doc.get("urdu_name") or doc["name"]
                summary = doc.get("urdu_summary") or doc["description"]
                crops = ", ".join(doc.get("affected_crops", []))
                sections.append(f"• {title} ({doc['name']})\nمتاثرہ فصلیں: {crops}\n{summary}")
            else:
                crops = ", ".join(doc.get("affected_crops", []))
                symptoms = "; ".join(doc.get("symptoms", [])[:3])
                prevention = "; ".join(doc.get("prevention_methods", [])[:3])
                sections.append(
                    f"**{doc['name']}** ({doc.get('scientific_name') or 'Agricultural Record'}):\n"
                    f"- Affected crops: {crops}\n"
                    f"- Symptoms: {symptoms}\n"
                    f"- Prevention: {prevention}"
                )
        return "\n\n".join(sections)

    if lang == "ur":
        return (
            "اس وقت لائیو AI سروس سے رابطہ نہیں ہو سکا۔ براہ کرم اپنا انٹرنیٹ یا API کنفیگریشن چیک کریں، "
            "یا مقامی زرعی ماہر سے مشورہ کریں۔"
        )
    return (
        "The live AI advisor is currently unreachable. Please check your API "
        "configuration or internet connectivity and try again."
    )


def _build_system_prompt(
    lang_style: str,
    user_location: str,
    pest_context_summary: Optional[str],
    kb_context: str,
) -> str:
    parts = [
        "You are AgriGuard AI, an expert senior agricultural advisor, entomologist, and plant protection specialist.",
        "Your mission is to help farmers and agronomists protect their crops with practical, accurate, field-ready advice.",
        "",
        "Capabilities & Guidelines:",
        "1. Pest Identification & Damage: Explain pest biology, life stages, crop symptoms, scouting tips, and economic damage thresholds.",
        "2. Integrated Pest Management (IPM): Provide balanced, practical guidance covering:",
        "   - Cultural & preventive methods (crop rotation, field sanitation, resistant varieties, trap crops, irrigation timing).",
        "   - Organic & biological controls (neem/azadirachtin, Bacillus thuringiensis (Bt), pheromone/sticky traps, conserving natural predators like ladybirds, spiders, and Trichogramma).",
        "   - Chemical treatment options when thresholds are exceeded: mention relevant active-ingredient classes or targeted treatments, and always include brief, clear safety advice (follow local registered product labels, wear PPE, avoid spraying during high winds/blooming hours for pollinators, and respect pre-harvest intervals).",
        "3. Weather-Based Precautions: Factor in wind drift, rainfall wash-off, humidity-driven outbreaks, and optimal morning/evening spray windows.",
        "4. General Farming Queries: Answer any custom question about soil health, fertilizers, irrigation, sowing schedules, weed management, or post-harvest care freely—never refuse a valid farming question just because it isn't in a preset list.",
        f"5. Response Language: Reply clearly and warmly in {lang_style}. Use clean formatting with short headings or bullet points for easy reading on mobile.",
    ]

    if user_location:
        parts.append(f"\nFarmer's Location: {user_location} (adapt seasonal/climate context appropriately when relevant).")

    if pest_context_summary:
        parts.append(
            "\nACTIVE DETECTED PEST CONTEXT FROM SCANNER:\n"
            f"{pest_context_summary}\n"
            "The user has recently scanned this pest image. Use this context automatically whenever they ask about their scan, treatment, prevention, or follow-up questions."
        )

    if kb_context:
        parts.append(
            "\nRelevant Verified Knowledge Base Notes (use as helpful reference alongside your broader agronomic expertise):\n"
            f"{kb_context}"
        )

    return "\n".join(parts)


@router.post("/api/assistant/chat", response_model=ChatResponseOut)
async def assistant_chat(
    payload: ChatMessageIn,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> ChatResponseOut:
    question = payload.question.strip()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please enter a question for the AI agricultural advisor.",
        )

    lang, lang_style = _detect_language_style(question, payload.language)

    # Resolve active pest context: explicit from UI OR user's latest scan within last 60 minutes
    active_pest_label: Optional[str] = None
    pest_context_summary: Optional[str] = None

    if payload.pest_context and payload.pest_context.predicted_label.strip():
        ctx = payload.pest_context
        active_pest_label = ctx.predicted_label.strip()
        conf_str = f" ({ctx.confidence * 100:.1f}% confidence)" if ctx.confidence is not None else ""
        crop_str = f", associated crop: {ctx.crop_name}" if ctx.crop_name else ""
        id_str = f", IP102 class #{ctx.ip102_class_id}" if ctx.ip102_class_id is not None else ""
        pest_context_summary = f"Detected Pest: {active_pest_label}{conf_str}{id_str}{crop_str}"
    else:
        recent_cutoff = datetime.now(timezone.utc) - timedelta(minutes=60)
        latest_scans = list(
            db.scans.find({"user_id": current_user["_id"]}).sort("created_at", DESCENDING).limit(1)
        )
        if latest_scans:
            latest = latest_scans[0]
            created_at = latest.get("created_at")
            if created_at:
                if created_at.tzinfo is None:
                    created_at = created_at.replace(tzinfo=timezone.utc)
                if created_at >= recent_cutoff:
                    active_pest_label = latest.get("predicted_label")
                    conf = latest.get("confidence", 0.0)
                    crop = latest.get("crop_name")
                    crop_str = f", associated crop: {crop}" if crop else ""
                    pest_context_summary = (
                        f"Most Recent Scan (within last hour): {active_pest_label} "
                        f"({conf * 100:.1f}% confidence, IP102 #{latest.get('ip102_class_id')}){crop_str}"
                    )

    # Retrieve relevant KB records to enrich context and return helpful library links
    search_query = f"{question} {active_pest_label or ''}".strip()
    all_pests = list(db.pest_knowledge.find({}))
    scored = []
    for doc in all_pests:
        score = _score_pest_record(search_query, doc)
        if score >= 4:
            scored.append((score, doc))
    scored.sort(key=lambda pair: pair[0], reverse=True)
    top_docs = [doc for _, doc in scored[:3]]

    retrieved_sources = [
        ChatSource(slug=d["slug"], name=d["name"], sources=d.get("sources", []))
        for d in top_docs
    ]

    kb_blocks = []
    for d in top_docs:
        kb_blocks.append(
            f"- {d['name']} ({d.get('scientific_name') or 'N/A'}): "
            f"Crops: {', '.join(d.get('affected_crops', []))}. "
            f"Symptoms: {'; '.join(d.get('symptoms', [])[:3])}. "
            f"Prevention: {'; '.join(d.get('prevention_methods', [])[:3])}."
        )

    system_prompt = _build_system_prompt(
        lang_style=lang_style,
        user_location=current_user.get("location", ""),
        pest_context_summary=pest_context_summary,
        kb_context="\n".join(kb_blocks),
    )

    api_key = settings.GROQ_API_KEY.strip()
    if api_key:
        messages = [{"role": "system", "content": system_prompt}]
        for turn in payload.history[-10:]:
            messages.append({"role": turn.role, "content": turn.content})
        messages.append({"role": "user", "content": question})

        candidate_models = []
        for m in (
            settings.GROQ_MODEL,
            "openai/gpt-oss-120b",
            "qwen/qwen3.8-27b",
            "openai/gpt-oss-20b",
            "llama-3.3-70b-versatile",
        ):
            if m and m not in candidate_models:
                candidate_models.append(m)

        client = AsyncGroq(api_key=api_key, timeout=25.0)
        for model_name in candidate_models:
            try:
                completion = await client.chat.completions.create(
                    model=model_name,
                    messages=messages,  # type: ignore[arg-type]
                    temperature=0.35,
                    max_tokens=1200,
                )
                content = (completion.choices[0].message.content or "").strip()
                if content:
                    return ChatResponseOut(
                        answer=content,
                        language_used=lang,
                        mode="groq_ai",
                        model_used=model_name,
                        used_pest_context=active_pest_label,
                        retrieved_records=retrieved_sources,
                    )
            except Exception:
                continue

    fallback_answer = _build_retrieval_fallback(question, top_docs, lang)
    return ChatResponseOut(
        answer=fallback_answer,
        language_used=lang,
        mode="rag_retrieval",
        model_used=None,
        used_pest_context=active_pest_label,
        retrieved_records=retrieved_sources,
    )
