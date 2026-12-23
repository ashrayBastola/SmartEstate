from drf_yasg import openapi
from drf_yasg.utils import swagger_auto_schema
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from properties.models import Property, PropertyImage
from properties.serializers.property_serializer import (
    PropertyAvailabilitySerializer,
    PropertyImageSerializer,
    PropertyImageUploadSerializer,
    PropertySerializer,
)
from utils.cloudinary_helper import (
    CloudinaryError,
    delete_image_from_cloudinary,
    upload_image_to_cloudinary,
)
from utils.pagination_helper import PaginationHelper
from utils.permissions import IsSellerOrAdmin


class PropertyViewSet(viewsets.ModelViewSet):
    """Seller/Admin CRUD for property listings, availability updates, and Cloudinary images."""

    queryset = Property.objects.select_related("seller", "category").prefetch_related("images")
    serializer_class = PropertySerializer
    pagination_class = PaginationHelper
    lookup_field = "slug"

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsSellerOrAdmin()]

    def get_queryset(self):
        base = self.queryset
        if getattr(self, "swagger_fake_view", False):
            return base.none()
        user = self.request.user
        if not user.is_authenticated:
            return base.none()
        if user.role == "ADMIN":
            return base
        if user.role == "SELLER":
            return base.filter(seller=user)
        return base.filter(is_published=True, is_available=True)

    def perform_create(self, serializer):
        serializer.save(seller=self.request.user)

    def perform_destroy(self, instance):
        for img in instance.images.all():
            delete_image_from_cloudinary(img.public_id)
        instance.delete()

    @swagger_auto_schema(
        methods=["patch", "post"],
        request_body=PropertyAvailabilitySerializer,
        responses={200: PropertySerializer},
    )
    @action(detail=True, methods=["patch", "post"], url_path="availability")
    def availability(self, request, slug=None):
        prop = self.get_object()
        serializer = PropertyAvailabilitySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        prop.availability_status = serializer.validated_data["availability_status"]
        prop.save(update_fields=["availability_status", "is_available", "updated_at"])
        return Response(PropertySerializer(prop, context={"request": request}).data)

    @swagger_auto_schema(
        request_body=PropertyImageUploadSerializer,
        responses={201: PropertyImageSerializer},
    )
    @action(
        detail=True,
        methods=["post"],
        url_path="images",
        parser_classes=[MultiPartParser, FormParser, JSONParser],
    )
    def upload_image(self, request, slug=None):
        prop = self.get_object()
        serializer = PropertyImageUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        image_file = serializer.validated_data.get("image")
        image_url = serializer.validated_data.get("image_url", "")
        public_id = serializer.validated_data.get("public_id", "")

        if image_file is not None:
            try:
                uploaded = upload_image_to_cloudinary(image_file)
            except CloudinaryError as exc:
                return Response({"detail": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
            image_url = uploaded["secure_url"]
            public_id = uploaded["public_id"]

        is_primary = serializer.validated_data.get("is_primary", False)
        if not prop.images.exists():
            is_primary = True

        img = PropertyImage.objects.create(
            property=prop,
            image_url=image_url,
            public_id=public_id,
            is_primary=is_primary,
            caption=serializer.validated_data.get("caption", ""),
        )
        return Response(PropertyImageSerializer(img).data, status=status.HTTP_201_CREATED)

    @swagger_auto_schema(responses={204: "Image deleted", 404: openapi.Schema(type=openapi.TYPE_OBJECT)})
    @action(detail=True, methods=["delete"], url_path=r"images/(?P<image_id>[^/.]+)")
    def remove_image(self, request, slug=None, image_id=None):
        prop = self.get_object()
        img = prop.images.filter(pk=image_id).first()
        if not img:
            return Response({"detail": "Image not found."}, status=status.HTTP_404_NOT_FOUND)
        delete_image_from_cloudinary(img.public_id)
        was_primary = img.is_primary
        img.delete()
        if was_primary:
            next_img = PropertyImage.objects.filter(property=prop).first()
            if next_img:
                next_img.is_primary = True
                next_img.save(update_fields=["is_primary", "updated_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)
