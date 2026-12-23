from drf_yasg.utils import swagger_auto_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from properties.models import SellerProfile
from properties.serializers.seller_profile_serializer import SellerProfileSerializer
from utils.permissions import IsSellerOrAdmin


class SellerProfileView(APIView):
    """GET returns the seller's profile and account type; PATCH updates them."""

    permission_classes = [IsAuthenticated, IsSellerOrAdmin]

    def _get_profile(self, user):
        profile, _ = SellerProfile.objects.get_or_create(user=user)
        return profile

    @swagger_auto_schema(responses={200: SellerProfileSerializer})
    def get(self, request):
        profile = self._get_profile(request.user)
        return Response(SellerProfileSerializer(profile, context={"request": request}).data)

    @swagger_auto_schema(request_body=SellerProfileSerializer, responses={200: SellerProfileSerializer})
    def patch(self, request):
        profile = self._get_profile(request.user)
        serializer = SellerProfileSerializer(
            profile,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
