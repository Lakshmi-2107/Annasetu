from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import json
from datetime import datetime
from html.parser import HTMLParser
from urllib.request import Request, urlopen
from urllib.parse import urljoin
import re
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.ai_agents.government_advisor_agent import GovernmentAdvisorAgent

from app.models import Shop, Inventory, Product, Token,StockAllocation

from app.database import get_db
from app.models import User, Beneficiary, Dealer, Officer, Shop, Product, Inventory, Transaction, Complaint, FraudAlert, AuditLog
from app.schemas import ComplaintResolve
from app.ai_agents.analytics_agent import AnalyticsInsightsAgent
from app.ai_agents.inventory_agent import InventoryDemandForecastingAgent
from app.ai_agents.fraud_agent import FraudDetectionAgent
from app.models import (
    User,
    Beneficiary,
    Dealer,
    Officer,
    Shop,
    Product,
    Inventory,
    Transaction,
    Complaint,
    FraudAlert,
    AuditLog,
    Token
)

router = APIRouter(prefix="/api/admin", tags=["Government Admin & Policy Portal"])


class _PDSNewsParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_anchor = False
        self.href = None
        self.text_parts = []
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() == "a":
            self.in_anchor = True
            self.href = dict(attrs).get("href")
            self.text_parts = []

    def handle_data(self, data):
        if self.in_anchor:
            text = " ".join(data.split())
            if text:
                self.text_parts.append(text)

    def handle_endtag(self, tag):
        if tag.lower() == "a" and self.in_anchor:
            text = " ".join(self.text_parts).strip()

            if text and self.href:
                self.links.append({
                    "title": text,
                    "url": self.href
                })

            self.in_anchor = False
            self.href = None
            self.text_parts = []


def _pds_news_tag(title: str) -> str:
    value = title.lower()

    if "national food security" in value or "nfsa" in value:
        return "NFSA Update"

    if "sarthak pds" in value or "smart pds" in value:
        return "PDS Technology"

    if "one nation one ration" in value or "onorc" in value:
        return "ONORC Update"

    if "pmgkay" in value or "free foodgrain" in value:
        return "PMGKAY Update"

    if "ration" in value or "e-pos" in value or "epos" in value:
        return "PDS Update"

    if "sugar" in value:
        return "Foodgrain / Sugar Policy"

    if "foodgrain" in value or "food grain" in value:
        return "Foodgrain Policy"

    return "PDS Update"


def _clean_news_title(title: str) -> str:
    title = re.sub(r"\s+", " ", title).strip()

    # Remove document metadata that appears beside DFPD titles.
    title = re.sub(
        r"\s*Document details:.*$",
        "",
        title,
        flags=re.IGNORECASE
    )

    return title.strip()


def _extract_date(text: str) -> str:
    patterns = [
        r"Dated\s*:?\s*(\d{1,2}/\d{1,2}/\d{4})",
        r"Dated\s*:?\s*(\d{1,2}-\d{1,2}-\d{4})",
        r"Date\s*:?\s*(\d{1,2}/\d{1,2}/\d{4})",
        r"Date\s*:?\s*(\d{1,2}-\d{1,2}-\d{4})",
        r"\((\d{1,2}/\d{1,2}/\d{4})\)",
        r"\((\d{1,2}-\d{1,2}-\d{4})\)"
    ]

    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            return match.group(1)

    return "Latest"


def _fetch_page(url: str) -> str:
    request = Request(
        url,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 "
                "(KHTML, like Gecko) "
                "Chrome/151.0 Safari/537.36"
            ),
            "Accept": (
                "text/html,application/xhtml+xml,"
                "application/xml;q=0.9,*/*;q=0.8"
            ),
            "Accept-Language": "en-US,en;q=0.9"
        }
    )

    with urlopen(request, timeout=20) as response:
        return response.read().decode(
            "utf-8",
            errors="ignore"
        )


def _get_dfpd_news():
    source_url = "https://dfpd.gov.in/en"

    html = _fetch_page(source_url)

    parser = _PDSNewsParser()
    parser.feed(html)

    relevant_words = (
         "public distribution system",
        "pds",
        "ration",
        "ration card",
        "fair price shop",
        "fps",
        "nfsa",
        "national food security",
        "pmgkay",
        "free foodgrain",
        "free food grains",
        "foodgrain distribution",
        "food grains distribution",
        "foodgrain allocation",
        "food grains allocation",
        "one nation one ration card",
        "onorc",
        "e-pos",
        "epos",
        "subsidized foodgrain",
        "subsidised foodgrain",
        "food subsidy",
        "rice allocation",
        "wheat allocation",
        "ration distribution",
        "ration entitlement"
    )

    results = []
    seen = set()

    for link in parser.links:
        raw_title = link["title"]
        title = _clean_news_title(raw_title)

        if len(title) < 20:
            continue

        title_lower = title.lower()

        if not any(
            keyword in title_lower
            for keyword in relevant_words
        ):
            continue

        normalized = title.lower()

        if normalized in seen:
            continue

        seen.add(normalized)

        article_url = urljoin(
            source_url,
            link["url"]
        )

        results.append({
            "id": f"dfpd-{len(results) + 1}",
            "tag": _pds_news_tag(title),
            "title": title,
            "date": _extract_date(raw_title),
            "source": (
                "Department of Food & Public Distribution, "
                "Government of India"
            ),
            "summary": (
                "Official update published by the "
                "Department of Food & Public Distribution."
            ),
            "url": article_url
        })

        if len(results) >= 8:
            break

    return results


