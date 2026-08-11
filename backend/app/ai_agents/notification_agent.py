class NotificationAgent:
    """
    AI Agent 4: Notification Agent
    Generates automated multi-channel (SMS / WhatsApp / Push) alerts for beneficiaries & dealers.
    """
    def generate_token_booked_notification(self, beneficiary_name: str, token_number: str, slot_time: str, shop_name: str):
        message = (
            f"Dear {beneficiary_name}, your AnnaSetu Digital Token {token_number} is CONFIRMED for slot {slot_time} "
            f"at FPS Shop '{shop_name}'. Please show your QR Code upon arrival. Help line: 1967."
        )
        return {
            "channel": "WhatsApp & SMS",
            "title": "Digital Token Booking Confirmed",
            "message": message,
            "status": "QUEUED_FOR_DISPATCH"
        }

    def generate_queue_turn_notification(self, beneficiary_name: str, token_number: str, queue_pos: int, est_mins: int):
        message = (
            f"ALERT: {beneficiary_name}, your turn is approaching! Token {token_number} is now Position #{queue_pos} in queue. "
            f"Estimated wait time: ~{est_mins} mins. Please head to counter."
        )
        return {
            "channel": "SMS & Push Notification",
            "title": "Your Queue Turn is Approaching",
            "message": message,
            "status": "QUEUED_FOR_DISPATCH"
        }

    def generate_stock_restocked_notification(self, shop_name: str, items_summary: str):
        message = (
            f"ANNOUNCEMENT: Fresh monthly stock ({items_summary}) has arrived at {shop_name}. "
            f"Book your smart token now via AnnaSetu app to avoid long queues!"
        )
        return {
            "channel": "Broadcast SMS",
            "title": "Monthly Ration Stock Arrived",
            "message": message,
            "status": "BROADCAST_READY"
        }
