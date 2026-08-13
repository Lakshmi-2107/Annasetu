from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Dict, Any, Optional
import json, uuid
from datetime import datetime

from app.database import get_db
from app.models import User, Dealer, Shop, Token, Beneficiary, Product, Inventory, Transaction
from app.schemas import VerifyTokenRequest, UpdateTokenStatusRequest, IssueRationRequest, StockUpdate
from app.ai_agents.fraud_agent import FraudDetectionAgent
from app.ai_agents.verification_agent import BeneficiaryVerificationAgent

router = APIRouter(prefix="/api/dealer", tags=["Dealer Operations Portal"])

@router.post("/verify-token")
def verify_qr_token(req: VerifyTokenRequest, db: Session = Depends(get_db)):
    # Search token by token_number or inside qr_code_str
    token = db.query(Token).filter(
        (Token.token_number == req.qr_or_token_code) | (Token.qr_code_str.like(f"%{req.qr_or_token_code}%"))
    ).first()

    if not token:
        # Check if qr_or_token_code is JSON QR string
        try:
            parsed = json.loads(req.qr_or_token_code)
            t_num = parsed.get("token_number")
            if t_num:
                token = db.query(Token).filter(Token.token_number == t_num).first()
        except Exception:
            pass

    if not token:
        raise HTTPException(status_code=404, detail="Invalid or Unrecognized QR Code / Token ID.")

    ben = db.query(Beneficiary).filter(Beneficiary.id == token.beneficiary_id).first()
    if not ben:
        raise HTTPException(status_code=404, detail="Associated Beneficiary not found.")

    # Execute Beneficiary Verification Agent
    verifier = BeneficiaryVerificationAgent()
    verif_res = verifier.verify_beneficiary_details(
        ration_card_number=ben.ration_card_number,
        aadhaar_last4=ben.aadhaar_last4,
        category=ben.category,
        family_members_count=ben.family_members_count
    )

    return {
        "valid": True,
        "token": {
            "id": token.id,
            "token_number": token.token_number,
            "slot_time": token.slot_time,
            "queue_position": token.queue_position,
            "status": token.status,
            "priority_flag": token.priority_flag
        },
        "beneficiary": {
            "id": ben.id,
            "ration_card_number": ben.ration_card_number,
            "head_of_family": ben.head_of_family,
            "category": ben.category,
            "family_members_count": ben.family_members_count,
            "address": ben.address
        },
        "entitlement": verif_res["calculated_monthly_entitlement"]
    }

@router.get("/queue/{dealer_id}")
def get_dealer_queue(dealer_id: int, db: Session = Depends(get_db)):
    dealer = db.query(Dealer).filter(
        (Dealer.id == dealer_id) | (Dealer.user_id == dealer_id)
    ).first()

    shop = None
    if dealer:
        shop = db.query(Shop).filter(Shop.dealer_id == dealer.id).first()

    if not shop:
        shop = db.query(Shop).filter(Shop.id == dealer_id).first()

    shop_id_to_query = shop.id if shop else dealer_id

    tokens = db.query(Token).filter(
    Token.shop_id == shop.id,
    Token.status.in_(["booked", "waiting", "called"])
).order_by(Token.created_at.asc()).all()

    queue_list = []
    for t in tokens:
        ben = db.query(Beneficiary).filter(Beneficiary.id == t.beneficiary_id).first()
        queue_list.append({
            "token_id": t.id,
            "token_number": t.token_number,
            "slot_time": t.slot_time,
            "status": t.status,
            "priority_flag": t.priority_flag,
            "beneficiary_name": ben.head_of_family if ben else "Registered Beneficiary",
            "ration_card": ben.ration_card_number if ben else "N/A",
            "category": ben.category if ben else "BPL"
        })

    return {
        "shop": {
            "id": shop.id if shop else 1,
            "fps_id": shop.fps_id if shop else "FPS-LICENSED",
            "shop_name": shop.shop_name if shop else "Fair Price Shop",
            "current_queue_count": len(queue_list)
        },
        "queue": queue_list
    }