def _get_pib_pds_news():
    source_url = (
        "https://www.pib.gov.in/"
        "AllRelease.aspx?MenuId=287&PMO=1&lang=1&reg=6"
    )

    html = _fetch_page(source_url)

    parser = _PDSNewsParser()
    parser.feed(html)

    relevant_words = (
         "public distribution system",
        "pds",
        "ration",
        "ration card",
        "fair price shop",
        "fps",
        "nfsa",
        "national food security",
        "pmgkay",
        "free foodgrain",
        "free food grains",
        "foodgrain distribution",
        "food grains distribution",
        "foodgrain allocation",
        "food grains allocation",
        "one nation one ration card",
        "onorc",
        "e-pos",
        "epos",
        "subsidized foodgrain",
        "subsidised foodgrain",
        "food subsidy",
        "rice allocation",
        "wheat allocation",
        "ration distribution",
        "ration entitlement"
    )

    results = []
    seen = set()

    for link in parser.links:
        title = _clean_news_title(link["title"])

        if len(title) < 25:
            continue

        lower_title = title.lower()

        if not any(
            keyword in lower_title
            for keyword in relevant_words
        ):
            continue

        normalized = lower_title

        if normalized in seen:
            continue

        seen.add(normalized)

        article_url = urljoin(
            source_url,
            link["url"]
        )

        results.append({
            "id": f"pib-{len(results) + 1}",
            "tag": _pds_news_tag(title),
            "title": title,
            "date": _extract_date(title),
            "source": (
                "Press Information Bureau, "
                "Government of India"
            ),
            "summary": (
                "Official Ministry of Consumer Affairs, "
                "Food & Public Distribution update."
            ),
            "url": article_url
        })

        if len(results) >= 8:
            break

    return results


def _fetch_live_pds_news():
    dfpd_items = []
    pib_items = []

    dfpd_error = None
    pib_error = None

    try:
        dfpd_items = _get_dfpd_news()
    except Exception as exc:
        dfpd_error = str(exc)

    try:
        pib_items = _get_pib_pds_news()
    except Exception as exc:
        pib_error = str(exc)

    items = dfpd_items + pib_items

    # Remove duplicates.
    unique_items = []
    seen_titles = set()

    for item in items:
        key = item["title"].strip().lower()

        if key in seen_titles:
            continue

        seen_titles.add(key)
        unique_items.append(item)

    # Keep the newest official items first.
    unique_items = unique_items[:10]

    return {
        "source": (
            "Official DFPD & PIB — "
            "Government of India"
        ),
        "source_url": "https://dfpd.gov.in/en",
        "items": unique_items,
        "fetched_at": datetime.utcnow().isoformat() + "Z",
        "live": True,
        "sources_checked": [
            "DFPD",
            "PIB"
        ],
        "errors": {
            "dfpd": dfpd_error,
            "pib": pib_error
        }
    }


@router.get("/pds-news")
def get_live_pds_news():
    try:
        return _fetch_live_pds_news()

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=(
                "Unable to fetch live PDS news: "
                f"{exc}"
            )
        )

@router.get("/network-overview")
def get_network_overview(db: Session = Depends(get_db)):
    total_beneficiaries = db.query(Beneficiary).count()
    total_dealers = db.query(Dealer).count()
    total_shops = db.query(Shop).count()
    total_complaints = db.query(Complaint).count()

    pending_complaints = db.query(Complaint).filter(
        Complaint.status != "resolved"
    ).count()

    total_txs = db.query(Transaction).count()

    analytics_agent = AnalyticsInsightsAgent()

    analytics = analytics_agent.generate_system_analytics(
        db=db,
        total_shops=total_shops,
        total_beneficiaries=total_beneficiaries
    )

    return {
        "metrics": {
            "total_registered_beneficiaries": total_beneficiaries,
            "total_fps_shops": total_shops,
            "total_licensed_dealers": total_dealers,
            "total_transactions_this_month": total_txs,
            "total_active_complaints": pending_complaints,

            "pds_efficiency_index":
                analytics["pds_efficiency_score"],

            "fulfillment_rate_percentage":
                analytics["fulfillment_rate_percentage"],

            "estimated_leakage_reduction_pct":
                analytics["estimated_leakage_reduction_pct"]
        },

        "district_performance":
            analytics["top_performing_districts"],

        "ai_recommendations":
            analytics["ai_key_recommendations"]
    }

@router.get("/fraud-alerts")
def get_fraud_alerts(db: Session = Depends(get_db)):
    alerts = db.query(FraudAlert).order_by(FraudAlert.timestamp.desc()).all()
    res = []
    for a in alerts:
        res.append({
            "id": a.id,
            "shop_id": a.shop_id,
            "beneficiary_id": a.beneficiary_id,
            "alert_type": a.alert_type,
            "risk_score": a.risk_score,
            "details": a.details,
            "status": a.status,
            "timestamp": a.timestamp.strftime("%Y-%m-%d %I:%M %p")
        })
    return res

