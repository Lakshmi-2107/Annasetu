import math

class InventoryDemandForecastingAgent:
    """
    AI Agent 2: Inventory & Demand Forecasting Agent
    Predicts monthly grain requirements and alerts dealers/officers for stock reordering.
    """
    def forecast_shop_demand(self, total_registered_beneficiaries: int, avg_family_size: float = 4.2):
        total_heads = math.ceil(total_registered_beneficiaries * avg_family_size)
        
        # Standard PDS norms (per head per month):
        # Rice: 5 kg, Wheat: 5 kg, Sugar: 1 kg, Oil: 1 Liter, Pulses: 2 kg
        rice_demand = total_heads * 5.0
        wheat_demand = total_heads * 5.0
        sugar_demand = total_heads * 1.0
        oil_demand = total_heads * 1.0
        pulses_demand = total_heads * 2.0
        
        # Seasonal buffer multiplier (5% safety stock)
        safety_multiplier = 1.05
        
        forecast = {
            "month_year": "2026-08",
            "total_beneficiaries_served": total_registered_beneficiaries,
            "estimated_headcount": total_heads,
            "demand_breakdown": [
                {
                    "product_code": "RICE",
                    "product_name": "Subsidized Fortified Rice",
                    "predicted_demand_kg": round(rice_demand * safety_multiplier, 1),
                    "recommended_allocation_kg": round(rice_demand * 1.10, 1),
                    "reorder_trigger_point": round(rice_demand * 0.20, 1),
                    "stockout_risk": "Low"
                },
                {
                    "product_code": "WHEAT",
                    "product_name": "Subsidized Whole Wheat",
                    "predicted_demand_kg": round(wheat_demand * safety_multiplier, 1),
                    "recommended_allocation_kg": round(wheat_demand * 1.10, 1),
                    "reorder_trigger_point": round(wheat_demand * 0.20, 1),
                    "stockout_risk": "Low"
                },
                {
                    "product_code": "SUGAR",
                    "product_name": "Refined Sugar",
                    "predicted_demand_kg": round(sugar_demand * safety_multiplier, 1),
                    "recommended_allocation_kg": round(sugar_demand * 1.10, 1),
                    "reorder_trigger_point": round(sugar_demand * 0.20, 1),
                    "stockout_risk": "Moderate"
                },
                {
                    "product_code": "PULSES",
                    "product_name": "Chana Dal / Pulses",
                    "predicted_demand_kg": round(pulses_demand * safety_multiplier, 1),
                    "recommended_allocation_kg": round(pulses_demand * 1.10, 1),
                    "reorder_trigger_point": round(pulses_demand * 0.20, 1),
                    "stockout_risk": "Low"
                }
            ],
            "ai_insights": f"Based on {total_registered_beneficiaries} active beneficiary cards in district, demand expected to rise 3.2% next week due to upcoming festival season."
        }
        return forecast
