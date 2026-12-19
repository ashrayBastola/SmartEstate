import re

from django.core import mail
from django.core.cache import cache
from rest_framework.test import APITestCase

from .models import User

PW = "Str0ng-pass-91"


class AuthFlowTests(APITestCase):
    def setUp(self):
        cache.clear()

    def post(self, path, **data):
        return self.client.post(f"/api/auth/{path}/", data, format="json")

    def code(self):
        return re.search(r"\d{6}", mail.outbox[-1].body).group()

    def register(self, **extra):
        data = dict(full_name="Test User", email="t@example.com", phone_number="9800000000",
                    role="BUYER", password=PW, confirm_password=PW, accept_terms=True)
        return self.post("register", **{**data, **extra})

    def status(self, access, path):
        return self.client.get(f"/api/{path}/", HTTP_AUTHORIZATION=f"Bearer {access}").status_code

    def test_buyer_and_seller_flow(self):
        for role, kind in (("BUYER", None), ("SELLER", "AGENT")):
            email = f"{role.lower()}@example.com"
            self.assertEqual(self.register(email=email, role=role, seller_account_type=kind).status_code, 201)
            self.assertEqual(self.post("login", email=email, password=PW).status_code, 403)
            code = self.code()
            r = self.post("verify-otp", email=email, code=code, purpose="VERIFY")
            self.assertEqual(r.status_code, 200)
            self.assertEqual(self.post("verify-otp", email=email, code=code, purpose="VERIFY").status_code, 400)
            self.assertEqual(self.status(r.data["access"], f"dashboard/{role.lower()}"), 200)
            self.assertEqual(self.status(r.data["access"], "dashboard/admin"), 403)
            self.post("logout", refresh=r.data["refresh"])
            self.assertEqual(self.post("refresh", refresh=r.data["refresh"]).status_code, 401)

    def test_rejects_admin_duplicate_and_weak_password(self):
        self.assertEqual(self.register(role="ADMIN").status_code, 400)
        self.assertEqual(self.register(password="123", confirm_password="123").status_code, 400)
        self.register()
        self.assertEqual(self.register(email="T@example.com").status_code, 400)

    def test_otp_attempt_limit(self):
        self.register()
        good = self.code()
        bad = "000000" if good != "000000" else "111111"
        for _ in range(5):
            self.post("verify-otp", email="t@example.com", code=bad, purpose="VERIFY")
        self.assertEqual(self.post("verify-otp", email="t@example.com", code=good, purpose="VERIFY").status_code, 400)

    def test_password_reset_revokes_sessions(self):
        user = User.objects.create_user("t@example.com", PW, full_name="T", phone_number="9800000000", is_verified=True)
        old = self.post("login", email=user.email, password=PW).data
        self.post("resend-otp", email=user.email, purpose="RESET")
        token = self.post("verify-otp", email=user.email, code=self.code(), purpose="RESET").data["reset_token"]
        new = dict(reset_token=token, password="An0ther-pass-52", confirm_password="An0ther-pass-52")
        self.assertEqual(self.post("reset-password", **new).status_code, 200)
        self.assertEqual(self.post("reset-password", **new).status_code, 400)
        self.assertEqual(self.status(old["access"], "auth/me"), 401)
        self.assertEqual(self.post("refresh", refresh=old["refresh"]).status_code, 401)
        self.assertEqual(self.post("login", email=user.email, password=new["password"]).status_code, 200)

    def test_admin_account(self):
        User.objects.create_superuser("a@example.com", PW, full_name="Admin", phone_number="9800000000")
        r = self.post("login", email="a@example.com", password=PW)
        self.assertEqual(self.status(r.data["access"], "dashboard/admin"), 200)


class ProfileTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.buyer = User.objects.create_user("b@example.com", PW, full_name="Buyer One", phone_number="9800000001", is_verified=True)
        self.seller = User.objects.create_user("s@example.com", PW, full_name="Seller One", phone_number="9800000002",
                                               role="SELLER", seller_account_type="INDIVIDUAL", is_verified=True)

    def login(self, email, password=PW):
        return self.client.post("/api/auth/login/", dict(email=email, password=password), format="json").data

    def auth(self, session):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {session['access']}")

    def test_update_profile(self):
        self.auth(self.login("b@example.com"))
        r = self.client.patch("/api/auth/me/", dict(full_name="  New Name ", phone_number="+9779800000009"), format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["full_name"], "New Name")
        self.assertEqual(self.client.get("/api/auth/me/").data["phone_number"], "+9779800000009")

    def test_cannot_change_email_or_role(self):
        self.auth(self.login("b@example.com"))
        self.client.patch("/api/auth/me/", dict(email="x@example.com", role="ADMIN"), format="json")
        self.buyer.refresh_from_db()
        self.assertEqual((self.buyer.email, self.buyer.role), ("b@example.com", "BUYER"))

    def test_invalid_phone_and_buyer_account_type(self):
        self.auth(self.login("b@example.com"))
        self.assertEqual(self.client.patch("/api/auth/me/", dict(phone_number="abc"), format="json").status_code, 400)
        self.assertEqual(self.client.patch("/api/auth/me/", dict(seller_account_type="AGENT"), format="json").status_code, 400)

    def test_seller_can_change_account_type(self):
        self.auth(self.login("s@example.com"))
        r = self.client.patch("/api/auth/me/", dict(seller_account_type="COMPANY"), format="json")
        self.assertEqual((r.status_code, r.data["seller_account_type"]), (200, "COMPANY"))

    def test_profile_requires_login(self):
        self.assertEqual(self.client.patch("/api/auth/me/", dict(full_name="Hacker"), format="json").status_code, 401)

    def test_change_password(self):
        old = self.login("b@example.com")
        self.auth(old)
        path, new = "/api/profile/change-password/", "An0ther-pass-52"
        body = dict(current_password="wrong", password=new, confirm_password=new)
        self.assertEqual(self.client.post(path, body, format="json").status_code, 400)
        body.update(current_password=PW, confirm_password="mismatch")
        self.assertEqual(self.client.post(path, body, format="json").status_code, 400)
        body.update(password="123", confirm_password="123")
        self.assertEqual(self.client.post(path, body, format="json").status_code, 400)
        body.update(password=new, confirm_password=new)
        r = self.client.post(path, body, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)  # old token revoked
        self.auth(r.data)
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 200)  # new token works
        self.client.credentials()
        self.assertEqual(self.client.post("/api/auth/login/", dict(email="b@example.com", password=new), format="json").status_code, 200)
