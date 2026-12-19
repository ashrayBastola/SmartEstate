from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.utils import timezone


class Role(models.TextChoices):
    BUYER = "BUYER"
    SELLER = "SELLER"
    ADMIN = "ADMIN"


class SellerType(models.TextChoices):
    INDIVIDUAL = "INDIVIDUAL"
    AGENT = "AGENT"
    COMPANY = "COMPANY"


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra):
        user = self.model(email=email.strip().lower(), **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra):
        extra.update(role=Role.ADMIN, is_staff=True, is_superuser=True, is_verified=True)
        return self.create_user(email, password, **extra)

    def get_by_natural_key(self, email):
        return self.get(email=email.strip().lower())


class User(AbstractBaseUser, PermissionsMixin):
    full_name = models.CharField(max_length=120)
    email = models.EmailField(unique=True)
    phone_number = models.CharField(max_length=20)
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.BUYER, db_index=True)
    seller_account_type = models.CharField(max_length=12, choices=SellerType.choices, null=True, blank=True)
    is_verified = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name", "phone_number"]

    class Meta:
        constraints = [models.CheckConstraint(
            name="seller_type_only_for_sellers",
            condition=models.Q(role="SELLER", seller_account_type__isnull=False)
            | (~models.Q(role="SELLER") & models.Q(seller_account_type__isnull=True)),
        )]


class OTP(models.Model):
    VERIFY, RESET = "VERIFY", "RESET"
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="otps")
    purpose = models.CharField(max_length=6, choices=[(VERIFY, VERIFY), (RESET, RESET)])
    code_hash = models.CharField(max_length=128)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)
    used = models.BooleanField(default=False)

    class Meta:
        indexes = [models.Index(fields=["user", "purpose", "-created_at"])]
