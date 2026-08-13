class FraudDetectionAgent:
    """
    AI Agent 3: PDS Anomaly Detection Agent

    Detects anomalies that normal transaction validation may not catch:
    - FPS stock divergence
    - Unusual distribution volume
    - Unusual transaction concentration
    - Suspicious beneficiary transaction patterns
    """

    def analyze_shop_anomalies(
        self,
        db,
        shop_id: int,
        current_stock_kg: float,
        expected_stock_kg: float,
        distributed_kg: float,
        transaction_count: int,
        beneficiary_count: int
    ):
        anomalies = []
        risk_score = 0

        # ---------------------------------------------------------
        # 1. STOCK DIVERGENCE
        # ---------------------------------------------------------

        stock_difference = abs(
            current_stock_kg - expected_stock_kg
        )

        if expected_stock_kg > 0:
            stock_difference_pct = (
                stock_difference / expected_stock_kg
            ) * 100
        else:
            stock_difference_pct = 0

        if stock_difference_pct >= 20:
            risk_score += 50

            anomalies.append(
                f"Stock divergence detected: recorded stock "
                f"{current_stock_kg:.2f} kg differs from expected "
                f"stock {expected_stock_kg:.2f} kg by "
                f"{stock_difference:.2f} kg "
                f"({stock_difference_pct:.1f}%)."
            )

        elif stock_difference_pct >= 10:
            risk_score += 30

            anomalies.append(
                f"Moderate stock divergence detected: "
                f"{stock_difference:.2f} kg difference "
                f"({stock_difference_pct:.1f}%)."
            )

        # ---------------------------------------------------------
        # 2. UNUSUAL DISTRIBUTION VOLUME
        # ---------------------------------------------------------

        if beneficiary_count > 0:
            average_distribution_per_beneficiary = (
                distributed_kg / beneficiary_count
            )
        else:
            average_distribution_per_beneficiary = 0

        if average_distribution_per_beneficiary > 50:
            risk_score += 25

            anomalies.append(
                f"Unusually high distribution volume: "
                f"{average_distribution_per_beneficiary:.2f} kg "
                f"per beneficiary."
            )

        # ---------------------------------------------------------
        # 3. TRANSACTION CONCENTRATION
        # ---------------------------------------------------------

        if transaction_count > 0 and beneficiary_count > 0:

            transactions_per_beneficiary = (
                transaction_count / beneficiary_count
            )

            if transactions_per_beneficiary > 2:
                risk_score += 25

                anomalies.append(
                    f"Unusual transaction concentration: "
                    f"{transactions_per_beneficiary:.2f} transactions "
                    f"per beneficiary."
                )

        # ---------------------------------------------------------
        # FINAL RISK
        # ---------------------------------------------------------

        risk_score = min(risk_score, 100)

        if risk_score >= 70:
            risk_level = "CRITICAL ANOMALY"
            recommended_action = "FREEZE_AND_AUDIT"

        elif risk_score >= 40:
            risk_level = "HIGH ANOMALY"
            recommended_action = "OFFICER_REVIEW"

        elif risk_score >= 20:
            risk_level = "MODERATE ANOMALY"
            recommended_action = "MONITOR"

        else:
            risk_level = "NORMAL"
            recommended_action = "NO_ACTION"

        return {
            "shop_id": shop_id,
            "risk_score": risk_score,
            "risk_level": risk_level,
            "recommended_action": recommended_action,
            "anomalies": anomalies
            if anomalies
            else ["No significant anomaly detected"],
            "stock_difference_kg": round(
                stock_difference,
                2
            ),
            "stock_difference_percentage": round(
                stock_difference_pct,
                2
            ),
            "average_distribution_per_beneficiary": round(
                average_distribution_per_beneficiary,
                2
            ),
            "transaction_count": transaction_count,
            "beneficiary_count": beneficiary_count
        }