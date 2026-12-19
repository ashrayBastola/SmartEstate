from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from drf_yasg import openapi
from drf_yasg.utils import swagger_auto_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from authentication.serializers.auth_serializer import ChangePasswordSerializer
from utils.auth_helper import build_session, fail


class ChangePasswordView(APIView):
    """Change password while signed in. Old tokens stop working, so a fresh session is returned."""

    permission_classes = [IsAuthenticated]

    @swagger_auto_schema(
        request_body=ChangePasswordSerializer,
        responses={200: openapi.Schema(type=openapi.TYPE_OBJECT)},
    )
    def post(self, request):
        user = request.user
        if not user.check_password(str(request.data.get("current_password", ""))):
            return fail("Current password is incorrect.")
        password = str(request.data.get("password", ""))
        if password != request.data.get("confirm_password"):
            return fail("Passwords do not match.")
        if user.check_password(password):
            return fail("Choose a password different from your current one.")
        try:
            validate_password(password, user)
        except ValidationError as e:
            return fail(" ".join(e.messages))
        user.set_password(password)
        user.save()
        return Response(build_session(user))
