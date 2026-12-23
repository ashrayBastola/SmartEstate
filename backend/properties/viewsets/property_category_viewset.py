from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from properties.models import PropertyCategory
from properties.serializers.property_category_serializer import PropertyCategorySerializer
from utils.pagination_helper import PaginationHelper


class PropertyCategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = PropertyCategory.objects.all()
    serializer_class = PropertyCategorySerializer
    permission_classes = [IsAuthenticated]
    pagination_class = PaginationHelper
    lookup_field = "slug"
