from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean, Text,Numeric,func,BigInteger
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=True)
    mobile_number = Column(String, unique=True, index=True, nullable=True)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    beneficiary_profile = relationship("Beneficiary", back_populates="user", uselist=False)
    dealer_profile = relationship("Dealer", back_populates="user", uselist=False)
    officer_profile = relationship("Officer", back_populates="user", uselist=False)
    notifications = relationship("Notification", back_populates="user")

class Beneficiary(Base):
    __tablename__ = "beneficiaries"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    ration_card_number = Column(String, unique=True, index=True, nullable=False)
    head_of_family = Column(String, nullable=False)
    father_name = Column(String, nullable=True)
    mother_name = Column(String, nullable=True)
    category = Column(String, nullable=False) # 'BPL', 'AAY', 'APL', 'PHH'
    family_members_count = Column(Integer, default=1)
    mobile_number = Column(String, nullable=False)
    aadhaar_last4 = Column(String, nullable=True)
    address = Column(String, nullable=True)
    district = Column(String, nullable=True)
    pincode = Column(String, nullable=True, default="560001")
    state = Column(String, default="Karnataka")
    assigned_shop_id = Column(Integer, ForeignKey("shops.id"), nullable=True)
    face_descriptor = Column(Text, nullable=True)

    user = relationship("User", back_populates="beneficiary_profile")
    assigned_shop = relationship("Shop", back_populates="beneficiaries")
    tokens = relationship("Token", back_populates="beneficiary")
    transactions = relationship("Transaction", back_populates="beneficiary")
    complaints = relationship("Complaint", back_populates="beneficiary")

class Dealer(Base):
    __tablename__ = "dealers"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    dealer_code = Column(String, unique=True, index=True, nullable=False)
    fps_id = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    shop_name = Column(String, nullable=False)
    shop_address = Column(String, nullable=False)
    district = Column(String, nullable=False)
    state = Column(String, default="Karnataka")
    contact_number = Column(String, nullable=False)
    status = Column(String, default="active") # 'active', 'suspended'

    user = relationship("User", back_populates="dealer_profile")
    shops = relationship("Shop", back_populates="dealer")
    transactions = relationship("Transaction", back_populates="dealer")

class Officer(Base):
    __tablename__ = "officers"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    officer_code = Column(String, unique=True, index=True, nullable=False)
    official_email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    designation = Column(String, nullable=False) # e.g. 'District Supply Officer'
    jurisdiction_district = Column(String, nullable=False)
    badge_number = Column(String, nullable=False)

    user = relationship("User", back_populates="officer_profile")
class Shop(Base):
    __tablename__ = "shops"

    id = Column(Integer, primary_key=True, index=True)
    fps_id = Column(String, unique=True, index=True, nullable=False)
    shop_name = Column(String, nullable=False)

    dealer_id = Column(
        Integer,
        ForeignKey("dealers.id", ondelete="SET NULL"),
        nullable=True
    )

    district = Column(String, nullable=False)
    pincode = Column(String, nullable=True)
    state = Column(String, nullable=False)
    address = Column(String, nullable=True)
    opening_time = Column(String, nullable=True)
    closing_time = Column(String, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    current_queue_count = Column(Integer, nullable=False, default=0)
    est_wait_per_person_mins = Column(Float, nullable=True)

    dealer = relationship(
        "Dealer",
        back_populates="shops"
    )

    beneficiaries = relationship(
        "Beneficiary",
        back_populates="assigned_shop"
    )

    inventory = relationship(
        "Inventory",
        back_populates="shop"
    )

    tokens = relationship(
        "Token",
        back_populates="shop"
    )

    transactions = relationship(
        "Transaction",
        back_populates="shop"
    )
class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, unique=True, nullable=False)
    name = Column(String, nullable=False)
    category = Column(String)
    unit = Column(String)
    subsidized_price = Column(Float)
    monthly_quota_per_head = Column(Float)

    inventory_items = relationship(
        "Inventory",
        back_populates="product"
    )

