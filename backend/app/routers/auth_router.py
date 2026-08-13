from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional
from pydantic import BaseModel
import random, os, json, urllib.request, urllib.parse, math, secrets
from dotenv import load_dotenv
load_dotenv()
from app.database import get_db
from app.models import User, Beneficiary, Dealer, Officer, Shop,Token
from app.schemas import (
    BeneficiaryRegister, BeneficiaryLogin,
    DealerRegister, DealerLogin,
    AdminRegister, AdminLogin, TokenResponse, FaceVerifyRequest, FaceResetPasswordRequest
)
from app.auth import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

import os
import json
import random
import base64
import urllib.request
import urllib.parse
import urllib.error
from datetime import datetime, timedelta
from typing import Optional

from fastapi import HTTPException, Depends
from pydantic import BaseModel


# Face Lock recovery
face_reset_store: dict = {}
FACE_MATCH_THRESHOLD = 0.50


def validate_face_descriptor(descriptor):
    if not isinstance(descriptor, list) or len(descriptor) != 128:
        raise HTTPException(
            status_code=400,
            detail="Invalid face descriptor. Please capture your face again."
        )

    try:
        values = [float(value) for value in descriptor]
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=400,
            detail="Invalid face descriptor. Please capture your face again."
        )

    if not all(math.isfinite(value) for value in values):
        raise HTTPException(
            status_code=400,
            detail="Invalid face descriptor. Please capture your face again."
        )

    return values


def face_distance(first, second):
    if len(first) != len(second):
        return float("inf")
    return math.sqrt(sum((a - b) ** 2 for a, b in zip(first, second)))


def verify_beneficiary_face(db: Session, ration_card_number: str, descriptor: list):
    clean_card = ration_card_number.strip()
    if not clean_card:
        raise HTTPException(
            status_code=400,
            detail="Please enter your ration card number."
        )

    ben = db.query(Beneficiary).filter(
        Beneficiary.ration_card_number == clean_card
    ).first()

    if not ben:
        raise HTTPException(
            status_code=404,
            detail="No beneficiary account was found for this ration card number."
        )

    if not ben.face_descriptor:
        raise HTTPException(
            status_code=400,
            detail="Face Lock is not enrolled for this beneficiary. Please register/enroll Face Lock first."
        )

    try:
        stored_descriptor = json.loads(ben.face_descriptor)
    except (TypeError, ValueError, json.JSONDecodeError):
        raise HTTPException(
            status_code=500,
            detail="The stored Face Lock credential is invalid. Please contact support."
        )

    stored_descriptor = validate_face_descriptor(stored_descriptor)
    live_descriptor = validate_face_descriptor(descriptor)
    distance = face_distance(stored_descriptor, live_descriptor)

    if distance > FACE_MATCH_THRESHOLD:
        raise HTTPException(
            status_code=401,
            detail="Face Lock verification failed. The captured face does not match the enrolled beneficiary."
        )

    return ben, distance


@router.post("/face/verify")

def verify_face_lock(req: FaceVerifyRequest, db: Session = Depends(get_db)):
   
    ben, distance = verify_beneficiary_face(
        db,
        req.ration_card_number,
        req.face_descriptor
    )

    user = db.query(User).filter(User.id == ben.user_id).first()
    if not user:
        raise HTTPException(
            status_code=404,
            detail="Associated beneficiary user account was not found."
        )

    reset_token = secrets.token_urlsafe(32)
    face_reset_store[reset_token] = {
        "user_id": user.id,
        "beneficiary_id": ben.id,
        "expires_at": datetime.utcnow() + timedelta(minutes=5)
    }

    return {
        "verified": True,
        "reset_token": reset_token,
        "match_distance": round(distance, 4),
        "message": "Face Lock verified successfully. You can now create a new password."
    }


@router.post("/face/reset-password")

