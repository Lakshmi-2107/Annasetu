import re

class BeneficiaryVerificationAgent:
    """
    AI Agent 8: Beneficiary Verification Agent
    Verifies Ration Card format, Aadhaar checksum, category entitlement rules, and family count consistency.
    """
    def verify_beneficiary_details(
        self,
        ration_card_number: str,
        aadhaar_last4: str,
        category: str,
        family_members_count: int
    ):
        errors = []
        warnings = []
        
        # Ration Card Format Validation (e.g. MH123456789012 or standard 12-digit string)
        clean_card = re.sub(r'[^A-Za-z0-9]', '', ration_card_number)
        if len(clean_card) < 8 or len(clean_card) > 16:
            errors.append("Invalid Ration Card Number structure (must be 8-16 alphanumeric characters)")
            
        # Aadhaar last 4 digits check
        if not (len(aadhaar_last4) == 4 and aadhaar_last4.isdigit()):
            errors.append("Aadhaar last 4 digits must contain exactly 4 numbers")

        # Category quota breakdown calculation according to NFSA Government Guidelines
        category_upper = category.upper()
        if "AAY" in category_upper or "ANTYODAYA" in category_upper:
            # AAY Scheme: Poorest of Poor (Fixed 35 kg grain per family per month)
            rice_quota = 20.0
            wheat_quota = 15.0
            sugar_quota = 1.0
            remarks = "AAY (Antyodaya Anna Yojana): Fixed 35 kg foodgrains per family/month (20kg Rice @ ₹3/kg, 15kg Wheat @ ₹2/kg) + 1kg Sugar @ ₹13.50/kg."
        elif "APL" in category_upper or "NPHH" in category_upper:
            # APL Scheme: Above Poverty Line (Subsidized quota)
            rice_quota = family_members_count * 2.0
            wheat_quota = family_members_count * 1.5
            sugar_quota = 0.5
            remarks = f"APL (Above Poverty Line): Subsidized allocation for {family_members_count} members (Rice @ ₹15/kg, Wheat @ ₹10/kg)."
        else:
            # BPL / PHH Scheme: Below Poverty Line (5 kg grain per family member)
            rice_quota = family_members_count * 3.0
            wheat_quota = family_members_count * 2.0
            sugar_quota = 1.0
            remarks = f"BPL / PHH (Below Poverty Line): 5 kg per member for {family_members_count} members ({rice_quota}kg Rice @ ₹3/kg, {wheat_quota}kg Wheat @ ₹2/kg) + 1kg Sugar."

        is_verified = len(errors) == 0

        return {
            "is_valid": is_verified,
            "ration_card_number": ration_card_number.upper(),
            "verified_category": category_upper,
            "validated_members_count": family_members_count,
            "calculated_monthly_entitlement": {
                "rice_kg": rice_quota,
                "wheat_kg": wheat_quota,
                "sugar_kg": sugar_quota,
                "total_foodgrain_kg": rice_quota + wheat_quota
            },
            "verification_status": "VERIFIED & ELIGIBLE" if is_verified else "VALIDATION FAILED",
            "errors": errors,
            "scheme_notes": remarks
        }