class Inventory(Base):
    __tablename__ = "inventory"

    id = Column(Integer, primary_key=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    stock_available = Column(Float, default=0.0) # in kg or liters
    stock_allocated = Column(Float, default=0.0)
    reorder_threshold = Column(Float, default=100.0)
    last_restocked = Column(DateTime, default=datetime.utcnow)

    shop = relationship("Shop", back_populates="inventory")
    product = relationship("Product", back_populates="inventory_items")

class StockAllocation(Base):
    __tablename__ = "stock_allocations"

    id = Column(Integer, primary_key=True, index=True)

    shop_id = Column(
        Integer,
        ForeignKey("shops.id"),
        nullable=False
    )

    product_id = Column(
        Integer,
        ForeignKey("products.id"),
        nullable=False
    )

    quantity = Column(Float, nullable=False)

    status = Column(
        String,
        default="PENDING"
    )

    allocated_at = Column(
        DateTime,
        default=datetime.utcnow
    )

    received_at = Column(
        DateTime,
        nullable=True
    )

    allocated_by = Column(
        String,
        nullable=True
    )

    notes = Column(
        Text,
        nullable=True
    )

    shop = relationship("Shop")
    product = relationship("Product")

class Token(Base):
    __tablename__ = "tokens"

    id = Column(Integer, primary_key=True, index=True)
    token_number = Column(String, unique=True, index=True, nullable=False)
    beneficiary_id = Column(Integer, ForeignKey("beneficiaries.id", ondelete="CASCADE"), nullable=False)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=False)
    slot_time = Column(String, nullable=False) # e.g. "2026-08-06 10:30 AM"
    qr_code_str = Column(Text, nullable=False)
    queue_position = Column(Integer, nullable=False)
    estimated_wait_minutes = Column(Integer, nullable=False)
    status = Column(String, default="booked") # 'booked', 'waiting', 'called', 'fulfilled', 'cancelled', 'expired'
    priority_flag = Column(Boolean, default=False) # Senior Citizen / Disability priority
    grace_period_minutes = Column(Integer, default=30)
    expired_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    beneficiary = relationship("Beneficiary", back_populates="tokens")
    shop = relationship("Shop", back_populates="tokens")
    transaction = relationship("Transaction", back_populates="token", uselist=False)

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_code = Column(String, unique=True, index=True, nullable=False)
    token_id = Column(Integer, ForeignKey("tokens.id"), nullable=True)
    beneficiary_id = Column(Integer, ForeignKey("beneficiaries.id", ondelete="CASCADE"), nullable=False)
    dealer_id = Column(Integer, ForeignKey("dealers.id"), nullable=False)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=False)
    items_json = Column(Text, nullable=False) # JSON string of item breakdowns
    total_amount = Column(Float, nullable=False)
    payment_mode = Column(String, default="Cash") # 'Cash', 'UPI', 'Direct Subsidy'
    biometric_verified = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    token = relationship("Token", back_populates="transaction")
    beneficiary = relationship("Beneficiary", back_populates="transactions")
    dealer = relationship("Dealer", back_populates="transactions")
    shop = relationship("Shop", back_populates="transactions")

class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)
    complaint_code = Column(String, unique=True, index=True, nullable=False)
    beneficiary_id = Column(Integer, ForeignKey("beneficiaries.id", ondelete="CASCADE"), nullable=False)
    dealer_id = Column(Integer, ForeignKey("dealers.id"), nullable=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=True)
    title = Column(String, nullable=False)
    category = Column(String, nullable=False) # 'Under-weighing', 'Overcharging', 'Shop Closed', 'Quality Issue'
    description = Column(Text, nullable=False)
    priority = Column(String, default="Medium") # 'Low', 'Medium', 'High', 'Urgent'
    status = Column(String, default="submitted") # 'submitted', 'under_review', 'resolved', 'rejected'
    resolution_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)

    beneficiary = relationship("Beneficiary", back_populates="complaints")

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    channel = Column(String, default="SMS") # 'SMS', 'WhatsApp', 'Push'
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="notifications")

class DemandForecast(Base):
    __tablename__ = "demand_forecasts"

    id = Column(Integer, primary_key=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    month_year = Column(String, nullable=False) # "2026-08"
    predicted_demand_kg = Column(Float, nullable=False)
    recommended_allocation_kg = Column(Float, nullable=False)
    confidence_score = Column(Float, default=0.92)

class FraudAlert(Base):
    __tablename__ = "fraud_alerts"

    id = Column(Integer, primary_key=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=True)
    beneficiary_id = Column(Integer, ForeignKey("beneficiaries.id", ondelete="CASCADE"), nullable=True)
    alert_type = Column(String, nullable=False) # 'Biometric Mismatch', 'Multiple Claims', 'Stock Divergence'
    risk_score = Column(Integer, nullable=False) # 0 to 100
    details = Column(Text, nullable=False)
    status = Column(String, default="open") # 'open', 'investigating', 'resolved', 'dismissed'
    timestamp = Column(DateTime, default=datetime.utcnow)

class AuditLog(Base):
    __tablename__ = "audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    action = Column(String, nullable=False)
    performed_by = Column(String, nullable=False)
    role = Column(String, nullable=False)
    entity_type = Column(String, nullable=False)
    entity_id = Column(String, nullable=False)
    details_json = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)