@router.post("/update-token-status")
def update_token_status(req: UpdateTokenStatusRequest, db: Session = Depends(get_db)):
    tok = db.query(Token).filter(Token.id == req.token_id).first()
    if not tok:
        raise HTTPException(status_code=404, detail="Token not found")

    tok.status = req.new_status

    shop = db.query(Shop).filter(Shop.id == tok.shop_id).first()

    if shop:
        remaining_tokens = (
            db.query(Token)
            .filter(
                Token.shop_id == shop.id,
                Token.status.in_(["booked", "waiting", "called"])
            )
            .order_by(Token.created_at.asc())
            .all()
        )

        for idx, r_tok in enumerate(remaining_tokens, start=1):
            r_tok.queue_position = idx
            r_tok.estimated_wait_minutes = idx * int(shop.est_wait_per_person_mins)

        shop.current_queue_count = len(remaining_tokens)

    db.commit()

    return {
        "message": f"Token status updated to '{req.new_status}' and queue recalculated."
    }
@router.get("/search-beneficiary")
@router.get("/verify-beneficiary")
def search_beneficiary(query: str, db: Session = Depends(get_db)):
    clean_query = query.strip()
    if not clean_query:
        raise HTTPException(status_code=400, detail="Search query cannot be empty.")

    ben = db.query(Beneficiary).filter(
        (Beneficiary.ration_card_number.ilike(f"%{clean_query}%")) |
        (Beneficiary.head_of_family.ilike(f"%{clean_query}%")) |
        (Beneficiary.mobile_number.ilike(f"%{clean_query}%")) |
        (Beneficiary.aadhaar_last4.ilike(f"%{clean_query}%"))
    ).first()

    if not ben:
        from app.models import MasterBeneficiary
        m_ben = db.query(MasterBeneficiary).filter(
            (MasterBeneficiary.ration_card_number.ilike(f"%{clean_query}%")) |
            (MasterBeneficiary.head_of_family.ilike(f"%{clean_query}%")) |
            (MasterBeneficiary.mobile_number.ilike(f"%{clean_query}%")) |
            (MasterBeneficiary.aadhaar_last4.ilike(f"%{clean_query}%"))
        ).first()

        if m_ben:
            verifier = BeneficiaryVerificationAgent()
            verif = verifier.verify_beneficiary_details(
                ration_card_number=m_ben.ration_card_number,
                aadhaar_last4=m_ben.aadhaar_last4 or "4720",
                category=m_ben.category or "BPL",
                family_members_count=m_ben.family_members_count or 4
            )
            return {
                "id": m_ben.id,
                "ration_card_number": m_ben.ration_card_number,
                "head_of_family": m_ben.head_of_family,
                "category": m_ben.category,
                "family_members_count": m_ben.family_members_count,
                "address": m_ben.address,
                "aadhaar_last4": m_ben.aadhaar_last4,
                "entitlement": verif["calculated_monthly_entitlement"]
            }

    if not ben:
        raise HTTPException(
            status_code=404,
            detail=f"Beneficiary '{clean_query}' not found in database registry. Please verify card number or register beneficiary first."
        )

    verifier = BeneficiaryVerificationAgent()
    verif = verifier.verify_beneficiary_details(
        ration_card_number=ben.ration_card_number,
        aadhaar_last4=ben.aadhaar_last4 or "4720",
        category=ben.category or "BPL",
        family_members_count=ben.family_members_count or 4
    )

    return {
        "id": ben.id,
        "ration_card_number": ben.ration_card_number,
        "head_of_family": ben.head_of_family,
        "category": ben.category,
        "family_members_count": ben.family_members_count,
        "address": ben.address,
        "aadhaar_last4": ben.aadhaar_last4,
        "entitlement": verif["calculated_monthly_entitlement"]
    }

