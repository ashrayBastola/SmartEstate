from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from unfold.admin import ModelAdmin
from unfold.forms import AdminPasswordChangeForm, UserChangeForm, UserCreationForm

from .models import OTP, User


@admin.register(User)
class UserAdmin(DjangoUserAdmin, ModelAdmin):
    form = UserChangeForm
    add_form = UserCreationForm
    change_password_form = AdminPasswordChangeForm

    ordering = ("-date_joined",)
    list_display = ("email", "full_name", "role", "seller_account_type", "is_verified", "is_active", "is_staff")
    list_filter = ("role", "seller_account_type", "is_verified", "is_active", "is_staff")
    search_fields = ("email", "full_name", "phone_number")
    readonly_fields = ("last_login", "date_joined", "updated_at")
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Personal information", {"fields": ("full_name", "phone_number", "role", "seller_account_type")}),
        ("Status", {"fields": ("is_verified", "is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
        ("Dates", {"fields": ("last_login", "date_joined", "updated_at")}),
    )
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": ("email", "full_name", "phone_number", "role", "seller_account_type", "password1", "password2"),
            },
        ),
    )
    filter_horizontal = ("groups", "user_permissions")


@admin.register(OTP)
class OTPAdmin(ModelAdmin):
    list_display = ("user", "purpose", "created_at", "expires_at", "attempts", "used")
    list_filter = ("purpose", "used")
    search_fields = ("user__email",)
    readonly_fields = ("code_hash",)