@router.post("/fraud-alerts/scan")
def scan_fraud_anomalies(db: Session = Depends(get_db)):
    agent = FraudDetectionAgent()

    shops = db.query(Shop).all()
    created_alerts = []

    for shop in shops:

        # Get this shop's inventory
        inventory = db.query(Inventory).filter(
            Inventory.shop_id == shop.id
        ).all()

        # Get this shop's transactions
        transactions = db.query(Transaction).filter(
            Transaction.shop_id == shop.id
        ).all()

        # Get beneficiaries assigned to this shop
        beneficiaries = db.query(Beneficiary).filter(
            Beneficiary.assigned_shop_id == shop.id
        ).all()

        # ---------------------------------------------------------
        # CURRENT STOCK
        # ---------------------------------------------------------

        current_stock_kg = sum(
            float(item.stock_available or 0)
            for item in inventory
            if item.product and (
                item.product.unit or ""
            ).lower() in ["kg", "kgs"]
        )

        # ---------------------------------------------------------
        # DISTRIBUTED QUANTITY
        # ---------------------------------------------------------

        distributed_kg = 0.0

        for transaction in transactions:
            try:
                items = json.loads(transaction.items_json)

                if isinstance(items, dict):
                    for product_code, quantity in items.items():
                        try:
                            distributed_kg += float(quantity)
                        except (TypeError, ValueError):
                            continue

            except (TypeError, ValueError, json.JSONDecodeError):
                continue

        # ---------------------------------------------------------
        # EXPECTED STOCK
        #
        # Current stock + distributed quantity represents the
        # quantity accounted for during the current data period.
        # ---------------------------------------------------------

        expected_stock_kg = (
            current_stock_kg + distributed_kg
        )

        transaction_count = len(transactions)
        beneficiary_count = len(beneficiaries)

        result = agent.analyze_shop_anomalies(
            db=db,
            shop_id=shop.id,
            current_stock_kg=current_stock_kg,
            expected_stock_kg=expected_stock_kg,
            distributed_kg=distributed_kg,
            transaction_count=transaction_count,
            beneficiary_count=beneficiary_count
        )

        # ---------------------------------------------------------
        # CREATE ALERT ONLY WHEN ANOMALY EXISTS
        # ---------------------------------------------------------

        if result["risk_score"] >= 20:

            alert_type = "PDS ANOMALY"

            if result["stock_difference_percentage"] >= 10:
                alert_type = "Stock Divergence"

            elif result["average_distribution_per_beneficiary"] > 50:
                alert_type = "Unusual Distribution Volume"

            elif transaction_count > 0 and beneficiary_count > 0:
                if (
                    transaction_count /
                    beneficiary_count
                ) > 2:
                    alert_type = "Transaction Concentration"

            # Avoid creating duplicate open alerts
            existing_alert = db.query(FraudAlert).filter(
                FraudAlert.shop_id == shop.id,
                FraudAlert.alert_type == alert_type,
                FraudAlert.status.in_([
                    "open",
                    "investigating"
                ])
            ).first()

            if existing_alert:
                continue

            alert = FraudAlert(
                shop_id=shop.id,
                beneficiary_id=None,
                alert_type=alert_type,
                risk_score=result["risk_score"],
                details="; ".join(
                    result["anomalies"]
                ),
                status="open"
            )

            db.add(alert)

            created_alerts.append({
                "shop_id": shop.id,
                "alert_type": alert_type,
                "risk_score": result["risk_score"],
                "details": result["anomalies"]
            })

    db.commit()

    return {
        "message": "AI Agent #3 anomaly scan completed",
        "alerts_created": len(created_alerts),
        "alerts": created_alerts
    }
@router.post("/fraud-alerts/{alert_id}/dispatch")
def dispatch_fraud_alert(
    alert_id: int,
    db: Session = Depends(get_db)
):
    alert = db.query(FraudAlert).filter(
        FraudAlert.id == alert_id
    ).first()

    if not alert:
        raise HTTPException(
            status_code=404,
            detail="Fraud alert not found"
        )

    if alert.status not in ["open", "investigating"]:
        raise HTTPException(
            status_code=400,
            detail=f"Alert is already {alert.status}"
        )

    alert.status = "investigating"

    audit = AuditLog(
        action="FRAUD_ALERT_DISPATCHED",
        performed_by="Admin Officer",
        role="ADMIN",
        entity_type="FraudAlert",
        entity_id=str(alert.id),
        details_json=json.dumps({
            "shop_id": alert.shop_id,
            "alert_type": alert.alert_type,
            "risk_score": alert.risk_score,
            "action": "Emergency audit dispatched"
        })
    )

    db.add(audit)
    db.commit()
    db.refresh(alert)

    return {
        "message": "Officer dispatched for emergency audit",
        "alert_id": alert.id,
        "shop_id": alert.shop_id,
        "status": alert.status
    }


@router.post("/fraud-alerts/{alert_id}/resolve")
def resolve_fraud_alert(
    alert_id: int,
    outcome: str,
    officer_notes: str = "",
    db: Session = Depends(get_db)
):
    alert = db.query(FraudAlert).filter(
        FraudAlert.id == alert_id
    ).first()

    if not alert:
        raise HTTPException(
            status_code=404,
            detail="Fraud alert not found"
        )

    if alert.status != "investigating":
        raise HTTPException(
            status_code=400,
            detail="Alert must be under investigation before resolution"
        )

    outcome = outcome.upper().strip()

    if outcome not in [
        "FRAUD_CONFIRMED",
        "NO_FRAUD",
        "INCONCLUSIVE"
    ]:
        raise HTTPException(
            status_code=400,
            detail="Invalid investigation outcome"
        )

    if outcome == "INCONCLUSIVE":
        alert.status = "investigating"
    elif outcome == "FRAUD_CONFIRMED":
        alert.status = "resolved"
    else:
        alert.status = "dismissed"

    audit = AuditLog(
        action="FRAUD_ALERT_RESOLUTION",
        performed_by="Admin Officer",
        role="ADMIN",
        entity_type="FraudAlert",
        entity_id=str(alert.id),
        details_json=json.dumps({
            "shop_id": alert.shop_id,
            "outcome": outcome,
            "officer_notes": officer_notes,
            "final_status": alert.status
        })
    )

    db.add(audit)
    db.commit()
    db.refresh(alert)

    return {
        "message": "Fraud investigation updated",
        "alert_id": alert.id,
        "shop_id": alert.shop_id,
        "outcome": outcome,
        "status": alert.status,
        "officer_notes": officer_notes
    }
