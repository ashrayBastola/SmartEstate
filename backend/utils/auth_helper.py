from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from authentication.models import User
from authentication.serializers.user_serializer import UserSerializer

CODE_MESSAGE = "If the account is eligible, a code has been issued."


def find_user(request):
    """Active user matching the email in the request body, or None."""
    email = str(request.data.get("email", "")).strip().lower()
    return User.objects.filter(email=email, is_active=True).first()


def fail(message, status=400, **extra):
    return Response({"detail": message, **extra}, status=status)


def build_session(user):
    """Fresh access + refresh tokens and the user's public data."""
    refresh = RefreshToken.for_user(user)
    return {"access": str(refresh.access_token), "refresh": str(refresh), "user": UserSerializer(user).data}
