from datetime import datetime
import json
from collections import defaultdict


class AnalyticsInsightsAgent:
    """
    AI Agent 6: Analytics & Insights Agent

    Calculates PDS network health from live database records:
    - PDS efficiency
    - Fulfillment rate
    - Leakage-control rate
    - Queue performance
    - Digital token activity
    - Grain distribution
    - District performance
    - AI recommendations
    """

    def generate_system_analytics(
        self,
        db,
        total_shops: int = 0,
        total_beneficiaries: int = 0
    ):
        from app.models import (
            Shop,
            Inventory,
            Token,
            Transaction,
            Complaint,
            FraudAlert
        )

        now = datetime.utcnow()

        transactions = db.query(Transaction).all()

        active_fraud_alerts = db.query(FraudAlert).filter(
            FraudAlert.status.in_(["open", "investigating"])
        ).all()

        all_fraud_alerts = db.query(FraudAlert).all()

        active_tokens = db.query(Token).filter(
            Token.status.in_(["booked", "waiting", "called"])
        ).all()

        completed_tokens = db.query(Token).filter(
            Token.status.in_(["fulfilled", "collected"])
        ).all()

        pending_complaints = db.query(Complaint).filter(
            Complaint.status != "resolved"
        ).count()

        inventory = db.query(Inventory).all()

        # ---------------------------------------------------------
        # TRANSACTION METRICS
        # ---------------------------------------------------------

        transaction_count = len(transactions)

        biometric_verified_count = sum(
            1 for tx in transactions
            if tx.biometric_verified
        )

        biometric_rate = (
            biometric_verified_count / transaction_count * 100
            if transaction_count > 0
            else 0
        )

        # ---------------------------------------------------------
        # FULFILLMENT RATE
        # ---------------------------------------------------------

        total_claims = transaction_count + len(active_tokens)

        if total_claims > 0:
            fulfillment_rate = (
                transaction_count / total_claims
            ) * 100
        else:
            fulfillment_rate = 0

        fulfillment_rate = min(100, round(fulfillment_rate, 1))

        # ---------------------------------------------------------
        # FRAUD / LEAKAGE CONTROL
        # ---------------------------------------------------------

        # ---------------------------------------------------------
