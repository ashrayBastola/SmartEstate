import secrets
from datetime import timedelta

from django.contrib.auth.hashers import check_password, make_password
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone

from authentication.models import OTP, User

TTL = timedelta(minutes=5)
COOLDOWN = timedelta(seconds=60)
MAX_ATTEMPTS = 5
MAX_PER_HOUR = 5


@transaction.atomic
def issue(user, purpose):
    User.objects.select_for_update().get(pk=user.pk)
    now = timezone.now()
    previous = user.otps.filter(purpose=purpose)
    recent = previous.filter(created_at__gt=now - timedelta(hours=1))
    if recent.filter(created_at__gt=now - COOLDOWN).exists() or recent.count() >= MAX_PER_HOUR:
        return
    previous.update(used=True)
    code = f"{secrets.randbelow(10**6):06d}"
    OTP.objects.create(user=user, purpose=purpose, code_hash=make_password(code), expires_at=now + TTL)
    send_mail("Your SmartEstate code", f"Your code is {code}. It expires in 5 minutes.", None, [user.email])


@transaction.atomic
def consume(user, purpose, code):
    otp = user.otps.select_for_update().filter(purpose=purpose, used=False).order_by("-created_at").first()
    if not otp or otp.expires_at <= timezone.now() or otp.attempts >= MAX_ATTEMPTS:
        return False
    otp.attempts += 1
    otp.used = check_password(code, otp.code_hash)
    otp.save(update_fields=["attempts", "used"])
    return otp.used