@router.get("/demand-forecast")
def get_demand_forecast(db: Session = Depends(get_db)):
    forecaster = InventoryDemandForecastingAgent()

    total_registered = db.query(Beneficiary).count()

    forecast = forecaster.forecast_shop_demand(
        total_registered_beneficiaries=total_registered
    )

    return forecast

@router.get("/grievances")
def get_admin_grievances(db: Session = Depends(get_db)):
    c_list = db.query(Complaint).order_by(Complaint.created_at.desc()).all()
    res = []
    for c in c_list:
        ben = db.query(Beneficiary).filter(Beneficiary.id == c.beneficiary_id).first()
        res.append({
            "id": c.id,
            "complaint_code": c.complaint_code,
            "beneficiary_name": ben.head_of_family if ben else "Unknown",
            "ration_card": ben.ration_card_number if ben else "N/A",
            "title": c.title,
            "category": c.category,
            "description": c.description,
            "priority": c.priority,
            "status": c.status,
            "resolution_notes": c.resolution_notes,
            "date": c.created_at.strftime("%Y-%m-%d %I:%M %p")
        })
    return res

@router.post("/resolve-grievance")
def resolve_grievance(req: ComplaintResolve, db: Session = Depends(get_db)):
    c = db.query(Complaint).filter(Complaint.id == req.complaint_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")

    c.status = req.status
    c.resolution_notes = req.resolution_notes
    c.updated_at = datetime.utcnow()
    db.commit()

    return {"message": f"Complaint {c.complaint_code} status updated to {req.status}."}

@router.get("/shops")
def get_shops(
    state: str | None = None,
    district: str | None = None,
    pincode: str | None = None,
    db: Session = Depends(get_db)
):
    query = db.query(Shop)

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

    if not shops:
        return []

    shop_ids = [shop.id for shop in shops]

    # ---------------------------------------------------------
    # LOAD ALL INVENTORY IN ONE QUERY
    # ---------------------------------------------------------
    inventory_rows = (
        db.query(Inventory, Product)
        .join(Product, Inventory.product_id == Product.id)
        .filter(Inventory.shop_id.in_(shop_ids))
        .all()
    )

    stock_by_shop = {}

    for inventory, product in inventory_rows:
        if inventory.shop_id not in stock_by_shop:
            stock_by_shop[inventory.shop_id] = {
                "rice": 0,
                "wheat": 0,
                "sugar": 0,
                "oil": 0,
                "pulses": 0
            }

        code = (product.code or "").upper()

        if code == "RICE":
            stock_by_shop[inventory.shop_id]["rice"] = inventory.stock_available

        elif code == "WHEAT":
            stock_by_shop[inventory.shop_id]["wheat"] = inventory.stock_available

        elif code == "SUGAR":
            stock_by_shop[inventory.shop_id]["sugar"] = inventory.stock_available

        elif code == "OIL":
            stock_by_shop[inventory.shop_id]["oil"] = inventory.stock_available

        elif code == "PULSES":
            stock_by_shop[inventory.shop_id]["pulses"] = inventory.stock_available

    # ---------------------------------------------------------
    # LOAD ALL ACTIVE QUEUES IN ONE QUERY
    # ---------------------------------------------------------
    queue_rows = (
        db.query(Token.shop_id)
        .filter(
            Token.shop_id.in_(shop_ids),
            Token.status.in_(
                ["booked", "waiting", "called"]
            )
        )
        .all()
    )

    queue_counts = {}

    for row in queue_rows:
        shop_id = row[0]
        queue_counts[shop_id] = (
            queue_counts.get(shop_id, 0) + 1
        )

    # ---------------------------------------------------------
    # BUILD RESPONSE
    # ---------------------------------------------------------
    results = []

    for shop in shops:

        queue_count = queue_counts.get(shop.id, 0)

        estimated_wait = (
            queue_count * 5
            if queue_count > 0
            else 0
        )

        stock = stock_by_shop.get(
            shop.id,
            {
                "rice": 0,
                "wheat": 0,
                "sugar": 0,
                "oil": 0,
                "pulses": 0
            }
        )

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

            "current_queue_count": queue_count,
            "est_wait_per_person_mins": estimated_wait,

            "stock": stock
        })

    return results
@router.get("/beneficiaries")
def list_all_beneficiaries(db: Session = Depends(get_db)):
    bens = db.query(Beneficiary).limit(50).all()
    res = []
    for b in bens:
        res.append({
            "id": b.id,
            "ration_card_number": b.ration_card_number,
            "head_of_family": b.head_of_family,
            "category": b.category,
            "family_members_count": b.family_members_count,
            "mobile_number": b.mobile_number,
            "district": b.district,
            "shop_id": b.assigned_shop_id
        })
    return res

@router.post("/announcements")
def create_announcement(title: str, content: str, category: str = "General", publisher: str = "District Supply Office", db: Session = Depends(get_db)):
    from app.models import Announcement
    ann = Announcement(
        title=title,
        content=content,
        category=category,
        publisher=publisher
    )
    db.add(ann)
    db.commit()
    db.refresh(ann)

    # Log action in audit_logs
    from app.models import AuditLog
    audit = AuditLog(
        action="PUBLISH_ANNOUNCEMENT",
        performed_by="Officer Admin",
        role="admin",
        entity_type="announcement",
        entity_id=str(ann.id)
    )
    db.add(audit)
    db.commit()

    return {"message": "Government announcement published successfully!", "announcement": {"id": ann.id, "title": ann.title}}
