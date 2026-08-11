class GovernmentAdvisorAgent:

    def generate_recommendations(
        self,
        low_stock,
        complaints,
        fraud_alerts,
        active_tokens,
        forecast
    ):
        recommendations = []

        if low_stock > 0:
            recommendations.append(
                f"{low_stock} FPS shops require immediate stock replenishment."
            )

        if complaints > 0:
            recommendations.append(
                f"{complaints} complaints need immediate attention."
            )

        if fraud_alerts > 0:
            recommendations.append(
                f"{fraud_alerts} fraud alerts require investigation."
            )

        if active_tokens > 20:
            recommendations.append(
                "Queue congestion detected. Consider opening additional counters."
            )

        return recommendations