def reset_password_with_face(
    req: FaceResetPasswordRequest,
    db: Session = Depends(get_db)
):
    if len(req.new_password) < 6:
        raise HTTPException(
            status_code=400,
            detail="New password must contain at least 6 characters."
        )

    challenge = face_reset_store.get(req.reset_token)
    print("RESET TOKEN RECEIVED:", req.reset_token)
    print("CHALLENGE:", challenge)

    if not challenge:
        raise HTTPException(
            status_code=400,
            detail="Face recovery session is invalid or has expired. Please verify your face again."
        )
    print("NOW:", datetime.utcnow())
    print("EXPIRES:", challenge["expires_at"])
    if datetime.utcnow() > challenge["expires_at"]:
        face_reset_store.pop(req.reset_token, None)
        raise HTTPException(
            status_code=400,
            detail="Face recovery session has expired. Please verify your face again."
        )

    user = db.query(User).filter(User.id == challenge["user_id"]).first()
    if not user:
        face_reset_store.pop(req.reset_token, None)
        raise HTTPException(
            status_code=404,
            detail="User account was not found."
        )

    ben = db.query(Beneficiary).filter(
        Beneficiary.id == challenge["beneficiary_id"]
    ).first()
    if not ben:
        face_reset_store.pop(req.reset_token, None)
        raise HTTPException(
            status_code=404,
            detail="Beneficiary account was not found."
        )

    user.password_hash = hash_password(req.new_password)
    db.commit()
    face_reset_store.pop(req.reset_token, None)

    return {
        "success": True,
        "message": "Password reset successfully. You can now sign in with your new password."
    }