@router.get("/dashboard")
def get_dashboard(db: Session = Depends(get_db)):
    total_beneficiaries = db.query(Beneficiary).count()
    total_dealers = db.query(Dealer).count()
    total_shops = db.query(Shop).count()

    total_tokens = db.query(Token).count()

    active_tokens = db.query(Token).filter(
        Token.status.in_(["booked", "waiting", "called"])
    ).count()

    completed_tokens = db.query(Token).filter(
        Token.status == "collected"
    ).count()

    pending_complaints = db.query(Complaint).filter(
        Complaint.status != "resolved"
    ).count()

    low_stock = db.query(Inventory).filter(
        Inventory.stock_available <= Inventory.reorder_threshold
    ).count()

    transactions = db.query(Transaction).all()

    today = datetime.utcnow().date()

    today_collection = 0
    monthly_collection = 0

    current_month = today.month
    current_year = today.year

    for tx in transactions:
        if not tx.created_at:
            continue

        if tx.created_at.date() == today:
            today_collection += tx.total_amount

        if (
            tx.created_at.month == current_month and
            tx.created_at.year == current_year
        ):
            monthly_collection += tx.total_amount

    return {
        "beneficiaries": total_beneficiaries,
        "dealers": total_dealers,
        "fps_shops": total_shops,
        "total_tokens": total_tokens,
        "active_tokens": active_tokens,
        "completed_tokens": completed_tokens,
        "pending_complaints": pending_complaints,
        "low_stock_items": low_stock,
        "today_collection": round(today_collection, 2),
        "monthly_collection": round(monthly_collection, 2)
    }
@router.get("/inventory-analytics")
def get_inventory_analytics(db: Session = Depends(get_db)):
    inventory = db.query(Inventory).all()

    products = db.query(Product).all()

    product_map = {
        product.id: product
        for product in products
    }

    total_stock = 0.0
    total_allocated = 0.0
    low_stock_count = 0
    out_of_stock = 0

    inventory_records = []

    for inv in inventory:
        product = product_map.get(inv.product_id)

        if not product:
            continue

        available = float(inv.stock_available or 0)
        allocated = float(inv.stock_allocated or 0)
        reorder_threshold = float(inv.reorder_threshold or 0)

        total_stock += available
        total_allocated += allocated

        is_out_of_stock = available <= 0
        is_low_stock = (
            available <= reorder_threshold
            and not is_out_of_stock
        )

        if is_out_of_stock:
            out_of_stock += 1

        if is_low_stock:
            low_stock_count += 1

        inventory_records.append({
            "inventory_id": inv.id,
            "product_id": product.id,
            "product_code": product.code,
            "product_name": product.name,
            "category": product.category,
            "unit": product.unit,
            "shop_id": inv.shop_id,
            "available_stock": available,
            "allocated_stock": allocated,
            "remaining_stock": available,
            "reorder_threshold": reorder_threshold,
            "low_stock": is_low_stock,
            "out_of_stock": is_out_of_stock
        })

    # Current-month ration distribution
    current_date = datetime.utcnow()

    distributed_quantity = 0.0
    distributed_by_product = {}

    transactions = db.query(Transaction).all()

    for tx in transactions:
        if not tx.created_at:
            continue

        if (
            tx.created_at.month != current_date.month
            or tx.created_at.year != current_date.year
        ):
            continue

        if not tx.items_json:
            continue

        try:
            items = json.loads(tx.items_json)

            for code, qty in items.items():
                quantity = float(qty or 0)

                distributed_quantity += quantity

                distributed_by_product[code] = (
                    distributed_by_product.get(code, 0)
                    + quantity
                )

        except (TypeError, ValueError, json.JSONDecodeError):
            continue

    return {
        "summary": {
            "total_products": len(inventory_records),
            "total_available_stock": round(total_stock, 2),
            "total_allocated_stock": round(total_allocated, 2),
            "low_stock_items": low_stock_count,
            "out_of_stock_items": out_of_stock
        },

        "inventory": inventory_records,

        "stock_movement": {
            "period": current_date.strftime("%B %Y"),
            "received": None,
            "distributed": round(distributed_quantity, 2),
            "adjustments": None,
            "net_change": None,
            "received_tracked": False,
            "adjustments_tracked": False,
            "note": (
                "The current database tracks available and allocated "
                "stock and ration transactions, but does not track "
                "stock receipt or wastage/adjustment events."
            )
        },

        "distributed_by_product": distributed_by_product
    }

@router.get("/revenue-analytics")
def get_revenue_analytics(db: Session = Depends(get_db)):
    transactions = db.query(Transaction).all()

    today = datetime.utcnow().date()
    current_month = today.month
    current_year = today.year

    today_collection = 0.0
    monthly_collection = 0.0
    yearly_collection = 0.0

    total_transactions = len(transactions)

    rice_revenue = 0.0
    wheat_revenue = 0.0
    sugar_revenue = 0.0
    oil_revenue = 0.0
    pulses_revenue = 0.0

    product_prices = {}

    products = db.query(Product).all()

    for p in products:
        product_prices[p.code] = float(p.subsidized_price or 0)

    for tx in transactions:
        total_amount = float(tx.total_amount or 0)

        if tx.created_at.date() == today:
            today_collection += total_amount

        if (
            tx.created_at.month == current_month
            and tx.created_at.year == current_year
        ):
            monthly_collection += total_amount

        if tx.created_at.year == current_year:
            yearly_collection += total_amount

        if tx.items_json:
            try:
                items = json.loads(tx.items_json)

                for code, qty in items.items():
                    qty = float(qty or 0)
                    price = product_prices.get(code, 0)
                    revenue = qty * price

                    if code == "RICE":
                        rice_revenue += revenue
                    elif code == "WHEAT":
                        wheat_revenue += revenue
                    elif code == "SUGAR":
                        sugar_revenue += revenue
                    elif code == "OIL":
                        oil_revenue += revenue
                    elif code == "PULSES":
                        pulses_revenue += revenue

            except (TypeError, ValueError, json.JSONDecodeError):
                continue

    average_transaction = (
        monthly_collection / total_transactions
        if total_transactions > 0
        else 0
    )

    return {
        "summary": {
            "today_collection": round(today_collection, 2),
            "monthly_collection": round(monthly_collection, 2),
            "yearly_collection": round(yearly_collection, 2),
            "total_transactions": total_transactions,
            "average_transaction_value": round(average_transaction, 2)
        },
        "product_revenue": {
            "Rice": round(rice_revenue, 2),
            "Wheat": round(wheat_revenue, 2),
            "Sugar": round(sugar_revenue, 2),
            "Oil": round(oil_revenue, 2),
            "Pulses": round(pulses_revenue, 2)
        }
    }


