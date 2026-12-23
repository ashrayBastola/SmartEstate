from django.conf import settings
from django.db import models
from django.utils.text import slugify

from utils.time_stamp import TimeStamp


def _generate_unique_slug(instance, source_value):
    base_slug = slugify(source_value) or "item"
    slug = base_slug
    counter = 1
    model_cls = instance.__class__
    while model_cls.objects.filter(slug=slug).exclude(pk=instance.pk).exists():
        slug = f"{base_slug}-{counter}"
        counter += 1
    return slug


class SellerProfile(TimeStamp):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="seller_profile",
    )
    business_name = models.CharField(max_length=150, blank=True, default="")
    license_number = models.CharField(max_length=80, blank=True, default="")
    bio = models.TextField(blank=True, default="")
    office_address = models.CharField(max_length=255, blank=True, default="")
    website = models.URLField(blank=True, default="")
    years_of_experience = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.full_name} ({self.user.seller_account_type or 'SELLER'})"


class PropertyCategory(TimeStamp):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True, blank=True)

    class Meta:
        verbose_name_plural = "Property Categories"
        ordering = ["name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = _generate_unique_slug(self, self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Property(TimeStamp):
    class ListingType(models.TextChoices):
        SALE = "SALE", "For Sale"
        RENT = "RENT", "For Rent"

    class AvailabilityStatus(models.TextChoices):
        AVAILABLE = "AVAILABLE", "Available"
        RESERVED = "RESERVED", "Reserved"
        SOLD = "SOLD", "Sold"
        RENTED = "RENTED", "Rented"
        UNAVAILABLE = "UNAVAILABLE", "Unavailable"

    class ApprovalStatus(models.TextChoices):
        PENDING = "PENDING", "Pending Review"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"

    seller = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="properties",
    )
    category = models.ForeignKey(
        PropertyCategory,
        on_delete=models.PROTECT,
        related_name="properties",
    )
    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, blank=True)
    description = models.TextField(blank=True, default="")
    listing_type = models.CharField(
        max_length=10,
        choices=ListingType.choices,
        default=ListingType.SALE,
    )
    price = models.DecimalField(max_digits=14, decimal_places=2)
    area_sqft = models.PositiveIntegerField(null=True, blank=True)
    bedrooms = models.PositiveSmallIntegerField(default=0)
    bathrooms = models.PositiveSmallIntegerField(default=0)
    address = models.CharField(max_length=255)
    city = models.CharField(max_length=120, db_index=True)
    availability_status = models.CharField(
        max_length=15,
        choices=AvailabilityStatus.choices,
        default=AvailabilityStatus.AVAILABLE,
        db_index=True,
    )
    is_available = models.BooleanField(default=True)
    approval_status = models.CharField(
        max_length=12,
        choices=ApprovalStatus.choices,
        default=ApprovalStatus.PENDING,
        db_index=True,
    )
    is_published = models.BooleanField(default=True)

    class Meta:
        verbose_name_plural = "Properties"
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = _generate_unique_slug(self, self.title)
        self.is_available = self.availability_status == self.AvailabilityStatus.AVAILABLE
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title


class PropertyImage(TimeStamp):
    property = models.ForeignKey(
        Property,
        on_delete=models.CASCADE,
        related_name="images",
    )
    image_url = models.URLField(max_length=500)
    public_id = models.CharField(max_length=255, blank=True, default="")
    is_primary = models.BooleanField(default=False)
    caption = models.CharField(max_length=200, blank=True, default="")

    class Meta:
        ordering = ["-is_primary", "created_at"]

    def save(self, *args, **kwargs):
        if self.is_primary and self.property_id:
            PropertyImage.objects.filter(property_id=self.property_id, is_primary=True).exclude(pk=self.pk).update(
                is_primary=False
            )
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.property.title} Image"
