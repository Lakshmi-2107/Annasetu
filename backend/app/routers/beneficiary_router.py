from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import uuid, json
from datetime import datetime

from app.database import get_db
from app.models import User, Beneficiary, Token, Shop, Transaction, Complaint, Notification, Product, Inventory,Dealer
from app.schemas import BookTokenRequest, ComplaintCreate
from app.auth import get_current_user, require_role
from app.ai_agents.queue_agent import QueueSchedulingAgent
from app.ai_agents.verification_agent import BeneficiaryVerificationAgent
from app.ai_agents.notification_agent import NotificationAgent

router = APIRouter(prefix="/api/beneficiary", tags=["Beneficiary Portal"])

@router.get("/entitlement/{beneficiary_id}")
def get_entitlement(
    beneficiary_id: int,
    db: Session = Depends(get_db)
):
    ben = db.query(Beneficiary).filter(
        Beneficiary.id == beneficiary_id
    ).first()

    if not ben:
        raise HTTPException(
            status_code=404,
            detail="Beneficiary profile not found"
        )

    shop = None
    dealer = None

    if ben.assigned_shop_id:
        shop = db.query(Shop).filter(
            Shop.id == ben.assigned_shop_id
        ).first()

        if shop and shop.dealer_id:
            dealer = db.query(Dealer).filter(
                Dealer.id == shop.dealer_id
            ).first()

    verifier = BeneficiaryVerificationAgent()

    verification = verifier.verify_beneficiary_details(
        ration_card_number=ben.ration_card_number,
        aadhaar_last4=ben.aadhaar_last4,
        category=ben.category,
        family_members_count=ben.family_members_count
    )

    first_day_month = datetime.utcnow().replace(
        day=1,
        hour=0,
        minute=0,
        second=0,
        microsecond=0
    )

    # ---------------------------------------------------------
    # MONTHLY TRANSACTIONS
    # Includes:
    # 1. Normal FPS ration collection
    # 2. Completed home delivery
    # ---------------------------------------------------------

    monthly_txs = db.query(Transaction).filter(
        Transaction.beneficiary_id == beneficiary_id,
        Transaction.created_at >= first_day_month
    ).order_by(
        Transaction.created_at.desc()
    ).all()

    rice_drawn = 0.0
    wheat_drawn = 0.0
    sugar_drawn = 0.0

    total_ration_drawn = 0.0

    last_collection_date = None
    last_collection_method = None

    for tx in monthly_txs:
        try:
            items = json.loads(tx.items_json)

            rice = float(
                items.get("RICE", 0.0)
            )

            wheat = float(
                items.get("WHEAT", 0.0)
            )

            sugar = float(
                items.get("SUGAR", 0.0)
            )

            rice_drawn += rice
            wheat_drawn += wheat
            sugar_drawn += sugar

            total_ration_drawn += (
                rice +
                wheat +
                sugar
            )

            if (
                last_collection_date is None
                or (
                    tx.created_at
                    and tx.created_at > last_collection_date
                )
            ):
                last_collection_date = tx.created_at

                last_collection_method = (
                    tx.payment_mode
                    if tx.payment_mode
                    else "FPS Collection"
                )

        except Exception:
            pass

    # ---------------------------------------------------------
    # MONTHLY QUOTA
    # ---------------------------------------------------------

    quota = verification[
        "calculated_monthly_entitlement"
    ]

    # ---------------------------------------------------------
    # LIVE QUEUE
    # ---------------------------------------------------------

    active_queue_count = (
        db.query(Token)
        .filter(
            Token.shop_id == shop.id,
            Token.status.in_(
                ["booked", "waiting", "called"]
            )
        )
        .count()
        if shop
        else 0
    )

    estimated_wait = (
        active_queue_count * 5
        if active_queue_count > 0
        else 0
    )

    # ---------------------------------------------------------
    # REMAINING QUOTA
    # ---------------------------------------------------------

    remaining_rice = max(
        0.0,
        quota["rice_kg"] - rice_drawn
    )

    remaining_wheat = max(
        0.0,
        quota["wheat_kg"] - wheat_drawn
    )

    remaining_sugar = max(
        0.0,
        quota["sugar_kg"] - sugar_drawn
    )

    # ---------------------------------------------------------
    # COLLECTION STATUS
    # ---------------------------------------------------------

    ration_collected = total_ration_drawn > 0

    # ---------------------------------------------------------
    # RESPONSE
    # ---------------------------------------------------------

    return {
        "beneficiary_id": ben.id,
        "head_of_family": ben.head_of_family,
        "ration_card_number": ben.ration_card_number,
        "category": ben.category,
        "family_members_count": ben.family_members_count,

        "assigned_shop_id": ben.assigned_shop_id,

        "assigned_shop": {
            "id": shop.id,
            "fps_id": shop.fps_id,
            "shop_name": shop.shop_name,
            "district": shop.district,
            "pincode": shop.pincode,
            "state": shop.state,
            "address": shop.address,

            "current_queue_count": active_queue_count,
            "est_wait_per_person_mins": estimated_wait,

            "dealer_name": (
                dealer.name
                if dealer
                else None
            )
        } if shop else None,

        # -----------------------------------------------------
        # MONTHLY QUOTA
        # -----------------------------------------------------

        "monthly_quota": quota,

        # -----------------------------------------------------
        # RATION DRAWN THIS MONTH
        # -----------------------------------------------------

        "quota_drawn_this_month": {
            "rice_kg": round(
                rice_drawn,
                2
            ),
            "wheat_kg": round(
                wheat_drawn,
                2
            ),
            "sugar_kg": round(
                sugar_drawn,
                2
            )
        },

        # -----------------------------------------------------
        # TOTAL COLLECTION SUMMARY
        # Works for FPS + HOME DELIVERY
        # -----------------------------------------------------

        "collection_summary": {
            "collected": ration_collected,

            "total_collected_kg": round(
                total_ration_drawn,
                2
            ),

            "last_collection_date": (
                last_collection_date.isoformat()
                if last_collection_date
                else None
            ),

            "last_collection_method": (
                last_collection_method
                if last_collection_method
                else None
            )
        },

        # -----------------------------------------------------
        # REMAINING QUOTA
        # -----------------------------------------------------

        "quota_remaining": {
            "rice_kg": round(
                remaining_rice,
                2
            ),
            "wheat_kg": round(
                remaining_wheat,
                2
            ),
            "sugar_kg": round(
                remaining_sugar,
                2
            )
        },

        "verification_status": (
            verification[
                "verification_status"
            ]
        )
    }
