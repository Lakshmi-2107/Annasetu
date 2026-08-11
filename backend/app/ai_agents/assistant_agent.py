class AIAssistantAgent:
    """
    AI Agent 5: AI Assistant Agent ("AnnaMitra")
    Interactive multilingual GovTech chatbot providing instant guidance on entitlements, token status, and grievances.
    Supports English, Hindi, and Kannada.
    """
    def respond_to_query(self, message: str, language: str = "English", user_context: dict = None):
        msg_lower = message.lower()
        
        # Multilingual greetings / entitlement checks
        if any(w in msg_lower for w in ["quota", "entitlement", "kitni", "kitna", "ration", "rice", "wheat", "ಪಡಿತರ", "ಅಕ್ಕಿ"]):
            if language == "Kannada":
                reply = "ನಮಸ್ಕಾರ! NFSA ಯೋಜನೆಯಡಿ ನಿಮ್ಮ ಕಾರ್ಡ್‌ಗೆ ಪ್ರತಿ ವ್ಯಕ್ತಿಗೆ 5 ಕೆಜಿ ಅಕ್ಕಿ (₹3/ಕೆಜಿ) ಮತ್ತು 5 ಕೆಜಿ ಗೋಧಿ (₹2/ಕೆಜಿ) ಅರ್ಹತೆಯಿದೆ. ನಿಮ್ಮ ಡಿಜಿಟಲ್ ಟೋಕನ್ ಅನ್ನು ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ಬುಕ್ ಮಾಡಿ."
            elif language == "Hindi":
                reply = "नमस्ते! NFSA योजना के तहत आपके कार्ड पर प्रति व्यक्ति 5 किग्रा चावल (₹3/किग्रा) और 5 किग्रा गेहूं (₹2/किग्रा) का अधिकार है। आप अपना डिजिटल टोकन डैशबोर्ड से बुक कर सकते हैं।"
            else:
                reply = "Hello! Under NFSA, your family category entitles you to 5kg Rice (₹3/kg), 5kg Wheat (₹2/kg), 1kg Sugar (₹13.50/kg) per registered member per month. Check your active quota meter on your dashboard."
            suggested_actions = ["Book Token Now", "View Active Quota", "Track Last Transaction"]
            
        elif any(w in msg_lower for w in ["queue", "wait", "time", "token", "bheed", "line", "ಕ್ಯೂ", "ಟೋಕನ್"]):
            if language == "Kannada":
                reply = "ಲೈವ್ ಕ್ಯೂ ಮಾಹಿತಿ: ನಿಮ್ಮ ಹತ್ತಿರದ ನ್ಯಾಯಬೆಲೆ ಅಂಗಡಿಯಲ್ಲಿ ಪ್ರಸ್ತುತ 4 ಜನರು ಸರದಿಯಲ್ಲಿದ್ದಾರೆ. ಅಂದಾಜು ಕಾಯುವ ಸಮಯ 15 ನಿಮಿಷಗಳು. ಕಾಯುವುದನ್ನು ತಪ್ಪಿಸಲು ಈಗಲೇ ಡಿಜಿಟಲ್ ಟೋಕನ್ ಬುಕ್ ಮಾಡಿ."
            elif language == "Hindi":
                reply = "लाइव टोकन स्थिति: वर्तमान में आपकी निकटतम FPS दुकान पर कतार में 4 लोग हैं। अनुमानित प्रतीक्षा समय 15 मिनट है। भीड़ से बचने के लिए अभी डिजिटल टोकन स्लॉट बुक करें।"
            else:
                reply = "Live Queue Update: Your assigned FPS shop currently has 4 active tokens waiting. Estimated wait time is ~15 minutes. We recommend booking a 10:30 AM slot."
            suggested_actions = ["Book Priority Slot", "Show My QR Code", "Change Preferred Time"]
            
        elif any(w in msg_lower for w in ["complaint", "grievance", "fraud", "shikayat", "dealer", "ದೂರು"]):
            if language == "Kannada":
                reply = "ನ್ಯಾಯಬೆಲೆ ಅಂಗಡಿ ಮಾಲೀಕರು ಕಡಿಮೆ ರೇಷನ್ ನೀಡಿದರೆ ಅಥವಾ ಹೆಚ್ಚು ಹಣ ಕೇಳಿದರೆ, ನೀವು 'ದೂರು (Grievance)' ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತಕ್ಷಣವೇ AI ದೂರು ಸಲ್ಲಿಸಬಹುದು. ನಮ್ಮ ವ್ಯವಸ್ಥೆಯು 24 ಗಂಟೆಗಳಲ್ಲಿ ಜಿಲ್ಲಾ ಪೂರೈಕೆ ಅಧಿಕಾರಿಗೆ ನೀಡುತ್ತದೆ."
            elif language == "Hindi":
                reply = "यदि डीलर कम राशन दे रहा है या अधिक पैसे मांग रहा है, तो आप 'शिकायत (Grievance)' अनुभाग में तुरंत AI शिकायत दर्ज करा सकते हैं। हमारी प्रणाली 24 घंटे में जिला आपूर्ति अधिकारी को अलर्ट भेजेगी।"
            else:
                reply = "If you face any issue such as under-weighing, overcharging, or rude behavior, file a complaint instantly under the Grievance tab. Our AI Grievance Agent automatically tags urgency and routes it to the District Supply Officer."
            suggested_actions = ["File New Grievance", "Track Complaint Status", "Call Helpline 1967"]
            
        else:
            if language == "Kannada":
                reply = "ನಾನು ಅನ್ನಮಿತ್ರ (AnnaMitra) - ನಿಮ್ಮ ಪಡಿತರ ಸಹಾಯ AI. ನಿಮ್ಮ ತಿಂಗಳ ಪಡಿತರ ಕೋಟಾ, ಟೋಕನ್ ಬುಕಿಂಗ್, ಅಂಗಡಿ ಸಮಯ ಅಥವಾ ದೂರುಗಳ ಬಗ್ಗೆ ನನ್ನನ್ನು ಕೇಳಬಹುದು."
            elif language == "Hindi":
                reply = "मैं अन्नामित्रा (AnnaMitra) हूँ - आपकी राशन सहायता एआई। आप मुझसे अपने राशन कोटा, टोकन बुकिंग, दुकान के खुलने के समय या शिकायत के बारे में पूछ सकते हैं।"
            else:
                reply = "I am AnnaMitra, your official AI Ration Assistant. You can ask me about your monthly ration quota, smart QR token booking, shop timings, or filing a grievance."
            suggested_actions = ["What is my monthly quota?", "How to book a token?", "Report an issue"]

        return {
            "reply": reply,
            "language": language,
            "suggested_actions": suggested_actions,
            "agent": "AnnaMitra v2.4 (GovTech Intelligence)"
        }
