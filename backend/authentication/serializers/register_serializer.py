from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.validators import RegexValidator
from rest_framework import serializers

from authentication.models import Role, SellerType, User


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=120)
    email = serializers.EmailField()
    phone_number = serializers.CharField(validators=[RegexValidator(r"^\+?\d{7,15}$", "Enter a valid phone number.")])
    role = serializers.ChoiceField(choices=[Role.BUYER, Role.SELLER])  # never ADMIN
    seller_account_type = serializers.ChoiceField(choices=SellerType.choices, required=False, allow_null=True)
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    confirm_password = serializers.CharField(write_only=True, trim_whitespace=False)
    accept_terms = serializers.BooleanField()

    def validate_email(self, value):
        value = value.lower()
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate(self, data):
        errors = {}
        if data["password"] != data.pop("confirm_password"):
            errors["confirm_password"] = "Passwords do not match."
        if not data.pop("accept_terms"):
            errors["accept_terms"] = "You must accept the Terms and Conditions."
        if data["role"] == Role.SELLER and not data.get("seller_account_type"):
            errors["seller_account_type"] = "Choose a seller account type."
        if data["role"] == Role.BUYER:
            data["seller_account_type"] = None
        try:
            validate_password(data["password"], User(email=data["email"], full_name=data["full_name"]))
        except ValidationError as e:
            errors["password"] = e.messages
        if errors:
            raise serializers.ValidationError(errors)
        return data