@router.post("/book-token")
def book_digital_token(req: BookTokenRequest, db: Session = Depends(get_db)):
    ben = db.query(Beneficiary).filter(
        (Beneficiary.id == req.beneficiary_id) | (Beneficiary.user_id == req.beneficiary_id)
    ).first()

    if not ben:
        user = db.query(User).filter(User.id == req.beneficiary_id).first()
        if user:
            ben = db.query(Beneficiary).filter(Beneficiary.user_id == user.id).first()

    if not ben:
        raise HTTPException(
            status_code=404,
            detail="Beneficiary profile not found in database. Please register or complete your profile first."
        )

    shop = db.query(Shop).filter(
    Shop.id == req.shop_id
).first()

    if not shop:
        raise HTTPException(
            status_code=404,
            detail="Selected FPS shop was not found. Please select a valid FPS."
        )
    # Ensure inventory exists for this shop
    inv_items = db.query(Inventory).filter(Inventory.shop_id == shop.id).all()
    if not inv_items:
        p_rice = db.query(Product).filter(Product.code == "RICE").first()
        if not p_rice:
            p_rice = Product(code="RICE", name="Subsidized Rice", category="Foodgrain", unit="kg", subsidized_price=3.0)
            db.add(p_rice)
            db.commit()
        db.add(Inventory(shop_id=shop.id, product_id=p_rice.id, stock_available=1000.0))
        db.commit()
        inv_items = db.query(Inventory).filter(Inventory.shop_id == shop.id).all()

    # Check if beneficiary has ALREADY collected ration in the current month
    first_day_month = datetime.utcnow().replace(day=1, hour=0, minute=0, second=0)
    existing_tx = db.query(Transaction).filter(
        Transaction.beneficiary_id == ben.id,
        Transaction.created_at >= first_day_month
    ).first()

    if existing_tx:
        raise HTTPException(
            status_code=400,
            detail=f"Quota Already Drawn: Beneficiary '{ben.head_of_family}' (Card: {ben.ration_card_number}) has already collected their ration for this month on {existing_tx.created_at.strftime('%Y-%m-%d %I:%M %p')} (Transaction: {existing_tx.transaction_code}). Multiple quota claims in a single month are strictly prohibited under NFSA norms."
        )

    # Prevent duplicate active token
    active_token = db.query(Token).filter(
        Token.beneficiary_id == ben.id,
        Token.status.in_(["booked", "waiting", "called"])
    ).first()

    if active_token:
        return {
            "message": "Existing active token already found.",
            "token": {
                "id": active_token.id,
                "token_number": active_token.token_number,
                "slot_time": active_token.slot_time,
                "qr_code_str": active_token.qr_code_str,
                "queue_position": active_token.queue_position,
                "estimated_wait_minutes": active_token.estimated_wait_minutes,
                "status": active_token.status
            }
        }

    # Execute AI Queue Agent
    queue_agent = QueueSchedulingAgent()

    active_tokens = db.query(Token).filter(
        Token.shop_id == shop.id,
        Token.status.in_(["booked", "waiting", "called"])
        ).order_by(Token.created_at.asc()).all()

    queue_position = len(active_tokens) + 1

    slot_info = queue_agent.compute_optimal_slot(
        current_queue_length=len(active_tokens),
        est_mins_per_person=5,
        is_priority=req.is_priority
    )

    slot_info["queue_position"] = queue_position
    slot_info["estimated_wait_minutes"] = max(
    0,
    (queue_position - 1) * 5
)

    # Generate unique Token Number & QR string
    token_code = f"AST-{uuid.uuid4().hex[:8].upper()}"
    qr_payload = json.dumps({
        "token_number": token_code,
        "beneficiary_card": ben.ration_card_number,
        "head_name": ben.head_of_family,
        "shop_fps_id": shop.fps_id,
        "issued_at": datetime.utcnow().isoformat()
    })

    new_token = Token(
        token_number=token_code,
        beneficiary_id=ben.id,
        shop_id=shop.id,
        slot_time=slot_info["assigned_slot"],
        qr_code_str=qr_payload,
        queue_position=slot_info["queue_position"],
        estimated_wait_minutes=slot_info["estimated_wait_minutes"],
        status="booked",
        priority_flag=req.is_priority,
        grace_period_minutes=30
    )
    db.add(new_token)
    db.commit()
    db.refresh(new_token)

    active_tokens = (
        db.query(Token)
        .filter(
            Token.shop_id == shop.id,
            Token.status.in_(["booked", "waiting", "called"])
        )
        .order_by(Token.created_at.asc())
        .all()
    )

    for index, token in enumerate(active_tokens, start=1):
        token.queue_position = index
        token.estimated_wait_minutes = max(
    0,
    (index - 1) * 5
)

    shop.current_queue_count = len(active_tokens)

    db.commit()

    # Send Notification via AI Notification Agent & Real SMS
    # Send Notification via AI Notification Agent & Real SMS
    notif_agent = NotificationAgent()
    notif_payload = notif_agent.generate_token_booked_notification(
        beneficiary_name=ben.head_of_family,
        token_number=token_code,
        slot_time=slot_info["assigned_slot"],
        shop_name=shop.shop_name
    )

    user = db.query(User).filter(User.id == ben.user_id).first()
    if user:
        db_notif = Notification(
            user_id=user.id,
            title=notif_payload["title"],
            message=notif_payload["message"],
            channel="SMS"
        )
        db.add(db_notif)
        db.commit()

    return {
        "message": "Digital QR Token successfully booked!",
        "token": {
            "id": new_token.id,
            "token_number": new_token.token_number,
            "slot_time": new_token.slot_time,
            "qr_code_str": new_token.qr_code_str,
            "queue_position": new_token.queue_position,
            "estimated_wait_minutes": new_token.estimated_wait_minutes,
            "status": new_token.status,
            "priority_flag": new_token.priority_flag,
            "grace_period_minutes": new_token.grace_period_minutes
        },
        "ai_recommendation": slot_info["traffic_status"]
    }

