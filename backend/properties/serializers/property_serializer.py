from rest_framework import serializers

from properties.models import Property, PropertyImage


class PropertyImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = PropertyImage
        fields = ["id", "image_url", "public_id", "is_primary", "caption", "created_at"]
        read_only_fields = ["id", "created_at"]


class PropertyImageUploadSerializer(serializers.Serializer):
    image = serializers.ImageField(required=False)
    image_url = serializers.URLField(max_length=500, required=False)
    public_id = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")
    is_primary = serializers.BooleanField(required=False, default=False)
    caption = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")

    def validate(self, attrs):
        if not attrs.get("image") and not attrs.get("image_url"):
            raise serializers.ValidationError("Provide an image file or a Cloudinary image_url.")
        return attrs


class PropertyAvailabilitySerializer(serializers.Serializer):
    availability_status = serializers.ChoiceField(choices=Property.AvailabilityStatus.choices)


class PropertySerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    seller_name = serializers.CharField(source="seller.full_name", read_only=True)
    seller_account_type = serializers.CharField(source="seller.seller_account_type", read_only=True)
    images = PropertyImageSerializer(many=True, read_only=True)
    primary_image_url = serializers.SerializerMethodField()

    class Meta:
        model = Property
        fields = [
            "id",
            "seller",
            "seller_name",
            "seller_account_type",
            "category",
            "category_name",
            "title",
            "slug",
            "description",
            "listing_type",
            "price",
            "area_sqft",
            "bedrooms",
            "bathrooms",
            "address",
            "city",
            "availability_status",
            "is_available",
            "approval_status",
            "is_published",
            "images",
            "primary_image_url",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "seller",
            "slug",
            "is_available",
            "approval_status",
            "created_at",
            "updated_at",
        ]

    def get_primary_image_url(self, obj):
        images = list(obj.images.all())
        if not images:
            return None
        for img in images:
            if img.is_primary:
                return img.image_url
        return images[0].image_url

    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError("Price must be greater than zero.")
        return value
