from django.contrib import admin
from unfold.admin import ModelAdmin, TabularInline

from .models import Property, PropertyCategory, PropertyImage, SellerProfile


class PropertyImageInline(TabularInline):
    model = PropertyImage
    extra = 1


@admin.register(SellerProfile)
class SellerProfileAdmin(ModelAdmin):
    list_display = ("user", "business_name", "license_number", "years_of_experience", "created_at")
    search_fields = ("user__email", "user__full_name", "business_name", "license_number")


@admin.register(PropertyCategory)
class PropertyCategoryAdmin(ModelAdmin):
    list_display = ("name", "slug", "created_at")
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Property)
class PropertyAdmin(ModelAdmin):
    list_display = (
        "title",
        "seller",
        "category",
        "listing_type",
        "price",
        "city",
        "availability_status",
        "approval_status",
        "is_published",
        "created_at",
    )
    list_filter = ("listing_type", "availability_status", "approval_status", "is_published", "category", "city")
    search_fields = ("title", "address", "city", "seller__email")
    prepopulated_fields = {"slug": ("title",)}
    inlines = [PropertyImageInline]


@admin.register(PropertyImage)
class PropertyImageAdmin(ModelAdmin):
    list_display = ("property", "is_primary", "image_url", "created_at")
    list_filter = ("is_primary",)
    search_fields = ("property__title", "public_id")
