from fastapi import APIRouter, Depends
from app.schemas import (
    QueueSlotRecommendationRequest, DemandForecastRequest,
    FraudCheckRequest, ChatbotRequest, GrievanceAIProcessRequest
)

from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Beneficiary
from app.ai_agents.queue_agent import QueueSchedulingAgent
from app.ai_agents.inventory_agent import InventoryDemandForecastingAgent
from app.ai_agents.fraud_agent import FraudDetectionAgent
from app.ai_agents.notification_agent import NotificationAgent
from app.ai_agents.assistant_agent import AIAssistantAgent
from app.ai_agents.analytics_agent import AnalyticsInsightsAgent
from app.ai_agents.grievance_agent import GrievanceResolutionAgent
from app.ai_agents.verification_agent import BeneficiaryVerificationAgent

router = APIRouter(prefix="/api/ai", tags=["AI Agents Hub"])

@router.post("/queue-recommendation")
def get_queue_recommendation(req: QueueSlotRecommendationRequest):
    agent = QueueSchedulingAgent()
    return agent.compute_optimal_slot(
        current_queue_length=6,
        est_mins_per_person=4.5,
        is_priority=req.is_priority
    )
@router.post("/demand-forecast")
def get_demand_forecast(
    req: DemandForecastRequest,
    db: Session = Depends(get_db)
):
    agent = InventoryDemandForecastingAgent()

    total_registered = db.query(Beneficiary).count()

    return agent.forecast_shop_demand(
        total_registered_beneficiaries=total_registered
    )

@router.post("/fraud-risk-analysis")
def analyze_fraud_risk(req: FraudCheckRequest):
    agent = FraudDetectionAgent()
    return agent.analyze_transaction_risk(
        biometric_score=req.biometric_match_score,
        previous_claim_days_ago=28,
        requested_qty_kg=req.quantity_requested_kg,
        allowed_quota_kg=25.0
    )

@router.post("/chat")
def chat_with_annamitra(req: ChatbotRequest):
    agent = AIAssistantAgent()
    return agent.respond_to_query(message=req.message, language=req.language)

@router.get("/system-insights")
def get_system_insights():
    agent = AnalyticsInsightsAgent()
    return agent.generate_system_analytics()

@router.post("/analyze-grievance")
def analyze_grievance(req: GrievanceAIProcessRequest):
    agent = GrievanceResolutionAgent()
    return agent.process_complaint(title=req.complaint_title, description=req.complaint_description)

@router.get("/verify-beneficiary/{ration_card_number}")
def verify_beneficiary(ration_card_number: str, category: str = "BPL", members: int = 4):
    agent = BeneficiaryVerificationAgent()
    return agent.verify_beneficiary_details(
        ration_card_number=ration_card_number,
        aadhaar_last4="8812",
        category=category,
        family_members_count=members
    )