@router.get("/active-token/{beneficiary_id}")
def get_active_token(beneficiary_id: int, db: Session = Depends(get_db)):
    ben = db.query(Beneficiary).filter(
        (Beneficiary.id == beneficiary_id) | (Beneficiary.user_id == beneficiary_id)
    ).first()

    if not ben:
        return {"has_token": False, "token": None}

    tok = db.query(Token).filter(
        Token.beneficiary_id == ben.id,
        Token.status.in_(["booked", "waiting", "called"])
    ).first()

    if not tok:
        return {"has_token": False, "token": None}

    # Recalculate live queue position based on waiting tokens created before this
    ahead_count = db.query(Token).filter(
        Token.shop_id == tok.shop_id,
        Token.status.in_(["booked", "waiting", "called"]),
        Token.id < tok.id
    ).count()

    tok.queue_position = ahead_count + 1
    tok.estimated_wait_minutes = ahead_count * 5
    db.commit()

    return {
        "has_token": True,
        "token": {
            "id": tok.id,
            "token_number": tok.token_number,
            "slot_time": tok.slot_time,
            "qr_code_str": tok.qr_code_str,
            "queue_position": tok.queue_position,
            "estimated_wait_minutes": tok.estimated_wait_minutes,
            "status": tok.status,
            "priority_flag": tok.priority_flag
        }
    }

