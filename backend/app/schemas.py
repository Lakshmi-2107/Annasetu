from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


# --- Auth Schemas ---

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_id: int
    profile: Dict[str, Any]

class BeneficiaryRegister(BaseModel):
    ration_card_number: str
    head_of_family: str
    father_name: Optional[str] = None
    mother_name: Optional[str] = None
    mobile_number: str
    password: str
    category: str = "BPL"
    family_members_count: int = 4
    aadhaar_last4: Optional[str] = None
    address: Optional[str] = None
    district: Optional[str] = None
    assigned_shop_id: Optional[int] = None
    face_descriptor: Optional[List[float]] = None

class BeneficiaryLogin(BaseModel):
    ration_card_number: str
    password: str

class FaceVerifyRequest(BaseModel):
    ration_card_number: str
    face_descriptor: List[float]

class FaceResetPasswordRequest(BaseModel):
    reset_token: str
    new_password: str

class DealerRegister(BaseModel):
    dealer_code: str
    fps_id: str
    name: str
    shop_name: str
    contact_number: str
    password: str
    district: str
    shop_address: str

class DealerLogin(BaseModel):
    dealer_code_or_fps_id: str
    password: str

class AdminRegister(BaseModel):
    officer_code: str
    official_email: str
    name: str
    designation: str
    district: str
    badge_number: str
    password: str

class AdminLogin(BaseModel):
    officer_code_or_email: str
    password: str

# --- Token & Queue Schemas ---

class BookTokenRequest(BaseModel):
    beneficiary_id: int
    shop_id: int
    preferred_slot: Optional[str] = None
    is_priority: bool = False

class TokenOut(BaseModel):
    id: int
    token_number: str
    beneficiary_id: int
    shop_id: int
    slot_time: str
    qr_code_str: str
    queue_position: int
    estimated_wait_minutes: int
    status: str
    priority_flag: bool
    created_at: datetime

    class Config:
        from_attributes = True

class VerifyTokenRequest(BaseModel):
    qr_or_token_code: str
    dealer_id: int

class UpdateTokenStatusRequest(BaseModel):
    token_id: int
    new_status: str

# --- Transaction Schemas ---

class IssueRationRequest(BaseModel):
    token_id: Optional[int] = None
    beneficiary_id: int
    dealer_id: int
    shop_id: int
    items: Dict[str, float]
    total_amount: float
    payment_mode: str = "Cash"
    biometric_verified: bool = True

class TransactionOut(BaseModel):
    id: int
    transaction_code: str
    beneficiary_id: int
    shop_id: int
    items_json: str
    total_amount: float
    payment_mode: str
    biometric_verified: bool
    created_at: datetime

    class Config:
        from_attributes = True

# --- Grievance Schemas ---

class ComplaintCreate(BaseModel):
    beneficiary_id: int
    title: str
    category: str
    description: str
    dealer_id: Optional[int] = None
    shop_id: Optional[int] = None

class ComplaintResolve(BaseModel):
    complaint_id: int
    status: str
    resolution_notes: str

# --- Inventory Schemas ---

class StockUpdate(BaseModel):
    shop_id: int
    product_code: str
    add_quantity: float

# --- AI Agent Request Schemas ---

class QueueSlotRecommendationRequest(BaseModel):
    shop_id: int
    beneficiary_id: int
    is_priority: bool = False

class DemandForecastRequest(BaseModel):
    shop_id: int
    month_year: str = "2026-08"

class FraudCheckRequest(BaseModel):
    shop_id: int
    beneficiary_id: int
    quantity_requested_kg: float
    biometric_match_score: float = 98.5

class ChatbotRequest(BaseModel):
    message: str
    language: str = "English"
    user_id: Optional[int] = None

class GrievanceAIProcessRequest(BaseModel):
    complaint_title: str
    complaint_description: str



class DeliveryItemCreate(BaseModel):
    product_code: str
    quantity_kg: float = Field(gt=0)


class DeliveryCreate(BaseModel):
    beneficiary_id: int
    shop_id: int
    delivery_address: str
    delivery_district: Optional[str] = None
    preferred_slot: Optional[str] = None
    items: List[DeliveryItemCreate]
    priority_flag: bool = False


class DeliveryStatusUpdate(BaseModel):
    status: str


class DeliveryTrackingCreate(BaseModel):
    status: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    notes: Optional[str] = None


class DeliveryItemOut(BaseModel):
    id: int
    product_code: str
    quantity_kg: float

    class Config:
        from_attributes = True


class DeliveryOut(BaseModel):
    id: int
    order_code: str
    beneficiary_id: int
    shop_id: int
    delivery_address: str
    delivery_district: Optional[str] = None
    preferred_slot: Optional[str] = None
    status: str
    total_amount: float
    delivery_fee: float
    priority_flag: bool
    face_verified: bool
    created_at: datetime
    delivered_at: Optional[datetime] = None
    items: List[DeliveryItemOut] = []

    class Config:
        from_attributes = True