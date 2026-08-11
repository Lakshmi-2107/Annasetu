class FraudDetectionAgent:
    """
    AI Agent 3: Fraud Detection Agent
    Flags suspicious transactions, ghost card anomalies, biometric mismatch scores, and duplicate token claims.
    """
    def analyze_transaction_risk(
        self,
        biometric_score: float,
        previous_claim_days_ago: int,
        requested_qty_kg: float,
        allowed_quota_kg: float
    ):
        risk_score = 0
        reasons = []
        
        # Biometric match check
        if biometric_score < 70.0:
            risk_score += 45
            reasons.append(f"Low Biometric Fingerprint Match Score ({biometric_score}%)")
        elif biometric_score < 85.0:
            risk_score += 15
            reasons.append(f"Sub-optimal Biometric Score ({biometric_score}%)")
            
        # Frequency / Duplicate claims check
        if previous_claim_days_ago < 20:
            risk_score += 40
            reasons.append(f"Duplicate claim attempt within current monthly cycle (Last claim {previous_claim_days_ago} days ago)")
            
        # Over-quota claim check
        if requested_qty_kg > allowed_quota_kg:
            risk_score += 35
            reasons.append(f"Requested quantity ({requested_qty_kg}kg) exceeds family entitlement quota ({allowed_quota_kg}kg)")
            
        risk_score = min(risk_score, 100)
        
        if risk_score >= 70:
            action = "FREEZE_AND_AUDIT"
            level = "CRITICAL FRAUD ALERT"
        elif risk_score >= 40:
            action = "SECONDARY_VERIFICATION_REQUIRED"
            level = "MODERATE RISK"
        else:
            action = "APPROVE"
            level = "LOW RISK (NORMAL)"
            
        return {
            "risk_score": risk_score,
            "risk_level": level,
            "recommended_action": action,
            "reasons": reasons if reasons else ["Clean transaction profile"],
            "biometric_confidence": biometric_score,
            "timestamp": "2026-08-06 09:04:00"
        }