@router.post("/issue-ration")
def issue_ration(req: IssueRationRequest, db: Session = Depends(get_db)):

    ben = db.query(Beneficiary).filter(
        Beneficiary.id == req.beneficiary_id
    ).first()

    if not ben:
        raise HTTPException(
            status_code=404,
            detail="Beneficiary not found"
        )

    # ---------------------------------------------------------
    # GET THE BENEFICIARY'S ACTUAL ASSIGNED FPS
    # ---------------------------------------------------------
    actual_shop_id = ben.assigned_shop_id

    if not actual_shop_id:
        raise HTTPException(
            status_code=400,
            detail="Beneficiary does not have an assigned FPS."
        )

    shop = db.query(Shop).filter(
        Shop.id == actual_shop_id
    ).first()

    if not shop:
        raise HTTPException(
            status_code=404,
            detail="Assigned FPS shop not found."
        )

    # ---------------------------------------------------------
    # CHECK MONTHLY CLAIM
    # ---------------------------------------------------------
    first_day_month = datetime.utcnow().replace(
        day=1,
        hour=0,
        minute=0,
        second=0,
        microsecond=0
    )

    existing_tx = db.query(Transaction).filter(
        Transaction.beneficiary_id == req.beneficiary_id,
        Transaction.created_at >= first_day_month
    ).first()

    if existing_tx:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Quota Claim Blocked: Beneficiary "
                f"'{ben.head_of_family}' "
                f"(Card: {ben.ration_card_number}) "
                f"has already drawn their ration for this month "
                f"on {existing_tx.created_at.strftime('%Y-%m-%d')}."
            )
        )

    # ---------------------------------------------------------
    # AI FRAUD DETECTION
    # ---------------------------------------------------------
    fraud_agent = FraudDetectionAgent()

    total_qty = sum(
        float(qty or 0)
        for qty in req.items.values()
    )

    allowed_total = (
        35.0
        if ben.category == "AAY"
        else ben.family_members_count * 5.0
    )

    fraud_res = fraud_agent.analyze_transaction_risk(
        biometric_score=96.5 if req.biometric_verified else 62.0,
        previous_claim_days_ago=28,
        requested_qty_kg=total_qty,
        allowed_quota_kg=allowed_total
    )

    if fraud_res["recommended_action"] == "FREEZE_AND_AUDIT":
        raise HTTPException(
            status_code=400,
            detail=(
                f"Transaction Blocked by AI Fraud Agent: "
                f"{fraud_res['reasons'][0]}"
            )
        )

    # ---------------------------------------------------------
    # VALIDATE AND DEDUCT ACTUAL FPS INVENTORY
    # ---------------------------------------------------------
    inventory_updates = []

    for code, qty in req.items.items():

        qty = float(qty or 0)

        if qty <= 0:
            continue

        # Find product
        prod = db.query(Product).filter(
            Product.code == code
        ).first()

        if not prod:
            raise HTTPException(
                status_code=404,
                detail=f"Product '{code}' not found."
            )

        # IMPORTANT:
        # Use beneficiary's actual assigned FPS
        # NOT req.shop_id
        inv = db.query(Inventory).filter(
            Inventory.shop_id == actual_shop_id,
            Inventory.product_id == prod.id
        ).first()

        if not inv:
            raise HTTPException(
                status_code=404,
                detail=(
                    f"{prod.name} is not available in "
                    f"FPS {shop.fps_id} inventory."
                )
            )

        available = float(inv.stock_available or 0)

        # Prevent negative stock
        if available < qty:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Insufficient {prod.name} stock. "
                    f"Available: {available} {prod.unit}, "
                    f"Requested: {qty} {prod.unit}."
                )
            )

        # Deduct stock
        old_stock = available
        inv.stock_available = available - qty

        # Make sure allocated stock remains valid
        inv.stock_allocated = float(
            inv.stock_allocated or 0
        )

        inventory_updates.append({
            "product": prod.name,
            "product_code": prod.code,
            "old_stock": old_stock,
            "distributed": qty,
            "new_stock": inv.stock_available,
            "shop_id": actual_shop_id
        })

    # ---------------------------------------------------------
    # CREATE TRANSACTION
    # ---------------------------------------------------------
    tx_code = f"TXN-{uuid.uuid4().hex[:8].upper()}"

    tx = Transaction(
        transaction_code=tx_code,
        token_id=req.token_id,
        beneficiary_id=req.beneficiary_id,
        dealer_id=req.dealer_id,

        # IMPORTANT:
        # Store the actual FPS, not potentially incorrect
        # frontend shop_id.
        shop_id=actual_shop_id,

        items_json=json.dumps(req.items),
        total_amount=req.total_amount,
        payment_mode=req.payment_mode,
        biometric_verified=req.biometric_verified
    )

    db.add(tx)

    # ---------------------------------------------------------
    # UPDATE TOKEN
    # ---------------------------------------------------------
    if req.token_id:

        tok = db.query(Token).filter(
            Token.id == req.token_id
        ).first()

        if tok:

            tok.status = "collected"

            # Use the actual assigned shop
            shop = db.query(Shop).filter(
                Shop.id == actual_shop_id
            ).first()

            if shop:

                remaining = (
                    db.query(Token)
                    .filter(
                        Token.shop_id == shop.id,
                        Token.status.in_(
                            ["booked", "waiting", "called"]
                        )
                    )
                    .order_by(Token.created_at.asc())
                    .all()
                )

                for index, t in enumerate(
                    remaining,
                    start=1
                ):
                    t.queue_position = index
                    t.estimated_wait_minutes = (
                        index *
                        int(shop.est_wait_per_person_mins or 0)
                    )

                shop.current_queue_count = len(remaining)

    # ---------------------------------------------------------
    # AUDIT LOG
    # ---------------------------------------------------------
    from app.models import AuditLog

    audit = AuditLog(
        action="ISSUE_RATION",
        performed_by=f"Dealer-{req.dealer_id}",
        role="dealer",
        entity_type="transaction",
        entity_id=tx_code,
        details_json=json.dumps({
            "beneficiary_id": req.beneficiary_id,
            "shop_id": actual_shop_id,
            "amount": req.total_amount,
            "inventory_updates": inventory_updates
        })
    )

    db.add(audit)

    # ---------------------------------------------------------
    # COMMIT EVERYTHING
    # ---------------------------------------------------------
    db.commit()

    # Refresh transaction
    db.refresh(tx)

    # ---------------------------------------------------------
    # RETURN RESULT
    # ---------------------------------------------------------
    return {
        "message": "Ration distribution completed successfully!",
        "transaction_code": tx.transaction_code,
        "total_amount": tx.total_amount,
        "items": req.items,
        "biometric_verified": req.biometric_verified,
        "token_status": "collected",
        "fraud_risk_score": fraud_res["risk_score"],
        "shop_id": actual_shop_id,
        "fps_id": shop.fps_id,
        "inventory_updates": inventory_updates
    }
 