class PersistedSession(Base):
    __tablename__ = "persisted_sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, unique=True, index=True, nullable=False)
    user_id = Column(Integer, nullable=True)
    role = Column(String, nullable=True)
    token = Column(Text, nullable=False)
    user_data_json = Column(Text, nullable=True)
    theme = Column(String, default="dark")
    language = Column(String, default="English")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)

class Announcement(Base):
    __tablename__ = "announcements"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    category = Column(String, default="General") # 'General', 'Quota Update', 'Shop Timing', 'Emergency'
    publisher = Column(String, default="Department of Food & Public Distribution")
    created_at = Column(DateTime, default=datetime.utcnow)

class MasterBeneficiary(Base):
    __tablename__ = "master_beneficiaries"

    id = Column(Integer, primary_key=True, index=True)
    ration_card_number = Column(String, unique=True, index=True, nullable=False)
    head_of_family = Column(String, nullable=False)
    category = Column(String, nullable=False) # 'BPL', 'AAY', 'APL', 'PHH'
    family_members_count = Column(Integer, default=1)
    mobile_number = Column(String, nullable=False)
    aadhaar_last4 = Column(String, nullable=True)
    address = Column(String, nullable=True)
    district = Column(String, nullable=True)
    assigned_shop_id = Column(Integer, nullable=True)

class MasterDealer(Base):
    __tablename__ = "master_dealers"

    id = Column(Integer, primary_key=True, index=True)
    dealer_code = Column(String, unique=True, index=True, nullable=False)
    fps_id = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    shop_name = Column(String, nullable=False)
    shop_address = Column(String, nullable=False)
    district = Column(String, nullable=False)
    contact_number = Column(String, nullable=False)

class MasterOfficer(Base):
    __tablename__ = "master_officers"

    id = Column(Integer, primary_key=True, index=True)
    officer_code = Column(String, unique=True, index=True, nullable=False)
    official_email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    designation = Column(String, nullable=False)
    jurisdiction_district = Column(String, nullable=False)
    badge_number = Column(String, nullable=False)

class DeliveryOrder(Base):
    __tablename__ = "delivery_orders"

    id = Column(BigInteger, primary_key=True, index=True)
    order_code = Column(String(30), unique=True, nullable=False, index=True)

    beneficiary_id = Column(
        BigInteger,
        ForeignKey("beneficiaries.id", ondelete="CASCADE"),
        nullable=False
    )

    shop_id = Column(
        BigInteger,
        ForeignKey("shops.id", ondelete="RESTRICT"),
        nullable=False
    )
    items = relationship(
    "DeliveryItem",
    back_populates="delivery_order",
    cascade="all, delete-orphan"
)

    tracking = relationship(
        "DeliveryTracking",
        back_populates="delivery_order",
        cascade="all, delete-orphan"
    )

    delivery_address = Column(Text, nullable=False)
    delivery_district = Column(String(100), nullable=True)
    preferred_slot = Column(String(100), nullable=True)

    status = Column(String(30), nullable=False, default="PENDING")

    total_amount = Column(Numeric(10, 2), default=0)
    delivery_fee = Column(Numeric(10, 2), default=0)

    priority_flag = Column(Boolean, default=False)
    delivery_agent_id = Column(BigInteger, nullable=True)

    face_verified = Column(Boolean, default=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    accepted_at = Column(DateTime(timezone=True), nullable=True)
    prepared_at = Column(DateTime(timezone=True), nullable=True)
    dispatched_at = Column(DateTime(timezone=True), nullable=True)
    delivered_at = Column(DateTime(timezone=True), nullable=True)
    cancelled_at = Column(DateTime(timezone=True), nullable=True)


class DeliveryItem(Base):
    __tablename__ = "delivery_items"

    id = Column(BigInteger, primary_key=True, index=True)

    delivery_order_id = Column(
        BigInteger,
        ForeignKey("delivery_orders.id", ondelete="CASCADE"),
        nullable=False
    )
    delivery_order = relationship(
    "DeliveryOrder",
    back_populates="items"
)

    product_code = Column(String(50), nullable=False)
    quantity_kg = Column(Numeric(10, 2), nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())


class DeliveryTracking(Base):
    __tablename__ = "delivery_tracking"

    id = Column(BigInteger, primary_key=True, index=True)

    delivery_order_id = Column(
        BigInteger,
        ForeignKey("delivery_orders.id", ondelete="CASCADE"),
        nullable=False
    )
    delivery_order = relationship(
    "DeliveryOrder",
    back_populates="tracking"
)

    status = Column(String(30), nullable=False)

    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)

    notes = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())