@router.post("/register/beneficiary", response_model=TokenResponse)
def register_beneficiary(req: BeneficiaryRegister, db: Session = Depends(get_db)):
    clean_ration = req.ration_card_number.strip()
    clean_mobile = req.mobile_number.strip()

    # Validate selected FPS
    if req.assigned_shop_id is None:
        raise HTTPException(
            status_code=400,
            detail="Please select an assigned FPS shop."
        )

    selected_shop = db.query(Shop).filter(
        Shop.id == req.assigned_shop_id
    ).first()

    if not selected_shop:
        raise HTTPException(
            status_code=404,
            detail="Selected FPS shop not found."
        )

    # Find existing beneficiary
    ben = db.query(Beneficiary).filter(
        (Beneficiary.ration_card_number == clean_ration) |
        (Beneficiary.mobile_number == clean_mobile)
    ).first()

    # Update existing beneficiary
    if ben:
        user = db.query(User).filter(
            User.id == ben.user_id
        ).first()

        if not user:
            user = User(
                mobile_number=clean_mobile,
                password_hash=hash_password(req.password),
                role="beneficiary"
            )
            db.add(user)
            db.commit()
            db.refresh(user)

            ben.user_id = user.id

        user.password_hash = hash_password(req.password)

        ben.head_of_family = req.head_of_family
        ben.father_name = req.father_name
        ben.mother_name = req.mother_name
        ben.ration_card_number = clean_ration
        ben.mobile_number = clean_mobile
        ben.category = req.category
        ben.family_members_count = req.family_members_count
        ben.aadhaar_last4 = req.aadhaar_last4
        ben.address = req.address
        ben.district = req.district

        # Save selected FPS
        ben.assigned_shop_id = selected_shop.id

        if req.face_descriptor is not None:
            ben.face_descriptor = json.dumps(
                validate_face_descriptor(req.face_descriptor)
            )

        db.commit()
        db.refresh(ben)

    # Create new beneficiary
    else:
        user = db.query(User).filter(
            User.mobile_number == clean_mobile
        ).first()

        if not user:
            user = User(
                mobile_number=clean_mobile,
                password_hash=hash_password(req.password),
                role="beneficiary"
            )
            db.add(user)
            db.commit()
            db.refresh(user)
        else:
            user.password_hash = hash_password(req.password)
            db.commit()

        ben = Beneficiary(
            user_id=user.id,
            ration_card_number=clean_ration,
            head_of_family=req.head_of_family,
            father_name=req.father_name,
            mother_name=req.mother_name,
            category=req.category,
            family_members_count=req.family_members_count,
            mobile_number=clean_mobile,
            aadhaar_last4=req.aadhaar_last4,
            address=req.address,
            district=req.district,

            # Save exact selected FPS
            assigned_shop_id=selected_shop.id,

            face_descriptor=(
                json.dumps(
                    validate_face_descriptor(req.face_descriptor)
                )
                if req.face_descriptor is not None
                else None
            )
        )

        db.add(ben)
        db.commit()
        db.refresh(ben)

    # Sync MasterBeneficiary
    from app.models import MasterBeneficiary

    master_ben = db.query(MasterBeneficiary).filter(
        (MasterBeneficiary.ration_card_number == clean_ration) |
        (MasterBeneficiary.mobile_number == clean_mobile)
    ).first()

    if not master_ben:
        master_ben = MasterBeneficiary(
            ration_card_number=clean_ration,
            head_of_family=ben.head_of_family,
            category=ben.category,
            family_members_count=ben.family_members_count,
            mobile_number=clean_mobile,
            aadhaar_last4=ben.aadhaar_last4,
            address=ben.address,
            district=ben.district,
            assigned_shop_id=selected_shop.id
        )

        db.add(master_ben)

    else:
        master_ben.head_of_family = ben.head_of_family
        master_ben.category = ben.category
        master_ben.family_members_count = ben.family_members_count
        master_ben.mobile_number = clean_mobile
        master_ben.ration_card_number = clean_ration
        master_ben.aadhaar_last4 = ben.aadhaar_last4
        master_ben.address = ben.address
        master_ben.district = ben.district
        master_ben.assigned_shop_id = selected_shop.id

    db.commit()

    # Fetch actual assigned FPS
    assigned_shop = db.query(Shop).filter(
        Shop.id == ben.assigned_shop_id
    ).first()

    if not assigned_shop:
        raise HTTPException(
            status_code=500,
            detail="Beneficiary was registered, but the assigned FPS could not be loaded."
        )

    # Calculate live queue and estimated wait for the assigned FPS
    active_queue_count = (
        db.query(Token)
        .filter(
            Token.shop_id == assigned_shop.id,
            Token.status.in_(["booked", "waiting", "called"])
        )
        .count()
    )

    wait_per_person = 5
    estimated_wait = active_queue_count * wait_per_person if active_queue_count > 0 else 0
    queue_count = active_queue_count

    # Log
    print(
        f"SUCCESS: Registered Beneficiary "
        f"'{ben.head_of_family}' "
        f"(Card: {ben.ration_card_number}) "
        f"with FPS: {assigned_shop.fps_id} - "
        f"{assigned_shop.shop_name} | "
        f"Queue: {queue_count} | "
        f"Estimated Wait: {estimated_wait} mins"
    )

    # Create access token
    access_token = create_access_token({
        "sub": user.id,
        "role": "beneficiary"
    })

    # Return complete beneficiary profile
    return TokenResponse(
        access_token=access_token,
        role="beneficiary",
        user_id=user.id,
        profile={
            "id": ben.id,
            "user_id": user.id,

            "ration_card_number": ben.ration_card_number,
            "head_of_family": ben.head_of_family,
            "father_name": ben.father_name,
            "mother_name": ben.mother_name,

            "category": ben.category,
            "family_members_count": ben.family_members_count,

            "mobile_number": ben.mobile_number,
            "aadhaar_last4": ben.aadhaar_last4,
            "address": ben.address,
            "district": ben.district,

            # Assigned FPS ID
            "assigned_shop_id": assigned_shop.id,

            # Complete assigned FPS details
            "assigned_shop": {
                "id": assigned_shop.id,
                "fps_id": assigned_shop.fps_id,
                "shop_name": assigned_shop.shop_name,
                "district": assigned_shop.district,
                "pincode": assigned_shop.pincode,
                "state": assigned_shop.state,
                "address": assigned_shop.address,
                "opening_time": assigned_shop.opening_time,
                "closing_time": assigned_shop.closing_time,

                # Queue information
                "current_queue_count": queue_count,
                "est_wait_per_person_mins": wait_per_person,
                "estimated_wait_minutes": round(estimated_wait)
            }
        }
    )