@router.get("/monthly-distribution-report/{shop_id}")
def get_monthly_distribution_report(
    shop_id: int,
    db: Session = Depends(get_db)
):
    first_day_month = datetime.utcnow().replace(
        day=1,
        hour=0,
        minute=0,
        second=0,
        microsecond=0
    )

    # Beneficiaries assigned to this shop
    assigned_bens = db.query(Beneficiary).filter(
        Beneficiary.assigned_shop_id == shop_id
    ).all()

    assigned_ben_ids = {b.id for b in assigned_bens}

    # ANY transaction this month for beneficiaries assigned
    # to this shop counts as monthly ration collected.
    collected_txs = db.query(Transaction).filter(
        Transaction.created_at >= first_day_month,
        Transaction.beneficiary_id.in_(assigned_ben_ids)
    ).order_by(
        Transaction.created_at.desc()
    ).all()

    collected_list = []
    collected_ben_ids = set()

    for tx in collected_txs:
        ben = db.query(Beneficiary).filter(
            Beneficiary.id == tx.beneficiary_id
        ).first()

        if not ben:
            continue

        # Prevent duplicate beneficiary entries
        if tx.beneficiary_id in collected_ben_ids:
            continue

        collected_ben_ids.add(tx.beneficiary_id)

        collected_list.append({
            "transaction_code": tx.transaction_code,
            "head_of_family": ben.head_of_family,
            "ration_card": ben.ration_card_number,
            "category": ben.category,
            "family_members_count": ben.family_members_count,
            "items_json": tx.items_json,
            "total_amount": float(tx.total_amount or 0),
            "payment_mode": tx.payment_mode or "FPS Shop",
            "collection_date": tx.created_at.strftime(
                "%Y-%m-%d %I:%M %p"
            ),
            "biometric_verified": tx.biometric_verified,
            "status": "COLLECTED"
        })

    # Everyone without a transaction this month is pending
    pending_list = []

    for b in assigned_bens:
        if b.id not in collected_ben_ids:
            pending_list.append({
                "beneficiary_id": b.id,
                "head_of_family": b.head_of_family,
                "ration_card": b.ration_card_number,
                "category": b.category,
                "family_members_count": b.family_members_count,
                "mobile_number": b.mobile_number,
                "status": "PENDING_COLLECTION"
            })

    return {
        "month_year": datetime.utcnow().strftime("%B %Y"),
        "total_assigned_beneficiaries": len(assigned_bens),
        "total_collected": len(collected_list),
        "total_pending": len(pending_list),
        "collected_beneficiaries": collected_list,
        "pending_beneficiaries": pending_list
    }

