from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import json
from datetime import datetime
from sqlalchemy import func
from sqlalchemy.orm import Session


from app.models import Shop, Inventory, Product, Token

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

@router.get("/network-overview")
def get_network_overview(db: Session = Depends(get_db)):
    total_beneficiaries = db.query(Beneficiary).count()
    total_dealers = db.query(Dealer).count()
    total_shops = db.query(Shop).count()
    total_complaints = db.query(Complaint).count()
    pending_complaints = db.query(Complaint).filter(Complaint.status != "resolved").count()
    total_txs = db.query(Transaction).count()

    analytics_agent = AnalyticsInsightsAgent()
    analytics = analytics_agent.generate_system_analytics(total_shops=total_shops, total_beneficiaries=total_beneficiaries)

    return {
        "metrics": {
            "total_registered_beneficiaries": total_beneficiaries,
            "total_fps_shops": total_shops,
            "total_licensed_dealers": total_dealers,
            "total_transactions_this_month": total_txs,
            "total_active_complaints": pending_complaints,
            "pds_efficiency_index": analytics["pds_efficiency_score"] if total_txs > 0 else 100.0,
            "fulfillment_rate_percentage": analytics["fulfillment_rate_percentage"] if total_txs > 0 else 100.0,
            "estimated_leakage_reduction_pct": analytics["estimated_leakage_reduction_pct"] if total_txs > 0 else 0.0
        },
        "district_performance": analytics["top_performing_districts"] if total_shops > 0 else [],
        "ai_recommendations": analytics["ai_key_recommendations"]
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
            .join(Product, Inventory.product_id == Product.id)
            .filter(Inventory.shop_id == shop.id)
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
            "current_queue_count": shop.current_queue_count or 0,
            "est_wait_per_person_mins": (
                shop.est_wait_per_person_mins or 4.5
            ),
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
            "district": b.district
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

    total_stock = 0
    total_allocated = 0
    low_stock_count = 0
    out_of_stock = 0

    products = []

    for inv in inventory:
        product = db.query(Product).filter(
            Product.id == inv.product_id
        ).first()

        if not product:
            continue

        remaining = inv.stock_available

        total_stock += inv.stock_available
        total_allocated += inv.stock_allocated

        if inv.stock_available == 0:
            out_of_stock += 1

        if inv.stock_available <= inv.reorder_threshold:
            low_stock_count += 1

        products.append({
            "product_id": product.id,
            "product_code": product.code,
            "product_name": product.name,
            "category": product.category,
            "unit": product.unit,
            "available_stock": inv.stock_available,
            "allocated_stock": inv.stock_allocated,
            "remaining_stock": remaining,
            "reorder_threshold": inv.reorder_threshold,
            "low_stock": inv.stock_available <= inv.reorder_threshold,
            "out_of_stock": inv.stock_available == 0
        })

    return {
        "summary": {
            "total_products": len(products),
            "total_available_stock": round(total_stock, 2),
            "total_allocated_stock": round(total_allocated, 2),
            "low_stock_items": low_stock_count,
            "out_of_stock_items": out_of_stock
        },
        "inventory": products
    }

@router.get("/revenue-analytics")
def get_revenue_analytics(db: Session = Depends(get_db)):
    transactions = db.query(Transaction).all()

    today = datetime.utcnow().date()
    current_month = today.month
    current_year = today.year

    today_collection = 0
    monthly_collection = 0
    yearly_collection = 0

    total_transactions = len(transactions)

    rice_revenue = 0
    wheat_revenue = 0
    sugar_revenue = 0
    oil_revenue = 0
    pulses_revenue = 0

    product_prices = {}

    products = db.query(Product).all()

    for p in products:
        product_prices[p.code] = p.subsidized_price

    for tx in transactions:

        if tx.created_at.date() == today:
            today_collection += tx.total_amount

        if (
            tx.created_at.month == current_month
            and tx.created_at.year == current_year
        ):
            monthly_collection += tx.total_amount

        if tx.created_at.year == current_year:
            yearly_collection += tx.total_amount

        if tx.items_json:
            try:
                items = json.loads(tx.items_json)

                for code, qty in items.items():

                    price = product_prices.get(code, 0)

                    if code == "RICE":
                        rice_revenue += qty * price

                    elif code == "WHEAT":
                        wheat_revenue += qty * price

                    elif code == "SUGAR":
                        sugar_revenue += qty * price

                    elif code == "OIL":
                        oil_revenue += qty * price

                    elif code == "PULSES":
                        pulses_revenue += qty * price

            except Exception:
                pass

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

    product_map = {}

    for p in products:
        product_map[p.code] = p

    total_market_value = 0
    total_subsidized_value = 0
    total_government_subsidy = 0

    product_summary = []

    for p in products:

        qty_distributed = 0

        for tx in transactions:

            if not tx.items_json:
                continue

            try:
                items = json.loads(tx.items_json)
                qty_distributed += items.get(p.code, 0)
            except Exception:
                pass

        market_value = qty_distributed * p.market_price
        subsidized_value = qty_distributed * p.subsidized_price
        subsidy = market_value - subsidized_value

        total_market_value += market_value
        total_subsidized_value += subsidized_value
        total_government_subsidy += subsidy

        product_summary.append({
            "product": p.name,
            "quantity_distributed": qty_distributed,
            "market_price": p.market_price,
            "subsidized_price": p.subsidized_price,
            "market_value": round(market_value,2),
            "citizen_paid": round(subsidized_value,2),
            "government_subsidy": round(subsidy,2)
        })

    return {

        "summary":{

            "market_value": round(total_market_value,2),

            "citizen_paid": round(total_subsidized_value,2),

            "government_subsidy": round(total_government_subsidy,2)

        },

        "products":product_summary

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

    monthly_revenue = sum(
        tx.total_amount for tx in transactions
    )

    forecast_agent = InventoryDemandForecastingAgent()

    forecast = forecast_agent.forecast_shop_demand(
        total_registered_beneficiaries=total_beneficiaries
    )

    analytics = analytics_agent.generate_system_analytics(
        total_shops=total_shops,
        total_beneficiaries=total_beneficiaries
    )

    recommendations = [
        {
            "type": "low_stock",
            "message": f"{low_stock} inventory item(s) are at or below reorder threshold."
        },
        {
            "type": "complaints",
            "message": f"{complaints} complaint(s) are currently unresolved."
        },
        {
            "type": "fraud",
            "message": f"{fraud_alerts} fraud alert(s) are currently unresolved."
        },
        {
            "type": "queue",
            "message": f"{active_tokens} active token(s) are currently in the queue."
        }
    ]

    return {
        "system_summary": {
            "beneficiaries": total_beneficiaries,
            "fps_shops": total_shops,
            "active_tokens": active_tokens,
            "completed_tokens": completed_tokens,
            "monthly_revenue": round(monthly_revenue, 2),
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