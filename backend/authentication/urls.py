from django.urls import include, path
from rest_framework.routers import DefaultRouter

from authentication.models import Role
from authentication.views import (
    HealthCheckView,
    LoginView,
    LogoutView,
    RegisterView,
    ResendOTPView,
    ResetPasswordView,
    VerifyOTPView,
)
from authentication.viewsets.admin_user_viewset import AdminUserViewSet
from authentication.viewsets.current_user_viewset import CurrentUserView
from authentication.viewsets.password_change_viewset import ChangePasswordView
from authentication.viewsets.role_dashboard_viewset import RoleDashboardView
from authentication.viewsets.token_refresh_viewset import RefreshView

router = DefaultRouter()
router.register(r"auth/users", AdminUserViewSet, basename="admin-users")

urlpatterns = [
    path("health/", HealthCheckView.as_view(), name="health-check"),
    path("auth/register/", RegisterView.as_view(), name="register"),
    path("auth/verify-otp/", VerifyOTPView.as_view(), name="verify-otp"),
    path("auth/resend-otp/", ResendOTPView.as_view(), name="resend-otp"),  # also starts "forgot password" (purpose=RESET)
    path("auth/login/", LoginView.as_view(), name="login"),
    path("auth/refresh/", RefreshView.as_view(), name="token-refresh"),
    path("auth/logout/", LogoutView.as_view(), name="logout"),
    path("auth/reset-password/", ResetPasswordView.as_view(), name="reset-password"),
    path("auth/me/", CurrentUserView.as_view(), name="current-user"),
    path("profile/change-password/", ChangePasswordView.as_view(), name="change-password"),
    *[
        path(f"dashboard/{r.lower()}/", RoleDashboardView.as_view(role=r), name=f"dashboard-{r.lower()}")
        for r in Role.values
    ],
    path("", include(router.urls)),
]
