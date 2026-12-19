from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from authentication.models import User
from authentication.serializers.auth_serializer import AdminUserSerializer
from utils.pagination_helper import PaginationHelper
from utils.permissions import IsAdminRole


class AdminUserViewSet(viewsets.ModelViewSet):
    """Admin viewset for listing and managing SmartEstate user accounts."""

    queryset = User.objects.all().order_by("-date_joined")
    serializer_class = AdminUserSerializer
    permission_classes = [IsAuthenticated, IsAdminRole]
    pagination_class = PaginationHelper
    http_method_names = ["get", "patch", "delete", "head", "options"]
