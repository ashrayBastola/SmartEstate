from rest_framework_simplejwt.views import TokenRefreshView

from authentication.serializers.token_refresh_serializer import CustomTokenRefreshSerializer


class RefreshView(TokenRefreshView):
    serializer_class = CustomTokenRefreshSerializer