@router.post("/login/beneficiary", response_model=TokenResponse)
def login_beneficiary(req: BeneficiaryLogin, db: Session = Depends(get_db)):
    clean_card = req.ration_card_number.strip()
    ben = db.query(Beneficiary).filter(
        (Beneficiary.ration_card_number == clean_card) |
        (Beneficiary.mobile_number == clean_card)
    ).first()

    if not ben:
        raise HTTPException(
            status_code=404,
            detail=f"User Not Found: No account registered for '{clean_card}'. Please click 'Register new profile' tab to register your profile first."
        )

    user = db.query(User).filter(User.id == ben.user_id).first()
    if not user:
        raise HTTPException(
            status_code=404,
            detail=f"User Not Found: No user profile associated with card '{clean_card}'. Please register your account."
        )

    if not verify_password(req.password, user.password_hash):
        raise HTTPException(
            status_code=401,
            detail=f"Incorrect Password: The password entered for '{clean_card}' is wrong. Please try again or use 'Forgot Password? Use Face Lock'."
        )

    access_token = create_access_token({"sub": user.id, "role": "beneficiary"})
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

        active_queue_count = (
            db.query(Token)
            .filter(
                Token.shop_id == shop.id,
                Token.status.in_(["booked", "waiting", "called"])
            )
            .count()
        ) if shop else 0

        estimated_wait = active_queue_count * 5 if active_queue_count > 0 else 0

        return TokenResponse(
            access_token=access_token,
            role="beneficiary",
            user_id=user.id,
            profile={
        "id": ben.id,
        "ration_card_number": ben.ration_card_number,
        "head_of_family": ben.head_of_family,
        "father_name": ben.father_name,
        "mother_name": ben.mother_name,
        "category": ben.category,
        "family_members_count": ben.family_members_count,
        "mobile_number": ben.mobile_number,
        "aadhaar_last4": ben.aadhaar_last4,
        "address": ben.address,
        "district": ben.district,
        "pincode": ben.pincode,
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
            "dealer_name": dealer.name if dealer else None
        } if shop else None
    }
    )
@router.get("/shops")
def get_shops(
    state: str | None = None,
    district: str | None = None,
    pincode: str | None = None,
    fps_id: str | None = None,
    db: Session = Depends(get_db)
):
    query = db.query(Shop)

    if fps_id:
        query = query.filter(
            Shop.fps_id.ilike(fps_id.strip())
        )

    if state:
        query = query.filter(
            Shop.state.ilike(f"%{state}%")
        )

    if district:
        query = query.filter(
            Shop.district.ilike(f"%{district}%")
        )

    if pincode:
        query = query.filter(
            Shop.pincode == pincode
        )

    shops = query.all()

    results = []

    for shop in shops:
        inventory_items = (
            db.query(Inventory, Product)
            .join(
                Product,
                Inventory.product_id == Product.id
            )
            .filter(
                Inventory.shop_id == shop.id
            )
            .all()
        )

        stock = {
            "rice": 0,
            "wheat": 0,
            "sugar": 0,
            "oil": 0,
            "pulses": 0
        }

        for inventory, product in inventory_items:
            code = (product.code or "").upper()

            if code == "RICE":
                stock["rice"] = inventory.stock_available

            elif code == "WHEAT":
                stock["wheat"] = inventory.stock_available

            elif code == "SUGAR":
                stock["sugar"] = inventory.stock_available

            elif code == "OIL":
                stock["oil"] = inventory.stock_available

            elif code == "PULSES":
                stock["pulses"] = inventory.stock_available

        active_queue_count = (
            db.query(Token)
            .filter(
                Token.shop_id == shop.id,
                Token.status.in_(["booked", "waiting", "called"])
            )
            .count()
        )

        estimated_wait = active_queue_count * 5 if active_queue_count > 0 else 0

        results.append({
            "id": shop.id,
            "fps_id": shop.fps_id,
            "shop_name": shop.shop_name,

            "dealer_id": shop.dealer_id,

            "dealer_name": (
                shop.dealer.name
                if shop.dealer
                else "Dealer not assigned"
            ),

            "district": shop.district,
            "pincode": shop.pincode,
            "state": shop.state,
            "address": shop.address,

            "opening_time": shop.opening_time,
            "closing_time": shop.closing_time,
            "current_queue_count": active_queue_count,
            "est_wait_per_person_mins": estimated_wait,

            "stock": stock
        })

    return results

@router.get("/shops/options")
def get_shop_options(
    db: Session = Depends(get_db)
):
    shops = (
        db.query(Shop)
        .order_by(Shop.district, Shop.shop_name)
        .all()
    )

    return [
        {
            "id": shop.id,
            "fps_id": shop.fps_id,
            "shop_name": shop.shop_name,
            "district": shop.district,
            "state": shop.state,
        }
        for shop in shops
    ]
