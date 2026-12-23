from django.urls import include, path
from rest_framework.routers import DefaultRouter

from properties.viewsets.property_category_viewset import PropertyCategoryViewSet
from properties.viewsets.property_viewset import PropertyViewSet
from properties.viewsets.seller_profile_viewset import SellerProfileView

router = DefaultRouter()
router.register(r"categories", PropertyCategoryViewSet, basename="property-category")
router.register(r"listings", PropertyViewSet, basename="property")

urlpatterns = [
    path("seller-profile/", SellerProfileView.as_view(), name="seller-profile"),
    path("", include(router.urls)),
]
