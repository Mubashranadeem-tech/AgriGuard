from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional
import uuid

from bson import ObjectId
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from pymongo import DESCENDING
from pymongo.database import Database

from app.auth import get_current_user
from app.config import settings
from app.database import get_db
from app.ml_model import model_service
from app.schemas import ClassProbability, ModelInfoOut, PestOut, ScanRecordOut

router = APIRouter(tags=["Model & Insect Scanner"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}


def serialize_pest_doc(doc: Optional[dict]) -> Optional[PestOut]:
    if not doc:
        return None
    return PestOut(
        id=str(doc["_id"]),
        slug=doc["slug"],
        name=doc["name"],
        urdu_name=doc.get("urdu_name"),
        scientific_name=doc.get("scientific_name"),
        ip102_class_id=doc.get("ip102_class_id"),
        model_supported=doc.get("model_supported", False),
        description=doc["description"],
        affected_crops=doc.get("affected_crops", []),
        symptoms=doc.get("symptoms", []),
        potential_damage=doc.get("potential_damage", ""),
        prevention_methods=doc.get("prevention_methods", []),
        protection_guidance=doc.get("protection_guidance", []),
        urdu_summary=doc.get("urdu_summary"),
        sources=doc.get("sources", []),
        updated_at=doc.get("updated_at"),
    )


def serialize_scan_doc(
    doc: dict,
    db: Optional[Database] = None,
    include_pest: bool = True,
    user_name: Optional[str] = None,
) -> ScanRecordOut:
    pest_out: Optional[PestOut] = None
    if include_pest and db is not None:
        pest_doc = db.pest_knowledge.find_one({"ip102_class_id": doc.get("ip102_class_id")})
        pest_out = serialize_pest_doc(pest_doc)

    probs = [ClassProbability(**p) for p in doc.get("probabilities", [])]
    return ScanRecordOut(
        id=str(doc["_id"]),
        user_id=str(doc["user_id"]),
        user_name=user_name,
        image_url=doc["image_url"],
        crop_name=doc.get("crop_name"),
        notes=doc.get("notes"),
        predicted_index=doc["predicted_index"],
        ip102_class_id=doc["ip102_class_id"],
        predicted_label=doc["predicted_label"],
        confidence=doc["confidence"],
        is_uncertain=doc.get("is_uncertain", False),
        uncertainty_message=doc.get("uncertainty_message"),
        probabilities=probs,
        pest_info=pest_out,
        created_at=doc["created_at"],
    )


@router.get("/api/model/summary")
def get_public_model_summary() -> dict:
    info = model_service.info()
    return {
        "loaded": info["loaded"],
        "architecture": info["architecture"],
        "framework": info["framework"],
        "input_size": info["input_size"],
        "normalization": info["normalization"],
        "num_classes": info["num_classes"],
        "confidence_threshold": info["confidence_threshold"],
    }


@router.get("/api/model/info", response_model=ModelInfoOut)
def get_model_info(_: dict = Depends(get_current_user)) -> ModelInfoOut:
    return ModelInfoOut(**model_service.info())


@router.post("/api/scans/predict", response_model=ScanRecordOut, status_code=status.HTTP_201_CREATED)
def predict_insect(
    file: UploadFile = File(...),
    crop_name: Optional[str] = Form(default=None),
    notes: Optional[str] = Form(default=None),
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> ScanRecordOut:
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No image file was provided.")

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS or (
        file.content_type and file.content_type.lower() not in ALLOWED_MIME_TYPES
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Please upload JPG, PNG, or WEBP.",
        )

    raw_bytes = file.file.read()
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded image file is empty.")
    if len(raw_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image exceeds maximum allowed size of {settings.MAX_UPLOAD_MB} MB.",
        )

    if not model_service.loaded:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=model_service.error or "ResNet50 model is not loaded on the server.",
        )

    try:
        prediction = model_service.predict_bytes(raw_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))

    scans_dir = settings.upload_abs_path / "scans"
    scans_dir.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}{ext}"
    (scans_dir / stored_name).write_bytes(raw_bytes)
    image_url = f"/uploads/scans/{stored_name}"

    now = datetime.now(timezone.utc)
    scan_doc = {
        "user_id": current_user["_id"],
        "image_url": image_url,
        "crop_name": crop_name.strip() if crop_name and crop_name.strip() else None,
        "notes": notes.strip() if notes and notes.strip() else None,
        "predicted_index": prediction["predicted_index"],
        "ip102_class_id": prediction["ip102_class_id"],
        "predicted_label": prediction["predicted_label"],
        "confidence": prediction["confidence"],
        "is_uncertain": prediction["is_uncertain"],
        "uncertainty_message": prediction["uncertainty_message"],
        "probabilities": prediction["probabilities"],
        "created_at": now,
    }
    res = db.scans.insert_one(scan_doc)
    scan_doc["_id"] = res.inserted_id
    return serialize_scan_doc(scan_doc, db=db, include_pest=True)


@router.get("/api/scans", response_model=List[ScanRecordOut])
def list_my_scans(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> List[ScanRecordOut]:
    docs = db.scans.find({"user_id": current_user["_id"]}).sort("created_at", DESCENDING)
    return [serialize_scan_doc(doc, db=db, include_pest=True) for doc in docs]


@router.get("/api/scans/{scan_id}", response_model=ScanRecordOut)
def get_scan_detail(
    scan_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> ScanRecordOut:
    if not ObjectId.is_valid(scan_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid scan ID.")

    doc = db.scans.find_one({"_id": ObjectId(scan_id)})
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan record not found.")

    if doc["user_id"] != current_user["_id"] and current_user.get("role") != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    return serialize_scan_doc(doc, db=db, include_pest=True)


@router.delete("/api/scans/{scan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scan(
    scan_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> None:
    if not ObjectId.is_valid(scan_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid scan ID.")

    doc = db.scans.find_one({"_id": ObjectId(scan_id), "user_id": current_user["_id"]})
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan record not found.")

    image_url = doc.get("image_url")
    if image_url and image_url.startswith("/uploads/"):
        path = settings.upload_abs_path / image_url.replace("/uploads/", "", 1)
        if path.exists():
            path.unlink(missing_ok=True)

    db.scans.delete_one({"_id": doc["_id"]})
