from rest_framework import serializers

from authentication.models import SellerType
from properties.models import SellerProfile


class SellerProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="user.full_name", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    phone_number = serializers.CharField(source="user.phone_number", read_only=True)
    seller_account_type = serializers.ChoiceField(
        choices=SellerType.choices,
        source="user.seller_account_type",
        required=False,
    )

    class Meta:
        model = SellerProfile
        fields = [
            "id",
            "full_name",
            "email",
            "phone_number",
            "seller_account_type",
            "business_name",
            "license_number",
            "bio",
            "office_address",
            "website",
            "years_of_experience",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "full_name", "email", "phone_number", "created_at", "updated_at"]

    def validate(self, attrs):
        user = self.instance.user if self.instance else self.context["request"].user
        user_data = attrs.get("user", {})
        account_type = user_data.get("seller_account_type", user.seller_account_type)
        business_name = attrs.get("business_name", self.instance.business_name if self.instance else "")
        if account_type in (SellerType.AGENT, SellerType.COMPANY) and not str(business_name).strip():
            # Allow saving partial updates unless user explicitly clears it when switching to AGENT/COMPANY
            if "seller_account_type" in user_data and not business_name:
                raise serializers.ValidationError(
                    {"business_name": "Enter an agency or company name for Agent/Company seller accounts."}
                )
        return attrs

    def update(self, instance, validated_data):
        user_data = validated_data.pop("user", None)
        if user_data and "seller_account_type" in user_data:
            instance.user.seller_account_type = user_data["seller_account_type"]
            instance.user.save(update_fields=["seller_account_type", "updated_at"])
        return super().update(instance, validated_data)