@router.post("/register/dealer", response_model=TokenResponse)
def register_dealer(req: DealerRegister, db: Session = Depends(get_db)):

    # 1. Verify that the FPS already exists
    shop = db.query(Shop).filter(
        Shop.fps_id == req.fps_id
    ).first()

    if not shop:
        raise HTTPException(
            status_code=404,
            detail=f"FPS '{req.fps_id}' does not exist. Please enter a valid registered FPS ID."
        )

    # 2. Check whether FPS is already assigned
    if shop.dealer_id is not None:
        raise HTTPException(
            status_code=409,
            detail="This FPS is already assigned to a dealer."
        )

    # 3. Check dealer code
    existing_dealer = db.query(Dealer).filter(
        Dealer.dealer_code == req.dealer_code
    ).first()

    if existing_dealer:
        raise HTTPException(
            status_code=409,
            detail="Dealer code already exists."
        )

    # 4. Create/reuse user account
    user = db.query(User).filter(
        User.mobile_number == req.contact_number
    ).first()

    if user:
        if user.role != "dealer":
            raise HTTPException(
                status_code=409,
                detail="This mobile number is already registered with another role."
            )

        user.password_hash = hash_password(req.password)

    else:
        user = User(
            mobile_number=req.contact_number,
            password_hash=hash_password(req.password),
            role="dealer"
        )

        db.add(user)
        db.flush()

    # 5. Create dealer
    dealer = Dealer(
        user_id=user.id,
        dealer_code=req.dealer_code,
        fps_id=shop.fps_id,
        name=req.name,
        shop_name=shop.shop_name,
        shop_address=shop.address or req.shop_address or "Address not available",
        district=shop.district,
        contact_number=req.contact_number
    )

    db.add(dealer)
    db.flush()

    # 6. Link existing FPS to dealer
    shop.dealer_id = dealer.id

    db.commit()
    db.refresh(dealer)

    # 7. Login token
    access_token = create_access_token({
        "sub": user.id,
        "role": "dealer"
    })

    return TokenResponse(
        access_token=access_token,
        role="dealer",
        user_id=user.id,
        profile={
            "id": dealer.id,
            "dealer_code": dealer.dealer_code,
            "fps_id": dealer.fps_id,
            "name": dealer.name,
            "shop_name": shop.shop_name,
            "district": shop.district,
            "shop_id": shop.id
        }
    )

@router.post("/login/dealer", response_model=TokenResponse)
def login_dealer(
    req: DealerLogin,
    db: Session = Depends(get_db)
):
    dealer = db.query(Dealer).filter(
        (Dealer.dealer_code == req.dealer_code_or_fps_id) |
        (Dealer.fps_id == req.dealer_code_or_fps_id) |
        (Dealer.contact_number == req.dealer_code_or_fps_id)
    ).first()

    if not dealer:
        raise HTTPException(
            status_code=404,
            detail=(
                f"User Not Found: No licensed FPS dealer account "
                f"registered for '{req.dealer_code_or_fps_id}'. "
                f"Please register your FPS account first."
            )
        )

    user = db.query(User).filter(
        User.id == dealer.user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User Not Found: Associated dealer user record is missing. Please register again."
        )

    if not verify_password(req.password, user.password_hash):
        raise HTTPException(
            status_code=401,
            detail=(
                f"Incorrect Password: The password entered for dealer "
                f"'{req.dealer_code_or_fps_id}' is wrong."
            )
        )

    # Find the actual Shop using the dealer's FPS ID
    shop = db.query(Shop).filter(
        Shop.fps_id == dealer.fps_id
    ).first()

    if not shop:
        raise HTTPException(
            status_code=404,
            detail=f"Registered FPS shop '{dealer.fps_id}' was not found."
        )

    access_token = create_access_token({
        "sub": user.id,
        "role": "dealer"
    })

    return TokenResponse(
        access_token=access_token,
        role="dealer",
        user_id=user.id,
        profile={
            "id": dealer.id,
            "dealer_code": dealer.dealer_code,
            "fps_id": dealer.fps_id,
            "name": dealer.name,
            "shop_name": dealer.shop_name,
            "district": dealer.district,
            "shop_id": shop.id
        }
    )
