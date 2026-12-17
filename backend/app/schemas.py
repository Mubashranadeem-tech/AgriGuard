from datetime import datetime
import re
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")
LETTERS_ONLY_REGEX = re.compile(r"^[A-Za-z\s]+$")


def _normalize_spaces(value: str) -> str:
    return re.sub(r"\s+", " ", value.strip())


def validate_letters_field(value: str, field_label: str, min_letters: int) -> str:
    cleaned = _normalize_spaces(value)
    if not cleaned or not LETTERS_ONLY_REGEX.match(cleaned):
        raise ValueError(f"{field_label} must contain only letters and spaces (no numbers or symbols).")
    letter_count = len(cleaned.replace(" ", ""))
    if letter_count < min_letters:
        if min_letters == 4:
            raise ValueError(f"{field_label} must be more than 3 letters (at least 4 letters).")
        raise ValueError(f"{field_label} must be at least {min_letters} letters.")
    return cleaned


def validate_email_value(value: str) -> str:
    cleaned = value.strip().lower()
    if not cleaned or "@" not in cleaned or cleaned.count("@") != 1 or ".." in cleaned or not EMAIL_REGEX.match(cleaned):
        raise ValueError("Please enter a valid email address with '@' (e.g. farmer@example.com).")
    return cleaned


def validate_strong_password(value: str) -> str:
    if len(value) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    if not re.search(r"[A-Z]", value):
        raise ValueError("Password must include at least one uppercase letter.")
    if not re.search(r"[a-z]", value):
        raise ValueError("Password must include at least one lowercase letter.")
    if not re.search(r"\d", value):
        raise ValueError("Password must include at least one number.")
    if not re.search(r"[^A-Za-z0-9]", value):
        raise ValueError("Password must include at least one special character (e.g. @, #, $, !).")
    return value


# ---------- Auth & Users ----------

