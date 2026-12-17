from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional
import uuid

import httpx
from bson import ObjectId
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from pymongo import DESCENDING
from pymongo.database import Database

from app.auth import get_current_user, require_admin, serialize_user
from app.config import settings
from app.database import get_db
from app.schemas import (
    AdminOverviewOut,
    AdminUserUpdate,
    ChartPoint,
    JournalOut,
    JournalUpdate,
    ScanRecordOut,
    UserPublic,
    WeatherDay,
    WeatherResponseOut,
)

router = APIRouter(tags=["Journal, Weather & Admin"])

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_IMAGE_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}

WMO_CODE_LABELS = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
    99: "Severe thunderstorm with hail",
}


def _wmo_label(code: Optional[int]) -> str:
    if code is None:
        return "Unknown"
    return WMO_CODE_LABELS.get(int(code), f"Weather code {code}")


def _save_optional_upload(file: Optional[UploadFile], subfolder: str) -> Optional[str]:
    if file is None or not file.filename:
        return None
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS or (
        file.content_type and file.content_type.lower() not in ALLOWED_IMAGE_MIME_TYPES
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Allowed formats: JPG, PNG, WEBP.",
        )

    raw = file.file.read()
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    if len(raw) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image exceeds {settings.MAX_UPLOAD_MB} MB limit.",
        )
    if len(raw) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")

    target_dir = settings.upload_abs_path / subfolder
    target_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    (target_dir / filename).write_bytes(raw)
    return f"/uploads/{subfolder}/{filename}"


def _serialize_journal(doc: dict, db: Database) -> JournalOut:
    linked_label: Optional[str] = None
    linked_id = doc.get("linked_scan_id")
    if linked_id and ObjectId.is_valid(linked_id):
        scan = db.scans.find_one({"_id": ObjectId(linked_id)}, {"predicted_label": 1})
        if scan:
            linked_label = scan.get("predicted_label")

    return JournalOut(
        id=str(doc["_id"]),
        user_id=str(doc["user_id"]),
        crop_name=doc["crop_name"],
        field_name=doc["field_name"],
        planting_date=doc["planting_date"],
        observation_date=doc["observation_date"],
        notes=doc["notes"],
        image_url=doc.get("image_url"),
        linked_scan_id=linked_id,
        linked_scan_label=linked_label,
        created_at=doc["created_at"],
    )


# ==================== CROP JOURNAL ====================


