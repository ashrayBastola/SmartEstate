from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core import signing
from django.core.exceptions import ValidationError
from django.db import IntegrityError
from drf_yasg import openapi
from drf_yasg.utils import swagger_auto_schema
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from authentication.models import OTP, User
from authentication.serializers.auth_serializer import (
    LoginSerializer,
    LogoutSerializer,
    ResendOTPSerializer,
    ResetPasswordSerializer,
    VerifyOTPSerializer,
)
from authentication.serializers.register_serializer import RegisterSerializer
from utils import otp
from utils.auth_helper import CODE_MESSAGE, build_session, fail, find_user
from utils.public_api_view import PublicAPIView


class HealthCheckView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    @swagger_auto_schema(responses={200: openapi.Schema(type=openapi.TYPE_OBJECT)})
    def get(self, request):
        return Response({"status": "ok", "message": "SmartEstate backend is running"})


class RegisterView(PublicAPIView):
    @swagger_auto_schema(
        request_body=RegisterSerializer,
        responses={201: openapi.Schema(type=openapi.TYPE_OBJECT)},
    )
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            user = User.objects.create_user(**serializer.validated_data)
        except IntegrityError:
            return fail("An account with this email already exists.")
        otp.issue(user, OTP.VERIFY)
        return Response({"detail": CODE_MESSAGE, "email": user.email}, status=201)


class ResendOTPView(PublicAPIView):
    """Also starts "forgot password" (purpose=RESET)."""

    @swagger_auto_schema(
        request_body=ResendOTPSerializer,
        responses={200: openapi.Schema(type=openapi.TYPE_OBJECT)},
    )
    def post(self, request):
        user, purpose = find_user(request), request.data.get("purpose")
        if purpose not in (OTP.VERIFY, OTP.RESET):
            return fail("Invalid purpose.")
        if user and not (purpose == OTP.VERIFY and user.is_verified):
            otp.issue(user, purpose)
        return Response({"detail": CODE_MESSAGE})


class VerifyOTPView(PublicAPIView):
    @swagger_auto_schema(
        request_body=VerifyOTPSerializer,
        responses={200: openapi.Schema(type=openapi.TYPE_OBJECT)},
    )
    def post(self, request):
        user, purpose = find_user(request), request.data.get("purpose")
        code = str(request.data.get("code", ""))
        if purpose not in (OTP.VERIFY, OTP.RESET) or not user or not otp.consume(user, purpose, code):
            return fail("Invalid or expired code. Request a new one.")
        if purpose == OTP.RESET:
            token = signing.dumps([user.pk, user.password], salt="reset", compress=True)
            return Response({"reset_token": token})
        user.is_verified = True
        user.save(update_fields=["is_verified", "updated_at"])
        return Response(build_session(user))


class LoginView(PublicAPIView):
    @swagger_auto_schema(
        request_body=LoginSerializer,
        responses={200: openapi.Schema(type=openapi.TYPE_OBJECT)},
    )
    def post(self, request):
        user = authenticate(email=str(request.data.get("email", "")), password=request.data.get("password"))
        if not user:
            return fail("Incorrect email or password.", 401)
        if not user.is_verified:
            return fail("Verify your email first.", 403, code="unverified")
        return Response(build_session(user))


class ResetPasswordView(PublicAPIView):
    @swagger_auto_schema(
        request_body=ResetPasswordSerializer,
        responses={200: openapi.Schema(type=openapi.TYPE_OBJECT)},
    )
    def post(self, request):
        try:
            pk, old_hash = signing.loads(str(request.data.get("reset_token", "")), salt="reset", max_age=600)
            user = User.objects.get(pk=pk, password=old_hash, is_active=True)
        except (signing.BadSignature, User.DoesNotExist):
            return fail("Reset session expired. Start again.")
        password = str(request.data.get("password", ""))
        if password != request.data.get("confirm_password"):
            return fail("Passwords do not match.")
        try:
            validate_password(password, user)
        except ValidationError as e:
            return fail(" ".join(e.messages))
        user.set_password(password)
        user.is_verified = True
        user.save()
        return Response({"detail": "Password reset. You can sign in now."})


class LogoutView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    @swagger_auto_schema(
        request_body=LogoutSerializer,
        responses={204: "Logged out"},
    )
    def post(self, request):
        try:
            RefreshToken(str(request.data.get("refresh", ""))).blacklist()
        except TokenError:
            pass
        return Response(status=204)
