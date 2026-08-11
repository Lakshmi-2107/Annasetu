from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
import json
import uuid

from app.database import get_db
from app.models import (
    DeliveryOrder,
    DeliveryItem,
    DeliveryTracking,
    Beneficiary,
    Shop,
    Transaction
)
from app.schemas import (
    DeliveryCreate,
    DeliveryOut,
    DeliveryStatusUpdate,
    DeliveryTrackingCreate
)

router = APIRouter(
    prefix="/api/delivery",
    tags=["Home Delivery"]
)


ALLOWED_STATUSES = {
    "PENDING",
    "ACCEPTED",
    "PREPARING",
    "READY",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "CANCELLED"
}


def generate_order_code():
    return f"RD-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"


@router.post("/create", response_model=DeliveryOut)
def create_delivery(
    req: DeliveryCreate,
    db: Session = Depends(get_db)
):
    beneficiary = db.query(Beneficiary).filter(
        Beneficiary.id == req.beneficiary_id
    ).first()

    if not beneficiary:
        raise HTTPException(
            status_code=404,
            detail="Beneficiary not found."
        )
    first_day_month = datetime.utcnow().replace(
    day=1,
    hour=0,
    minute=0,
    second=0,
    microsecond=0
)

# Check normal FPS collection
    existing_transaction = db.query(Transaction).filter(
        Transaction.beneficiary_id == beneficiary.id,
        Transaction.created_at >= first_day_month
    ).first()

    if existing_transaction:
        raise HTTPException(
            status_code=400,
            detail=(
                "Ration already collected for this month. "
                "The beneficiary has already received their monthly ration."
            )
        )

    # Check existing active delivery
    existing_delivery = db.query(DeliveryOrder).filter(
        DeliveryOrder.beneficiary_id == beneficiary.id,
        DeliveryOrder.created_at >= first_day_month,
        DeliveryOrder.status.notin_(["CANCELLED"])
    ).first()

    if existing_delivery:
        raise HTTPException(
            status_code=400,
            detail=(
                f"You already have a home delivery order "
                f"({existing_delivery.order_code}) this month."
            )
        )


        shop = db.query(Shop).filter(
            Shop.id == req.shop_id
        ).first()

        if not shop:
            raise HTTPException(
                status_code=404,
                detail="FPS shop not found."
            )

        if not req.items:
            raise HTTPException(
                status_code=400,
                detail="At least one ration item is required."
            )
        first_day_month = datetime.utcnow().replace(
        day=1,
        hour=0,
        minute=0,
        second=0,
        microsecond=0
    )

# 1. Check normal FPS collection
    existing_transaction = db.query(Transaction).filter(
        Transaction.beneficiary_id == beneficiary.id,
        Transaction.created_at >= first_day_month
    ).first()

    if existing_transaction:
        raise HTTPException(
            status_code=400,
            detail=(
                "Monthly ration already collected. "
                f"Transaction {existing_transaction.transaction_code} "
                "was already recorded this month."
            )
        )

    # 2. Check existing home-delivery order
    existing_delivery = db.query(DeliveryOrder).filter(
        DeliveryOrder.beneficiary_id == beneficiary.id,
        DeliveryOrder.created_at >= first_day_month,
        DeliveryOrder.status != "CANCELLED"
    ).first()

    if existing_delivery:
        raise HTTPException(
            status_code=400,
            detail=(
                f"You already have a home delivery order "
                f"({existing_delivery.order_code}) for this month."
            )
        )
    order = DeliveryOrder(
    order_code=generate_order_code(),
    beneficiary_id=beneficiary.id,
    shop_id=req.shop_id,
    delivery_address=req.delivery_address.strip(),
    delivery_district=req.delivery_district,
    preferred_slot=req.preferred_slot,
    status="PENDING",
    total_amount=0,
    delivery_fee=0,
    priority_flag=req.priority_flag,
    face_verified=False
)

    db.add(order)
    db.flush()

    for item in req.items:
        delivery_item = DeliveryItem(
            delivery_order_id=order.id,
            product_code=item.product_code,
            quantity_kg=item.quantity_kg
        )

        db.add(delivery_item)

    tracking = DeliveryTracking(
        delivery_order_id=order.id,
        status="PENDING",
        notes="Home delivery order created."
    )

    db.add(tracking)

    db.commit()
    db.refresh(order)

    return order