@router.get("/subsidy-analytics")
def get_subsidy_analytics(db: Session = Depends(get_db)):
    transactions = db.query(Transaction).all()
    products = db.query(Product).all()

    total_subsidized_value = 0.0
    total_distributed_quantity = 0.0
    product_summary = []

    for product in products:
        qty_distributed = 0.0

        for tx in transactions:
            if not tx.items_json:
                continue

            try:
                items = json.loads(tx.items_json)
                quantity = items.get(product.code, 0)
                qty_distributed += float(quantity or 0)
            except (TypeError, ValueError, json.JSONDecodeError):
                continue

        subsidized_price = float(product.subsidized_price or 0)
        citizen_paid = qty_distributed * subsidized_price

        total_distributed_quantity += qty_distributed
        total_subsidized_value += citizen_paid

        product_summary.append({
            "product": product.name,
            "product_code": product.code,
            "category": product.category,
            "unit": product.unit,
            "quantity_distributed": round(qty_distributed, 2),
            "market_price": None,
            "subsidized_price": round(subsidized_price, 2),
            "market_value": None,
            "citizen_paid": round(citizen_paid, 2),
            "government_subsidy": None
        })

    return {
        "summary": {
            "total_distributed_quantity": round(total_distributed_quantity, 2),
            "market_value": None,
            "citizen_paid": round(total_subsidized_value, 2),
            "government_subsidy": None,
            "market_price_available": False,
            "message": (
                "Market value and government subsidy are not calculated "
                "because the Product model does not contain market_price."
            )
        },
        "products": product_summary
    }


@router.get("/beneficiary-demographics")
def get_beneficiary_demographics(db: Session = Depends(get_db)):
    beneficiaries = db.query(Beneficiary).all()

    bpl = 0
    phh = 0
    aay = 0
    apl = 0
    other = 0

    for beneficiary in beneficiaries:
        category = (beneficiary.category or "").strip().upper()

        if category == "BPL":
            bpl += 1
        elif category == "PHH":
            phh += 1
        elif category == "AAY":
            aay += 1
        elif category == "APL":
            apl += 1
        elif category in ("BPL/PHH", "BPL / PHH"):
            bpl += 1
        else:
            other += 1

    bpl_phh = bpl + phh
    total = len(beneficiaries)

    categories = [
        {
            "name": "BPL / PHH",
            "count": bpl_phh,
            "percentage": round(
                (bpl_phh / total) * 100, 1
            ) if total else 0
        },
        {
            "name": "AAY",
            "count": aay,
            "percentage": round(
                (aay / total) * 100, 1
            ) if total else 0
        },
        {
            "name": "APL",
            "count": apl,
            "percentage": round(
                (apl / total) * 100, 1
            ) if total else 0
        }
    ]

    if other:
        categories.append({
            "name": "Other",
            "count": other,
            "percentage": round(
                (other / total) * 100, 1
            ) if total else 0
        })

    return {
        "total": total,
        "categories": categories
    }

@router.get("/fps-analytics")
def get_fps_analytics(db: Session = Depends(get_db)):

    shops = db.query(Shop).all()

    response = []

    for shop in shops:

        dealer = db.query(Dealer).filter(
            Dealer.id == shop.dealer_id
        ).first()

        inventory = db.query(Inventory).filter(
            Inventory.shop_id == shop.id
        ).all()

        transactions = db.query(Transaction).filter(
            Transaction.shop_id == shop.id
        ).all()

        complaints = db.query(Complaint).filter(
            Complaint.shop_id == shop.id
        ).count()

        active_queue = db.query(Token).filter(
            Token.shop_id == shop.id,
            Token.status.in_(["booked", "waiting", "called"])
        ).count()

        beneficiaries_served = db.query(Token).filter(
            Token.shop_id == shop.id,
            Token.status == "collected"
        ).count()

        stock_remaining = sum(
            inv.stock_available for inv in inventory
        )

        revenue = sum(
            tx.total_amount for tx in transactions
        )

        total_stock = stock_remaining + sum(
            inv.stock_allocated for inv in inventory
        )

        if total_stock == 0:
            performance = 100
        else:
            fraud_alerts = db.query(FraudAlert).filter(
                FraudAlert.shop_id == shop.id,
                FraudAlert.status != "resolved"
            ).count()

            performance = 100

            performance -= complaints * 5
            performance -= fraud_alerts * 10
            performance -= active_queue * 0.5

            if performance < 0:
                performance = 0

        response.append({

            "shop_id": shop.id,

            "fps_id": shop.fps_id,

            "shop_name": shop.shop_name,

            "dealer_name": dealer.name if dealer else "Not Assigned",

            "district": shop.district,

            "beneficiaries_served": beneficiaries_served,

            "active_queue": active_queue,

            "stock_remaining": round(stock_remaining,2),

            "revenue_collected": round(revenue,2),

            "complaints": complaints,

            "fraud_alerts": fraud_alerts,

            "performance_score": performance

        })

    return response

