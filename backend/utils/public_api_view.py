from rest_framework.permissions import AllowAny
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView


class PublicAPIView(APIView):
    """Base for endpoints that need no login: no authentication, open to anyone, throttled per IP."""
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [AnonRateThrottle]
