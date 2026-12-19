from rest_framework.permissions import BasePermission, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView


class HasRole(BasePermission):
    """Allows only users whose role matches the `role` set on the view."""

    def has_permission(self, request, view):
        return request.user.role == view.role


class RoleDashboardView(APIView):
    """One view reused for every role: RoleDashboardView.as_view(role="BUYER")."""
    permission_classes = [IsAuthenticated, HasRole]
    role = None

    def get(self, request):
        return Response({"role": self.role, "name": request.user.full_name})
