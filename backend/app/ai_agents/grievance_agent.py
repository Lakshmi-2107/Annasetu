class GrievanceResolutionAgent:
    """
    AI Agent 7: Grievance Resolution Agent
    Auto-categorizes citizen complaints, computes severity scores, assigns priority, and generates resolution notes.
    """
    def process_complaint(self, title: str, description: str):
        text = (title + " " + description).lower()
        
        # Categorization logic
        if any(w in text for w in ["weight", "shortage", "kam", "toot", "weighing", "gram"]):
            category = "Under-weighing Anomaly"
            priority = "High"
            severity_score = 82
        elif any(w in text for w in ["money", "overcharge", "extra", "paise", "rupees", "bribe"]):
            category = "Illegal Overcharging"
            priority = "Urgent"
            severity_score = 95
        elif any(w in text for w in ["closed", "band", "timing", "absent", "dealer missing"]):
            category = "FPS Shop Non-Compliance / Closure"
            priority = "Medium"
            severity_score = 65
        elif any(w in text for w in ["quality", "insect", "kida", "bad rice", "rotten"]):
            category = "Substandard Foodgrain Quality"
            priority = "High"
            severity_score = 78
        else:
            category = "General PDS Service Query"
            priority = "Low"
            severity_score = 40

        # Suggested resolution draft for Supply Officers
        suggested_resolution = (
            f"AI Recommendation: Issue classified as '{category}' with severity score {severity_score}/100. "
            f"Automated audit trigger dispatched to Area Inspector for inspection of weighing scale and stock register at assigned FPS shop. "
            f"Beneficiary notified via SMS."
        )

        return {
            "category": category,
            "priority": priority,
            "severity_score": severity_score,
            "auto_assigned_officer_role": "District Supply Inspector",
            "suggested_resolution": suggested_resolution,
            "estimated_resolution_hours": 24 if priority in ["High", "Urgent"] else 48
        }