@router.post("/register/admin", response_model=TokenResponse)
def register_admin(req: AdminRegister, db: Session = Depends(get_db)):

    existing_officer = db.query(Officer).filter(
        (Officer.officer_code == req.officer_code) |
        (Officer.official_email == req.official_email)
    ).first()

    if existing_officer:
        raise HTTPException(
            status_code=409,
            detail="Officer code or official email is already registered."
        )

    user = db.query(User).filter(
        User.email == req.official_email
    ).first()

    if user:
        raise HTTPException(
            status_code=409,
            detail="An account with this official email already exists."
        )

    user = User(
        email=req.official_email,
        mobile_number=None,
        password_hash=hash_password(req.password),
        role="admin"
    )

    db.add(user)
    db.flush()

    officer = Officer(
        user_id=user.id,
        officer_code=req.officer_code,
        official_email=req.official_email,
        name=req.name,
        designation=req.designation,
        jurisdiction_district=req.district,
        badge_number=req.badge_number
    )

    db.add(officer)
    db.commit()
    db.refresh(officer)

    access_token = create_access_token({
        "sub": user.id,
        "role": "admin"
    })

    return TokenResponse(
        access_token=access_token,
        role="admin",
        user_id=user.id,
        profile={
            "id": officer.id,
            "officer_code": officer.officer_code,
            "official_email": officer.official_email,
            "name": officer.name,
            "designation": officer.designation,
            "district": officer.jurisdiction_district
        }
    )
@router.post("/login/admin", response_model=TokenResponse)
def login_admin(req: AdminLogin, db: Session = Depends(get_db)):
    officer = db.query(Officer).filter(
        (Officer.officer_code == req.officer_code_or_email) | (Officer.official_email == req.officer_code_or_email)
    ).first()

    if not officer:
        raise HTTPException(
            status_code=404,
            detail=f"User Not Found: No officer account registered for '{req.officer_code_or_email}'."
        )

    user = db.query(User).filter(User.id == officer.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User Not Found: Associated officer user record is missing.")

    if not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail=f"Incorrect Password: The password entered for officer '{req.officer_code_or_email}' is wrong.")

    access_token = create_access_token({"sub": user.id, "role": "admin"})

    return TokenResponse(
        access_token=access_token,
        role="admin",
        user_id=user.id,
        profile={
            "id": officer.id,
            "officer_code": officer.officer_code,
            "official_email": officer.official_email,
            "name": officer.name,
            "designation": officer.designation,
            "district": officer.jurisdiction_district
        }
    )

@router.get("/me")
def get_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = {}

    if current_user.role == "beneficiary" and current_user.beneficiary_profile:
        b = current_user.beneficiary_profile

        shop = None
        dealer = None

        if b.assigned_shop_id:
            shop = db.query(Shop).filter(
                Shop.id == b.assigned_shop_id
            ).first()

            if shop and shop.dealer_id:
                dealer = db.query(Dealer).filter(
                    Dealer.id == shop.dealer_id
                ).first()

        active_queue_count = (
            db.query(Token)
            .filter(
                Token.shop_id == shop.id,
                Token.status.in_(["booked", "waiting", "called"])
            )
            .count()
        ) if shop else 0

        estimated_wait = active_queue_count * 5 if active_queue_count > 0 else 0

        profile = {
            "id": b.id,
            "ration_card_number": b.ration_card_number,
            "head_of_family": b.head_of_family,
            "father_name": b.father_name,
            "mother_name": b.mother_name,
            "category": b.category,
            "family_members_count": b.family_members_count,
            "mobile_number": b.mobile_number,
            "aadhaar_last4": b.aadhaar_last4,
            "address": b.address,
            "district": b.district,
            "pincode": b.pincode,

            "assigned_shop_id": b.assigned_shop_id,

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
                "dealer_name": dealer.name if dealer else None
            } if shop else None
    }

    elif current_user.role == "dealer" and current_user.dealer_profile:
        d = current_user.dealer_profile

        shop = db.query(Shop).filter(
            Shop.fps_id == d.fps_id
        ).first()

        profile = {
            "id": d.id,
            "dealer_code": d.dealer_code,
            "fps_id": d.fps_id,
            "name": d.name,
            "shop_name": d.shop_name,
            "district": d.district,
            "shop_id": shop.id if shop else None
        }

    elif current_user.role == "admin" and current_user.officer_profile:
        o = current_user.officer_profile

        profile = {
            "id": o.id,
            "officer_code": o.officer_code,
            "name": o.name,
            "designation": o.designation,
            "district": o.jurisdiction_district
        }

    return {
        "id": current_user.id,
        "mobile_number": current_user.mobile_number,
        "role": current_user.role,
        "profile": profile
    }