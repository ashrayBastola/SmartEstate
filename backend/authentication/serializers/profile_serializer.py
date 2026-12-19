from django.core.validators import RegexValidator
from rest_framework import serializers

from authentication.models import Role, User


class ProfileSerializer(serializers.ModelSerializer):
    """What a signed-in user may edit about themselves. Email and role are read-only."""
    phone_number = serializers.CharField(validators=[RegexValidator(r"^\+?\d{7,15}$", "Enter a valid phone number.")])

    class Meta:
        model = User
        fields = ["id", "full_name", "email", "phone_number", "role", "seller_account_type"]
        read_only_fields = ["id", "email", "role"]

    def validate_full_name(self, value):
        value = value.strip()
        if len(value) < 2:
            raise serializers.ValidationError("Enter your full name.")
        return value

    def validate_seller_account_type(self, value):
        if self.instance.role != Role.SELLER:
            raise serializers.ValidationError("Only sellers have an account type.")
        if not value:
            raise serializers.ValidationError("Choose a seller account type.")
        return value
