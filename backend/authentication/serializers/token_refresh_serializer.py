from django.utils.crypto import constant_time_compare
from rest_framework_simplejwt.exceptions import AuthenticationFailed
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.utils import get_md5_hash_password

from authentication.models import User


class CustomTokenRefreshSerializer(TokenRefreshSerializer):
    """Refuses to refresh if the user is inactive or changed their password since the token was issued."""

    def validate(self, attrs):
        token = self.token_class(attrs["refresh"])
        user = User.objects.filter(pk=token.get(api_settings.USER_ID_CLAIM), is_active=True).first()
        claim = token.get(api_settings.REVOKE_TOKEN_CLAIM, "")
        if not user or not constant_time_compare(claim, get_md5_hash_password(user.password)):
            raise AuthenticationFailed("Session expired. Sign in again.")
        return super().validate(attrs)