@router.post("/cancel-token/{token_id}")
def cancel_token(token_id: int, db: Session = Depends(get_db)):
    tok = db.query(Token).filter(Token.id == token_id).first()
    if not tok:
        raise HTTPException(status_code=404, detail="Token not found")
    
    if tok.status in ["fulfilled", "collected"]:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete or cancel a token that has already been collected and used for ration distribution."
        )

    shop = db.query(Shop).filter(Shop.id == tok.shop_id).first()

    # Record Audit Log for compliance
    from app.models import AuditLog
    audit = AuditLog(
        action="CANCEL_DELETE_TOKEN",
        performed_by=f"Beneficiary-{tok.beneficiary_id}",
        role="beneficiary",
        entity_type="token",
        entity_id=str(tok.id),
        details_json=json.dumps({"token_number": tok.token_number, "status_before": tok.status})
    )
    db.add(audit)

    # Permanently delete uncollected token from tokens table
    db.delete(tok)
    db.flush()

    if shop:
        shop.current_queue_count = (
            db.query(Token)
            .filter(
                Token.shop_id == shop.id,
                Token.status.in_(["booked", "waiting", "called"])
            )
            .count()
        )

    db.commit()
    return {"message": "Uncollected token permanently removed from tokens table, active queue, and dashboards."}

@router.get("/transactions/{beneficiary_id}")
def get_transaction_history(beneficiary_id: int, db: Session = Depends(get_db)):
    txs = db.query(Transaction).filter(Transaction.beneficiary_id == beneficiary_id).order_by(Transaction.created_at.desc()).all()
    res = []
    for t in txs:
        res.append({
            "id": t.id,
            "transaction_code": t.transaction_code,
            "items_json": t.items_json,
            "total_amount": t.total_amount,
            "payment_mode": t.payment_mode,
            "biometric_verified": t.biometric_verified,
            "date": t.created_at.strftime("%Y-%m-%d %I:%M %p")
        })
    return res

@router.post("/grievance")
def file_grievance(req: ComplaintCreate, db: Session = Depends(get_db)):
    from app.ai_agents.grievance_agent import GrievanceResolutionAgent
    agent = GrievanceResolutionAgent()
    analysis = agent.process_complaint(req.title, req.description)

    complaint_code = f"CMP-{uuid.uuid4().hex[:6].upper()}"

    complaint = Complaint(
        complaint_code=complaint_code,
        beneficiary_id=req.beneficiary_id,
        dealer_id=req.dealer_id,
        shop_id=req.shop_id,
        title=req.title,
        category=analysis["category"],
        description=req.description,
        priority=analysis["priority"],
        status="submitted",
        resolution_notes=analysis["suggested_resolution"]
    )
    db.add(complaint)
    db.commit()
    db.refresh(complaint)

    return {
        "message": "Grievance successfully submitted and analyzed by AI Grievance Agent.",
        "complaint_code": complaint.complaint_code,
        "priority": complaint.priority,
        "category": complaint.category,
        "ai_resolution_notes": analysis["suggested_resolution"]
    }

@router.get("/grievances/{beneficiary_id}")
def list_grievances(beneficiary_id: int, db: Session = Depends(get_db)):
    c_list = db.query(Complaint).filter(Complaint.beneficiary_id == beneficiary_id).order_by(Complaint.created_at.desc()).all()
    res = []
    for c in c_list:
        res.append({
            "id": c.id,
            "complaint_code": c.complaint_code,
            "title": c.title,
            "category": c.category,
            "description": c.description,
            "priority": c.priority,
            "status": c.status,
            "resolution_notes": c.resolution_notes,
            "date": c.created_at.strftime("%Y-%m-%d %I:%M %p")
        })
    return res

@router.get("/announcements")
def list_announcements(db: Session = Depends(get_db)):
    from app.models import Announcement

    anns = (
        db.query(Announcement)
        .order_by(Announcement.created_at.desc())
        .all()
    )

    res = []

    for a in anns:
        res.append({
            "id": a.id,
            "title": a.title,
            "content": a.content,
            "category": a.category,
            "publisher": a.publisher,
            "date": a.created_at.strftime("%Y-%m-%d %I:%M %p")
        })

    return res