# FRAUD / LEAKAGE CONTROL
# ---------------------------------------------------------

        total_fraud_alerts = len(all_fraud_alerts)

        resolved_fraud_alerts = sum(
            1
            for alert in all_fraud_alerts
            if str(alert.status).lower() in [
                "resolved",
                "prevented"
            ]
        )

        if total_fraud_alerts > 0:
            leakage_reduction = (
                resolved_fraud_alerts / total_fraud_alerts
            ) * 100
        else:
            leakage_reduction = 0

        leakage_reduction = round(
            min(100, max(0, leakage_reduction)),
            1
)

        # ---------------------------------------------------------
        # PDS EFFICIENCY
        # ---------------------------------------------------------

        fraud_penalty = min(
            30,
            len(active_fraud_alerts) * 5
        )

        complaint_penalty = min(
            20,
            pending_complaints * 2
        )

        queue_penalty = min(
            20,
            len(active_tokens) * 0.5
        )

        if transaction_count > 0:
            efficiency = (
                biometric_rate * 0.35
                + fulfillment_rate * 0.35
                + leakage_reduction * 0.30
            )
        else:
            efficiency = 0

        efficiency -= fraud_penalty
        efficiency -= complaint_penalty
        efficiency -= queue_penalty

        efficiency = round(
            min(100, max(0, efficiency)),
            1
        )

        # ---------------------------------------------------------
        # QUEUE WAIT TIME
        # ---------------------------------------------------------

        wait_values = [
            float(token.estimated_wait_minutes)
            for token in active_tokens
            if token.estimated_wait_minutes is not None
        ]

        average_wait = (
            sum(wait_values) / len(wait_values)
            if wait_values
            else 0
        )

        average_wait = round(average_wait, 1)

        # ---------------------------------------------------------
        # DIGITAL TOKENS TODAY
        # ---------------------------------------------------------

        today_tokens = [
            token
            for token in db.query(Token).all()
            if token.created_at
            and token.created_at.date() == now.date()
        ]

        # ---------------------------------------------------------
        # GRAIN DISTRIBUTION
        # ---------------------------------------------------------

        total_grain_kg = 0

        for tx in transactions:
            try:
                items = json.loads(tx.items_json)

                if isinstance(items, dict):
                    for quantity in items.values():
                        try:
                            total_grain_kg += float(quantity)
                        except (TypeError, ValueError):
                            pass

            except (TypeError, ValueError, json.JSONDecodeError):
                continue

        total_grain_tonnes = round(
            total_grain_kg / 1000,
            2
        )

        # ---------------------------------------------------------
        # DISTRICT PERFORMANCE
        # ---------------------------------------------------------

        district_stats = defaultdict(
            lambda: {
                "transactions": 0,
                "fraud_alerts": 0,
                "complaints": 0,
                "wait_total": 0,
                "wait_count": 0
            }
        )

        shops = db.query(Shop).all()

        for shop in shops:
            district = shop.district or "Unknown"

            shop_transactions = [
                tx for tx in transactions
                if tx.shop_id == shop.id
            ]

            shop_alerts = [
                alert
                for alert in active_fraud_alerts
                if alert.shop_id == shop.id
            ]

            shop_complaints = db.query(Complaint).filter(
                Complaint.shop_id == shop.id,
                Complaint.status != "resolved"
            ).count()

            shop_tokens = [
                token
                for token in active_tokens
                if token.shop_id == shop.id
                and token.estimated_wait_minutes is not None
            ]

            district_stats[district]["transactions"] += len(
                shop_transactions
            )

            district_stats[district]["fraud_alerts"] += len(
                shop_alerts
            )

            district_stats[district]["complaints"] += (
                shop_complaints
            )

            for token in shop_tokens:
                district_stats[district]["wait_total"] += (
                    float(token.estimated_wait_minutes)
                )

                district_stats[district]["wait_count"] += 1

        district_performance = []

        for district, stats in district_stats.items():

            transactions_count = stats["transactions"]
            fraud_count = stats["fraud_alerts"]
            complaint_count = stats["complaints"]

            if stats["wait_count"] > 0:
                avg_wait = (
                    stats["wait_total"] /
                    stats["wait_count"]
                )
            else:
                avg_wait = 0

            if transactions_count > 0:
                district_fulfillment = 100 - min(
                    40,
                    (
                        (fraud_count * 10) +
                        (complaint_count * 5)
                    )
                )
            else:
                district_fulfillment = 0

            district_performance.append({
                "district": district,
                "fulfillment": f"{round(district_fulfillment, 1)}%",
                "avg_wait": f"{round(avg_wait, 1)} mins",
                "transactions": transactions_count,
                "fraud_alerts": fraud_count
            })

        district_performance.sort(
            key=lambda x: x["transactions"],
            reverse=True
        )

        # ---------------------------------------------------------
        # AI RECOMMENDATIONS
        # ---------------------------------------------------------

        recommendations = []

        if active_fraud_alerts:
            recommendations.append(
                f"{len(active_fraud_alerts)} active fraud anomaly "
                "alert(s) require officer investigation."
            )

        if pending_complaints:
            recommendations.append(
                f"{pending_complaints} unresolved grievance(s) "
                "should be prioritized for review."
            )

        if average_wait > 15:
            recommendations.append(
                f"Average active queue wait is {average_wait} minutes. "
                "Consider redistributing token slots to reduce congestion."
            )

        low_stock_count = sum(
            1
            for inv in inventory
            if (
                inv.stock_available is not None
                and inv.reorder_threshold is not None
                and inv.stock_available <= inv.reorder_threshold
            )
        )

        if low_stock_count:
            recommendations.append(
                f"{low_stock_count} inventory record(s) are at or "
                "below their reorder threshold."
            )

        if not recommendations:
            recommendations.append(
                "No critical network anomalies detected from current "
                "transaction, queue, inventory and fraud records."
            )

        # ---------------------------------------------------------
        # RETURN LIVE ANALYTICS
        # ---------------------------------------------------------

        return {
            "pds_efficiency_score": efficiency,

            "fulfillment_rate_percentage": fulfillment_rate,

            "estimated_leakage_reduction_pct": leakage_reduction,

            "average_queue_wait_time_mins": average_wait,

            "traditional_vs_digital_wait_reduction": (
                f"Current average active queue wait: "
                f"{average_wait} mins"
            ),

            "active_digital_tokens_today": len(today_tokens),

            "total_grain_distributed_tonnes": total_grain_tonnes,

            "top_performing_districts": district_performance[:5],

            "ai_key_recommendations": recommendations
        }