@router.get("/my-orders/{beneficiary_id}", response_model=list[DeliveryOut])
def get_my_delivery_orders(
    beneficiary_id: int,
    db: Session = Depends(get_db)
):
    beneficiary = db.query(Beneficiary).filter(
        Beneficiary.id == beneficiary_id
    ).first()

    if not beneficiary:
        raise HTTPException(
            status_code=404,
            detail="Beneficiary not found."
        )

    orders = db.query(DeliveryOrder).filter(
        DeliveryOrder.beneficiary_id == beneficiary_id
    ).order_by(
        DeliveryOrder.created_at.desc()
    ).all()

    return orders
@router.get("/dealer/{shop_id}", response_model=list[DeliveryOut])
def get_dealer_delivery_orders(
    shop_id: int,
    db: Session = Depends(get_db)
):
    shop = db.query(Shop).filter(
        Shop.id == shop_id
    ).first()

    if not shop:
        raise HTTPException(
            status_code=404,
            detail="FPS shop not found."
        )

    orders = db.query(DeliveryOrder).filter(
        DeliveryOrder.shop_id == shop_id
    ).order_by(
        DeliveryOrder.created_at.desc()
    ).all()

    return orders


@router.get("/{order_id}", response_model=DeliveryOut)
def get_delivery(
    order_id: int,
    db: Session = Depends(get_db)
):
    order = db.query(DeliveryOrder).filter(
        DeliveryOrder.id == order_id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Delivery order not found."
        )

    return order


@router.put("/{order_id}/status", response_model=DeliveryOut)
def update_delivery_status(
    order_id: int,
    req: DeliveryStatusUpdate,
    db: Session = Depends(get_db)
):
    new_status = req.status.upper().strip()

    if new_status not in ALLOWED_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid delivery status: {new_status}"
        )

    order = db.query(DeliveryOrder).filter(
        DeliveryOrder.id == order_id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Delivery order not found."
        )

    order.status = new_status

    now = datetime.utcnow()

    if new_status == "ACCEPTED":
        order.accepted_at = now

    elif new_status == "PREPARING":
        order.prepared_at = now

    elif new_status == "OUT_FOR_DELIVERY":
        order.dispatched_at = now

    elif new_status == "DELIVERED":
        order.delivered_at = now

        # Check whether this beneficiary already received
        # the monthly ration through another method.
        first_day_month = datetime.utcnow().replace(
            day=1,
            hour=0,
            minute=0,
            second=0,
            microsecond=0
        )

        existing_transaction = db.query(Transaction).filter(
            Transaction.beneficiary_id == order.beneficiary_id,
            Transaction.created_at >= first_day_month
        ).first()

        if existing_transaction:
            raise HTTPException(
                status_code=400,
                detail="This beneficiary has already received ration this month."
            )

        shop = db.query(Shop).filter(
            Shop.id == order.shop_id
        ).first()

        if not shop:
            raise HTTPException(
                status_code=404,
                detail="FPS shop associated with this delivery was not found."
            )

        delivery_items = db.query(DeliveryItem).filter(
            DeliveryItem.delivery_order_id == order.id
        ).all()

        items_dict = {
        item.product_code: float(item.quantity_kg)
        for item in delivery_items
    }

        transaction = Transaction(
            transaction_code=f"TXN-{uuid.uuid4().hex[:8].upper()}",
            token_id=None,
            beneficiary_id=order.beneficiary_id,
            dealer_id=shop.dealer_id,
            shop_id=order.shop_id,
            items_json=json.dumps(items_dict),
            total_amount=order.total_amount,
            payment_mode="Home Delivery",
            biometric_verified=order.face_verified
        )

        db.add(transaction)

    elif new_status == "CANCELLED":
        order.cancelled_at = now

    tracking = DeliveryTracking(
        delivery_order_id=order.id,
        status=new_status,
        notes=f"Delivery status changed to {new_status}."
    )

    db.add(tracking)
    db.commit()
    db.refresh(order)

    return order


@router.post("/{order_id}/tracking")
def add_delivery_tracking(
    order_id: int,
    req: DeliveryTrackingCreate,
    db: Session = Depends(get_db)
):
    order = db.query(DeliveryOrder).filter(
        DeliveryOrder.id == order_id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Delivery order not found."
        )

    tracking = DeliveryTracking(
        delivery_order_id=order_id,
        status=req.status.upper(),
        latitude=req.latitude,
        longitude=req.longitude,
        notes=req.notes
    )

    db.add(tracking)
    db.commit()
    db.refresh(tracking)

    return {
        "success": True,
        "message": "Delivery tracking updated.",
        "tracking_id": tracking.id
    }