class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=4, max_length=100)
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=8, max_length=128)
    location: str = Field(..., min_length=2, max_length=120)
    farm_name: Optional[str] = Field(default=None, max_length=120)

    @field_validator("full_name")
    @classmethod
    def check_full_name(cls, v: str) -> str:
        return validate_letters_field(v, "Full name", 4)

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return validate_email_value(v)

    @field_validator("password")
    @classmethod
    def check_password(cls, v: str) -> str:
        return validate_strong_password(v)

    @field_validator("location")
    @classmethod
    def check_location(cls, v: str) -> str:
        return validate_letters_field(v, "City or district", 2)

    @field_validator("farm_name")
    @classmethod
    def check_farm_name(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        if not v.strip():
            return ""
        return validate_letters_field(v, "Farm name", 2)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return validate_email_value(v)

    @field_validator("password")
    @classmethod
    def check_password(cls, v: str) -> str:
        if not v:
            raise ValueError("Password is required.")
        return v


class UserPublic(BaseModel):
    id: str
    full_name: str
    email: str
    role: Literal["farmer", "admin"]
    location: str
    farm_name: Optional[str] = None
    is_active: bool = True
    created_at: datetime


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=4, max_length=100)
    location: Optional[str] = Field(default=None, min_length=2, max_length=120)
    farm_name: Optional[str] = Field(default=None, max_length=120)

    @field_validator("full_name")
    @classmethod
    def check_full_name(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return validate_letters_field(v, "Full name", 4)

    @field_validator("location")
    @classmethod
    def check_location(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return validate_letters_field(v, "City or district", 2)

    @field_validator("farm_name")
    @classmethod
    def check_farm_name(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        if not v.strip():
            return ""
        return validate_letters_field(v, "Farm name", 2)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic


class AdminUserUpdate(BaseModel):
    role: Optional[Literal["farmer", "admin"]] = None
    is_active: Optional[bool] = None


# ---------- Pest Knowledge Base ----------

class PestBase(BaseModel):
    slug: str = Field(..., min_length=2, max_length=100)
    name: str = Field(..., min_length=2, max_length=120)
    urdu_name: Optional[str] = Field(default=None, max_length=120)
    scientific_name: Optional[str] = Field(default=None, max_length=120)
    ip102_class_id: Optional[int] = None
    model_supported: bool = False
    description: str = Field(..., min_length=10)
    affected_crops: List[str] = Field(default_factory=list)
    symptoms: List[str] = Field(default_factory=list)
    potential_damage: str = Field(..., min_length=5)
    prevention_methods: List[str] = Field(default_factory=list)
    protection_guidance: List[str] = Field(default_factory=list)
    urdu_summary: Optional[str] = None
    sources: List[str] = Field(default_factory=list)


class PestCreate(PestBase):
    pass


class PestUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    urdu_name: Optional[str] = None
    scientific_name: Optional[str] = None
    description: Optional[str] = None
    affected_crops: Optional[List[str]] = None
    symptoms: Optional[List[str]] = None
    potential_damage: Optional[str] = None
    prevention_methods: Optional[List[str]] = None
    protection_guidance: Optional[List[str]] = None
    urdu_summary: Optional[str] = None
    sources: Optional[List[str]] = None


class PestOut(PestBase):
    id: str
    updated_at: Optional[datetime] = None


# ---------- Model & Scanner ----------

class ClassProbability(BaseModel):
    class_index: int
    ip102_class_id: int
    label: str
    probability: float


class ScanRecordOut(BaseModel):
    id: str
    user_id: str
    user_name: Optional[str] = None
    image_url: str
    crop_name: Optional[str] = None
    notes: Optional[str] = None
    predicted_index: int
    ip102_class_id: int
    predicted_label: str
    confidence: float
    is_uncertain: bool
    uncertainty_message: Optional[str] = None
    probabilities: List[ClassProbability] = Field(default_factory=list)
    pest_info: Optional[PestOut] = None
    created_at: datetime


class ModelInfoOut(BaseModel):
    loaded: bool
    architecture: str
    framework: str
    checkpoint_path: str
    input_size: str
    normalization: dict
    num_classes: int
    supported_ip102_ids: List[int]
    class_mapping: List[dict]
    confidence_threshold: float
    checkpoint_metadata: dict
    error: Optional[str] = None


# ---------- AI Assistant ----------

class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=4000)


class DetectedPestContext(BaseModel):
    predicted_label: str
    confidence: Optional[float] = None
    ip102_class_id: Optional[int] = None
    crop_name: Optional[str] = None
    scan_id: Optional[str] = None


class ChatMessageIn(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    language: Literal["en", "ur", "auto"] = "auto"
    history: List[ChatTurn] = Field(default_factory=list)
    pest_context: Optional[DetectedPestContext] = None


class ChatSource(BaseModel):
    slug: str
    name: str
    sources: List[str]


class ChatResponseOut(BaseModel):
    answer: str
    language_used: Literal["en", "ur"]
    mode: Literal["groq_ai", "rag_retrieval"]
    model_used: Optional[str] = None
    used_pest_context: Optional[str] = None
    retrieved_records: List[ChatSource] = Field(default_factory=list)


# ---------- Weather ----------

class WeatherDay(BaseModel):
    date: str
    temp_max_c: Optional[float] = None
    temp_min_c: Optional[float] = None
    precipitation_mm: Optional[float] = None
    wind_max_kmh: Optional[float] = None
    humidity_mean_pct: Optional[int] = None
    weather_label: str


class WeatherResponseOut(BaseModel):
    location_name: str
    country: Optional[str] = None
    latitude: float
    longitude: float
    current_temp_c: Optional[float] = None
    current_humidity_pct: Optional[int] = None
    current_wind_kmh: Optional[float] = None
    current_precipitation_mm: Optional[float] = None
    current_condition: str
    daily_forecast: List[WeatherDay] = Field(default_factory=list)
    farming_notes: List[str] = Field(default_factory=list)
    disclaimer: str


# ---------- Crop Journal ----------

class JournalCreate(BaseModel):
    crop_name: str = Field(..., min_length=1, max_length=100)
    field_name: str = Field(..., min_length=1, max_length=120)
    planting_date: str = Field(..., min_length=4, max_length=30)
    observation_date: str = Field(..., min_length=4, max_length=30)
    notes: str = Field(..., min_length=2, max_length=2000)
    linked_scan_id: Optional[str] = None


class JournalUpdate(BaseModel):
    crop_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    field_name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    planting_date: Optional[str] = None
    observation_date: Optional[str] = None
    notes: Optional[str] = None
    linked_scan_id: Optional[str] = None


class JournalOut(BaseModel):
    id: str
    user_id: str
    crop_name: str
    field_name: str
    planting_date: str
    observation_date: str
    notes: str
    image_url: Optional[str] = None
    linked_scan_id: Optional[str] = None
    linked_scan_label: Optional[str] = None
    created_at: datetime


# ---------- Admin Overview ----------

class ChartPoint(BaseModel):
    name: str
    count: int


class AdminOverviewOut(BaseModel):
    total_users: int
    total_scans: int
    supported_categories_count: int
    knowledge_records_count: int
    recent_scans: List[ScanRecordOut]
    insect_distribution: List[ChartPoint]
    monthly_activity: List[ChartPoint]
    crop_distribution: List[ChartPoint]