@router.get("/api/journal", response_model=List[JournalOut])
def list_journal_entries(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> List[JournalOut]:
    cursor = db.crop_journal.find({"user_id": current_user["_id"]}).sort(
        [("observation_date", DESCENDING), ("created_at", DESCENDING)]
    )
    return [_serialize_journal(doc, db) for doc in cursor]


@router.post("/api/journal", response_model=JournalOut, status_code=status.HTTP_201_CREATED)
def create_journal_entry(
    crop_name: str = Form(..., min_length=1, max_length=100),
    field_name: str = Form(..., min_length=1, max_length=120),
    planting_date: str = Form(..., min_length=4, max_length=30),
    observation_date: str = Form(..., min_length=4, max_length=30),
    notes: str = Form(..., min_length=2, max_length=2000),
    linked_scan_id: Optional[str] = Form(default=None),
    image: Optional[UploadFile] = File(default=None),
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> JournalOut:
    cleaned_scan_id = linked_scan_id.strip() if linked_scan_id and linked_scan_id.strip() else None
    if cleaned_scan_id:
        if not ObjectId.is_valid(cleaned_scan_id):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid linked_scan_id.")
        owned_scan = db.scans.find_one(
            {"_id": ObjectId(cleaned_scan_id), "user_id": current_user["_id"]}
        )
        if not owned_scan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Linked scan record was not found for your account.",
            )

    image_url = _save_optional_upload(image, "journal")

    doc = {
        "user_id": current_user["_id"],
        "crop_name": crop_name.strip(),
        "field_name": field_name.strip(),
        "planting_date": planting_date.strip(),
        "observation_date": observation_date.strip(),
        "notes": notes.strip(),
        "image_url": image_url,
        "linked_scan_id": cleaned_scan_id,
        "created_at": datetime.now(timezone.utc),
    }
    res = db.crop_journal.insert_one(doc)
    doc["_id"] = res.inserted_id
    return _serialize_journal(doc, db)


@router.put("/api/journal/{entry_id}", response_model=JournalOut)
def update_journal_entry(
    entry_id: str,
    payload: JournalUpdate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> JournalOut:
    if not ObjectId.is_valid(entry_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid journal entry ID.")

    existing = db.crop_journal.find_one({"_id": ObjectId(entry_id), "user_id": current_user["_id"]})
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found.")

    updates: dict = {}
    for field in ("crop_name", "field_name", "planting_date", "observation_date", "notes"):
        val = getattr(payload, field)
        if val is not None:
            updates[field] = val.strip()

    if payload.linked_scan_id is not None:
        cleaned = payload.linked_scan_id.strip()
        if cleaned == "":
            updates["linked_scan_id"] = None
        else:
            if not ObjectId.is_valid(cleaned):
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid linked_scan_id.")
            owned_scan = db.scans.find_one({"_id": ObjectId(cleaned), "user_id": current_user["_id"]})
            if not owned_scan:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Linked scan not found.")
            updates["linked_scan_id"] = cleaned

    if updates:
        db.crop_journal.update_one({"_id": existing["_id"]}, {"$set": updates})
        existing = db.crop_journal.find_one({"_id": existing["_id"]}) or existing

    return _serialize_journal(existing, db)


@router.delete("/api/journal/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_journal_entry(
    entry_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> None:
    if not ObjectId.is_valid(entry_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid journal entry ID.")

    existing = db.crop_journal.find_one({"_id": ObjectId(entry_id), "user_id": current_user["_id"]})
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found.")

    image_url = existing.get("image_url")
    if image_url and image_url.startswith("/uploads/"):
        file_path = settings.upload_abs_path / image_url.replace("/uploads/", "", 1)
        if file_path.exists():
            file_path.unlink(missing_ok=True)

    db.crop_journal.delete_one({"_id": existing["_id"]})


# ==================== WEATHER ADVISORY (OPEN-METEO) ====================


@router.get("/api/weather", response_model=WeatherResponseOut)
async def get_weather_advisory(
    location: str = Query(..., min_length=2, max_length=120, description="City or region name"),
    _: dict = Depends(get_current_user),
) -> WeatherResponseOut:
    query = location.strip()
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            geo_res = await client.get(
                "https://geocoding-api.open-meteo.com/v1/search",
                params={"name": query, "count": 1, "language": "en", "format": "json"},
            )
            geo_res.raise_for_status()
            geo_data = geo_res.json()

            results = geo_data.get("results") or []
            if not results:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Location '{query}' could not be resolved by Open-Meteo geocoding.",
                )

            place = results[0]
            lat = float(place["latitude"])
            lon = float(place["longitude"])
            display_name = place.get("name", query)
            country = place.get("country")

            forecast_res = await client.get(
                "https://api.open-meteo.com/v1/forecast",
                params={
                    "latitude": lat,
                    "longitude": lon,
                    "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code",
                    "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,relative_humidity_2m_mean",
                    "timezone": "auto",
                    "forecast_days": 7,
                },
            )
            forecast_res.raise_for_status()
            forecast = forecast_res.json()
    except HTTPException:
        raise
    except (httpx.HTTPError, KeyError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Unable to fetch weather data from Open-Meteo right now: {exc}",
        )

    current = forecast.get("current", {})
    daily = forecast.get("daily", {})

    dates = daily.get("time", [])
    t_max = daily.get("temperature_2m_max", [])
    t_min = daily.get("temperature_2m_min", [])
    precip = daily.get("precipitation_sum", [])
    wind_max = daily.get("wind_speed_10m_max", [])
    hum_mean = daily.get("relative_humidity_2m_mean", [])
    w_codes = daily.get("weather_code", [])

    days: List[WeatherDay] = []
    for idx, d in enumerate(dates):
        days.append(
            WeatherDay(
                date=d,
                temp_max_c=t_max[idx] if idx < len(t_max) else None,
                temp_min_c=t_min[idx] if idx < len(t_min) else None,
                precipitation_mm=precip[idx] if idx < len(precip) else None,
                wind_max_kmh=wind_max[idx] if idx < len(wind_max) else None,
                humidity_mean_pct=int(round(hum_mean[idx])) if idx < len(hum_mean) and hum_mean[idx] is not None else None,
                weather_label=_wmo_label(w_codes[idx] if idx < len(w_codes) else None),
            )
        )

    notes: List[str] = []
    curr_wind = current.get("wind_speed_10m")
    curr_hum = current.get("relative_humidity_2m")
    curr_temp = current.get("temperature_2m")
    total_rain_7d = sum(float(x or 0) for x in precip)

    if curr_wind is not None and float(curr_wind) >= 18.0:
        notes.append(
            "Wind speed is elevated today; avoid foliar sprays during windy hours to prevent drift."
        )
    else:
        notes.append(
            "Current wind speeds are moderate to calm, which is generally suitable for routine field work."
        )

    if total_rain_7d >= 15.0:
        notes.append(
            "Significant rainfall is forecast over the next 7 days; adjust irrigation schedules and inspect field drainage."
        )
    elif total_rain_7d == 0:
        notes.append(
            "Dry conditions are forecast over the next 7 days; monitor soil moisture and plan irrigation accordingly."
        )

    if curr_hum is not None and curr_temp is not None and float(curr_hum) >= 70 and float(curr_temp) >= 22:
        notes.append(
            "Warm, humid conditions can support faster pest and fungal activity; schedule regular morning crop scouting."
        )

    return WeatherResponseOut(
        location_name=display_name,
        country=country,
        latitude=lat,
        longitude=lon,
        current_temp_c=curr_temp,
        current_humidity_pct=int(round(curr_hum)) if curr_hum is not None else None,
        current_wind_kmh=curr_wind,
        current_precipitation_mm=current.get("precipitation"),
        current_condition=_wmo_label(current.get("weather_code")),
        daily_forecast=days,
        farming_notes=notes,
        disclaimer=(
            "Weather forecasts from Open-Meteo help plan irrigation, spraying timing, and field scouting. "
            "Weather data cannot diagnose an insect infestation—use visual inspection or the AI Scanner."
        ),
    )


# ==================== ADMIN ANALYTICS & USERS ====================


@router.get("/api/admin/overview", response_model=AdminOverviewOut)
def get_admin_overview(
    _: dict = Depends(require_admin),
    db: Database = Depends(get_db),
) -> AdminOverviewOut:
    from app.routes_scanner import serialize_scan_doc
    from app.ml_model import model_service

    total_users = db.users.count_documents({})
    total_scans = db.scans.count_documents({})
    knowledge_count = db.pest_knowledge.count_documents({})

    # Recent 10 scans with farmer name
    recent_docs = list(db.scans.find({}).sort("created_at", DESCENDING).limit(10))
    user_ids = list({doc["user_id"] for doc in recent_docs if doc.get("user_id")})
    user_map = {}
    if user_ids:
        for u in db.users.find({"_id": {"$in": user_ids}}, {"full_name": 1}):
            user_map[u["_id"]] = u.get("full_name", "Farmer")

    recent_scans: List[ScanRecordOut] = []
    for doc in recent_docs:
        recent_scans.append(
            serialize_scan_doc(
                doc,
                db=db,
                include_pest=False,
                user_name=user_map.get(doc.get("user_id")),
            )
        )

    # Chart 1: Insect scan distribution
    insect_agg = list(
        db.scans.aggregate(
            [
                {"$group": {"_id": "$predicted_label", "count": {"$sum": 1}}},
                {"$sort": {"count": -1}},
            ]
        )
    )
    insect_distribution = [
        ChartPoint(name=item["_id"] or "Unknown", count=item["count"])
        for item in insect_agg
    ]

    # Chart 2: Monthly scan activity (YYYY-MM)
    monthly_agg = list(
        db.scans.aggregate(
            [
                {
                    "$group": {
                        "_id": {
                            "$dateToString": {
                                "format": "%Y-%m",
                                "date": "$created_at",
                            }
                        },
                        "count": {"$sum": 1},
                    }
                },
                {"$sort": {"_id": 1}},
            ]
        )
    )
    monthly_activity = [
        ChartPoint(name=item["_id"] or "Unknown", count=item["count"])
        for item in monthly_agg
    ]

    # Chart 3: Crop distribution across scans
    crop_agg = list(
        db.scans.aggregate(
            [
                {
                    "$group": {
                        "_id": {"$ifNull": ["$crop_name", "Unspecified Crop"]},
                        "count": {"$sum": 1},
                    }
                },
                {"$sort": {"count": -1}},
            ]
        )
    )
    crop_distribution = [
        ChartPoint(name=item["_id"] or "Unspecified Crop", count=item["count"])
        for item in crop_agg
    ]

    return AdminOverviewOut(
        total_users=total_users,
        total_scans=total_scans,
        supported_categories_count=model_service.num_classes,
        knowledge_records_count=knowledge_count,
        recent_scans=recent_scans,
        insect_distribution=insect_distribution,
        monthly_activity=monthly_activity,
        crop_distribution=crop_distribution,
    )


@router.get("/api/admin/users", response_model=List[UserPublic])
def list_users_admin(
    _: dict = Depends(require_admin),
    db: Database = Depends(get_db),
) -> List[UserPublic]:
    docs = db.users.find({}).sort("created_at", DESCENDING)
    return [serialize_user(doc) for doc in docs]


@router.put("/api/admin/users/{user_id}", response_model=UserPublic)
def update_user_admin(
    user_id: str,
    payload: AdminUserUpdate,
    admin_user: dict = Depends(require_admin),
    db: Database = Depends(get_db),
) -> UserPublic:
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid user ID.")

    target = db.users.find_one({"_id": ObjectId(user_id)})
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    if str(target["_id"]) == str(admin_user["_id"]):
        if payload.role == "farmer" or payload.is_active is False:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Administrators cannot demote or deactivate their own active session.",
            )

    updates: dict = {}
    if payload.role is not None:
        updates["role"] = payload.role
    if payload.is_active is not None:
        updates["is_active"] = payload.is_active

    if updates:
        db.users.update_one({"_id": target["_id"]}, {"$set": updates})
        target = db.users.find_one({"_id": target["_id"]}) or target

    return serialize_user(target)