@router.get("/inventory/{shop_id}")
def get_shop_inventory(shop_id: int, db: Session = Depends(get_db)):
    inv_items = db.query(Inventory).filter(Inventory.shop_id == shop_id).all()
    res = []
    for item in inv_items:
        prod = db.query(Product).filter(Product.id == item.product_id).first()
        res.append({
            "inventory_id": item.id,
            "product_code": prod.code if prod else "N/A",
            "product_name": prod.name if prod else "N/A",
            "category": prod.category if prod else "N/A",
            "unit": prod.unit if prod else "kg",
            "subsidized_price": prod.subsidized_price if prod else 0.0,
            "stock_available": item.stock_available,
            "stock_allocated": item.stock_allocated,
            "reorder_threshold": item.reorder_threshold,
            "low_stock_warning": item.stock_available < item.reorder_threshold
        })
    return res

@router.post("/update-stock")
def update_shop_stock(req: StockUpdate, db: Session = Depends(get_db)):
    prod = db.query(Product).filter(
        Product.code == req.product_code
    ).first()

    if not prod:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    if req.add_quantity is None or float(req.add_quantity) <= 0:
        raise HTTPException(
            status_code=400,
            detail="Restock quantity must be greater than 0"
        )

    inv = db.query(Inventory).filter(
        Inventory.shop_id == req.shop_id,
        Inventory.product_id == prod.id
    ).first()

    if not inv:
        inv = Inventory(
            shop_id=req.shop_id,
            product_id=prod.id,
            stock_available=float(req.add_quantity)
        )
        db.add(inv)
    else:
        inv.stock_available = (
            float(inv.stock_available or 0)
            + float(req.add_quantity)
        )

    inv.last_restocked = datetime.utcnow()

    db.commit()
    db.refresh(inv)

    return {
        "message": f"Added {req.add_quantity} {prod.unit} of {prod.name} to shop stock.",
        "shop_id": req.shop_id,
        "product_id": prod.id,
        "product_code": prod.code,
        "product_name": prod.name,
        "added_quantity": float(req.add_quantity),
        "new_balance": float(inv.stock_available or 0),
        "stock_available": float(inv.stock_available or 0)
    }
@router.get("/announcements")
def list_dealer_announcements(db: Session = Depends(get_db)):
    from app.models import Announcement

    announcements = (
        db.query(Announcement)
        .order_by(Announcement.created_at.desc())
        .all()
    )

    return [
        {
            "id": announcement.id,
            "title": announcement.title,
            "content": announcement.content,
            "category": announcement.category,
            "publisher": announcement.publisher,
            "date": announcement.created_at.strftime("%Y-%m-%d %I:%M %p")
        }
        for announcement in announcements
    ]