@router.get("/ai-insights")
def get_ai_insights(db: Session = Depends(get_db)):

    analytics_agent = AnalyticsInsightsAgent()

    total_beneficiaries = db.query(Beneficiary).count()
    total_shops = db.query(Shop).count()

    complaints = db.query(Complaint).filter(
        Complaint.status != "resolved"
    ).count()

    fraud_alerts = db.query(FraudAlert).filter(
        FraudAlert.status != "resolved"
    ).count()

    low_stock = db.query(Inventory).filter(
        Inventory.stock_available <= Inventory.reorder_threshold
    ).count()

    active_tokens = db.query(Token).filter(
        Token.status.in_(["booked", "waiting", "called"])
    ).count()

    completed_tokens = db.query(Token).filter(
        Token.status == "collected"
    ).count()

    transactions = db.query(Transaction).all()

    monthly_revenue = sum(tx.total_amount for tx in transactions)

    forecast_agent = InventoryDemandForecastingAgent()

    forecast = forecast_agent.forecast_shop_demand(
        total_registered_beneficiaries=total_beneficiaries
    )

    analytics = analytics_agent.generate_system_analytics(
        db=db,
        total_shops=total_shops,
        total_beneficiaries=total_beneficiaries
    )
    advisor = GovernmentAdvisorAgent()

    recommendations = advisor.generate_recommendations(
                    low_stock,
                    complaints,
                    fraud_alerts,
                    active_tokens,
                    forecast
                )
    return {

        "system_summary": {

            "beneficiaries": total_beneficiaries,

            "fps_shops": total_shops,

            "active_tokens": active_tokens,

            "completed_tokens": completed_tokens,

            "monthly_revenue": round(monthly_revenue,2),

            "low_stock_items": low_stock,

            "pending_complaints": complaints,

            "fraud_alerts": fraud_alerts

        },

        "forecast": forecast,

        "analytics": analytics,

        "recommendations": recommendations

    }
@router.get("/monthly-report")
def get_monthly_report(db: Session = Depends(get_db)):

    today = datetime.utcnow()

    transactions = db.query(Transaction).all()

    complaints = db.query(Complaint).all()

    fraud_alerts = db.query(FraudAlert).all()

    beneficiaries = db.query(Beneficiary).count()

    dealers = db.query(Dealer).count()

    shops = db.query(Shop).count()

    monthly_transactions = [
        tx for tx in transactions
        if tx.created_at.month == today.month
        and tx.created_at.year == today.year
    ]

    total_collection = sum(
        tx.total_amount for tx in monthly_transactions
    )

    total_distribution = len(monthly_transactions)

    pending_complaints = len(
        [c for c in complaints if c.status != "resolved"]
    )

    resolved_complaints = len(
        [c for c in complaints if c.status == "resolved"]
    )

    active_fraud_alerts = len(
        [f for f in fraud_alerts if f.status != "resolved"]
    )

    return {

        "report_month": today.strftime("%B %Y"),

        "summary": {

            "beneficiaries": beneficiaries,

            "dealers": dealers,

            "fps_shops": shops,

            "transactions": total_distribution,

            "collection": round(total_collection,2),

            "pending_complaints": pending_complaints,

            "resolved_complaints": resolved_complaints,

            "fraud_alerts": active_fraud_alerts

        }

    }
@router.post("/allocate-stock")
def allocate_stock(
    shop_id: int,
    product_id: int,
    quantity: float,
    allocated_by: str = "District Supply Officer",
    db: Session = Depends(get_db)
):
    if quantity <= 0:
        raise HTTPException(
            status_code=400,
            detail="Allocation quantity must be greater than zero."
        )

    shop = db.query(Shop).filter(
        Shop.id == shop_id
    ).first()

    if not shop:
        raise HTTPException(
            status_code=404,
            detail="FPS shop not found."
        )

    product = db.query(Product).filter(
        Product.id == product_id
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Product not found."
        )

    inventory = db.query(Inventory).filter(
        Inventory.shop_id == shop_id,
        Inventory.product_id == product_id
    ).first()

    if not inventory:
        raise HTTPException(
            status_code=404,
            detail=f"{product.name} inventory not found for this FPS."
        )

    allocation = StockAllocation(
        shop_id=shop_id,
        product_id=product_id,
        quantity=quantity,
        status="PENDING",
        allocated_at=datetime.utcnow(),
        allocated_by=allocated_by
    )

    db.add(allocation)

    inventory.stock_allocated = (
        float(inventory.stock_allocated or 0) + quantity
    )

    db.commit()
    db.refresh(allocation)

    return {
        "message": "Stock allocated successfully.",
        "allocation_id": allocation.id,
        "shop_id": shop_id,
        "product": product.name,
        "quantity": quantity,
        "status": allocation.status,
        "allocated_stock": inventory.stock_allocated
    }


@router.get("/stock-allocations")
def get_stock_allocations(
    status: str | None = None,
    db: Session = Depends(get_db)
):
    query = db.query(StockAllocation)

    if status:
        query = query.filter(
            StockAllocation.status == status.upper()
        )

    allocations = query.order_by(
        StockAllocation.allocated_at.desc()
    ).all()

    result = []

    for allocation in allocations:

        shop = db.query(Shop).filter(
            Shop.id == allocation.shop_id
        ).first()

        product = db.query(Product).filter(
            Product.id == allocation.product_id
        ).first()

        result.append({
            "id": allocation.id,
            "shop_id": allocation.shop_id,
            "shop_name": shop.shop_name if shop else "Unknown",
            "fps_id": shop.fps_id if shop else "Unknown",
            "product_id": allocation.product_id,
            "product_name": product.name if product else "Unknown",
            "product_code": product.code if product else "Unknown",
            "quantity": allocation.quantity,
            "status": allocation.status,
            "allocated_at": allocation.allocated_at,
            "received_at": allocation.received_at,
            "allocated_by": allocation.allocated_by,
            "notes": allocation.notes
        })

    return result


@router.post("/stock-allocations/{allocation_id}/receive")
def receive_stock_allocation(
    allocation_id: int,
    db: Session = Depends(get_db)
):
    allocation = db.query(StockAllocation).filter(
        StockAllocation.id == allocation_id
    ).first()

    if not allocation:
        raise HTTPException(
            status_code=404,
            detail="Stock allocation not found."
        )

    if allocation.status == "RECEIVED":
        raise HTTPException(
            status_code=400,
            detail="This stock allocation has already been received."
        )

    inventory = db.query(Inventory).filter(
        Inventory.shop_id == allocation.shop_id,
        Inventory.product_id == allocation.product_id
    ).first()

    if not inventory:
        raise HTTPException(
            status_code=404,
            detail="FPS inventory record not found."
        )

    quantity = float(allocation.quantity)

    inventory.stock_available = (
        float(inventory.stock_available or 0) + quantity
    )

    inventory.stock_allocated = max(
        0,
        float(inventory.stock_allocated or 0) - quantity
    )

    allocation.status = "RECEIVED"
    allocation.received_at = datetime.utcnow()

    db.commit()

    return {
        "message": "Stock received successfully.",
        "allocation_id": allocation.id,
        "quantity_received": quantity,
        "available_stock": inventory.stock_available,
        "allocated_stock": inventory.stock_allocated,
        "status": allocation.status
    }
@router.get("/stock-movements")
def get_stock_movements(db: Session = Depends(get_db)):
    movements = []

    # ---------------------------------------------------------
    # 1. STOCK ALLOCATIONS
    # ---------------------------------------------------------

    allocations = (
        db.query(StockAllocation)
        .order_by(StockAllocation.allocated_at.desc())
        .all()
    )

    for allocation in allocations:

        product_name = (
            allocation.product.name
            if allocation.product
            else "Unknown Product"
        )

        product_code = (
            allocation.product.code
            if allocation.product
            else None
        )

        product_unit = (
            allocation.product.unit
            if allocation.product
            else "kg"
        )

        fps_name = (
            allocation.shop.shop_name
            if allocation.shop
            else "Unknown FPS"
        )

        movements.append({
            "type": "ALLOCATED",
            "product": product_name,
            "product_code": product_code,
            "shop_id": allocation.shop_id,
            "fps_name": fps_name,
            "quantity": float(allocation.quantity),
            "unit": product_unit,
            "status": allocation.status,
            "date": (
                allocation.allocated_at.strftime(
                    "%Y-%m-%d %I:%M %p"
                )
                if allocation.allocated_at
                else None
            ),
            "source": "Stock Allocation",
            "allocated_by": allocation.allocated_by,
            "notes": allocation.notes
        })

        # -----------------------------------------------------
        # STOCK RECEIVED BY FPS
        # -----------------------------------------------------

        if allocation.received_at:

            movements.append({
                "type": "RECEIVED",
                "product": product_name,
                "product_code": product_code,
                "shop_id": allocation.shop_id,
                "fps_name": fps_name,
                "quantity": float(allocation.quantity),
                "unit": product_unit,
                "status": "RECEIVED",
                "date": allocation.received_at.strftime(
                    "%Y-%m-%d %I:%M %p"
                ),
                "source": "Stock Allocation",
                "allocated_by": allocation.allocated_by,
                "notes": allocation.notes
            })

    # ---------------------------------------------------------
    # 2. DISTRIBUTED STOCK / TRANSACTIONS
    # ---------------------------------------------------------

    transactions = (
        db.query(Transaction)
        .order_by(Transaction.created_at.desc())
        .all()
    )

    for transaction in transactions:

        try:
            items = json.loads(transaction.items_json)

        except (TypeError, ValueError, json.JSONDecodeError):
            continue

        if not isinstance(items, dict):
            continue

        shop = db.query(Shop).filter(
            Shop.id == transaction.shop_id
        ).first()

        fps_name = (
            shop.shop_name
            if shop
            else "Unknown FPS"
        )

        for product_code, quantity in items.items():

            product = (
                db.query(Product)
                .filter(
                    Product.code.ilike(
                        str(product_code)
                    )
                )
                .first()
            )

            movements.append({
                "type": "DISTRIBUTED",
                "product": (
                    product.name
                    if product
                    else str(product_code).upper()
                ),
                "product_code": (
                    product.code
                    if product
                    else str(product_code).upper()
                ),
                "shop_id": transaction.shop_id,
                "fps_name": fps_name,
                "quantity": float(quantity),
                "unit": (
                    product.unit
                    if product
                    else "kg"
                ),
                "status": "COMPLETED",
                "date": (
                    transaction.created_at.strftime(
                        "%Y-%m-%d %I:%M %p"
                    )
                    if transaction.created_at
                    else None
                ),
                "source": "Ration Distribution",
                "transaction_id": transaction.id,
                "transaction_code": transaction.transaction_code
            })

    # ---------------------------------------------------------
    # SORT BY DATE
    # ---------------------------------------------------------

    movements.sort(
        key=lambda x: x["date"] or "",
        reverse=True
    )

    return {
        "total_movements": len(movements),
        "movements": movements
    }