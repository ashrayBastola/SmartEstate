from io import BytesIO
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image
from rest_framework.test import APITestCase

from properties.models import Property, PropertyCategory, PropertyImage

User = get_user_model()
PW = "Str0ng-pass-91"


def make_test_image(name="sample.jpg"):
    buf = BytesIO()
    Image.new("RGB", (20, 20), color=(32, 164, 134)).save(buf, format="JPEG")
    buf.seek(0)
    return SimpleUploadedFile(name, buf.read(), content_type="image/jpeg")


class PropertyListingTests(APITestCase):
    def setUp(self):
        self.seller = User.objects.create_user(
            "seller@example.com",
            PW,
            full_name="Seller One",
            phone_number="9800000001",
            role="SELLER",
            seller_account_type="INDIVIDUAL",
            is_verified=True,
        )
        self.other_seller = User.objects.create_user(
            "seller2@example.com",
            PW,
            full_name="Seller Two",
            phone_number="9800000002",
            role="SELLER",
            seller_account_type="AGENT",
            is_verified=True,
        )
        self.buyer = User.objects.create_user(
            "buyer@example.com",
            PW,
            full_name="Buyer One",
            phone_number="9800000003",
            role="BUYER",
            is_verified=True,
        )
        self.category, _ = PropertyCategory.objects.get_or_create(name="Apartment")

    def auth_as(self, email):
        res = self.client.post("/api/auth/login/", {"email": email, "password": PW}, format="json")
        self.assertEqual(res.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def test_seller_profile_and_account_type(self):
        self.auth_as("seller@example.com")
        res = self.client.get("/api/properties/seller-profile/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["seller_account_type"], "INDIVIDUAL")

        patch_res = self.client.patch(
            "/api/properties/seller-profile/",
            {
                "seller_account_type": "COMPANY",
                "business_name": "Everest Homes Pvt Ltd",
                "license_number": "REG-4402",
                "office_address": "Jhamsikhel, Lalitpur",
                "years_of_experience": 5,
            },
            format="json",
        )
        self.assertEqual(patch_res.status_code, 200)
        self.seller.refresh_from_db()
        self.assertEqual(self.seller.seller_account_type, "COMPANY")
        self.assertEqual(patch_res.data["business_name"], "Everest Homes Pvt Ltd")

        # Buyers cannot access seller profile endpoint
        self.auth_as("buyer@example.com")
        self.assertEqual(self.client.get("/api/properties/seller-profile/").status_code, 403)

    def test_add_edit_delete_and_ownership(self):
        self.auth_as("seller@example.com")
        create_res = self.client.post(
            "/api/properties/listings/",
            {
                "category": self.category.id,
                "title": "Modern 3BHK Flat",
                "description": "Bright flat near main road.",
                "listing_type": "SALE",
                "price": "14500000.00",
                "area_sqft": 1350,
                "bedrooms": 3,
                "bathrooms": 2,
                "address": "Sanepa Chowk",
                "city": "Lalitpur",
            },
            format="json",
        )
        self.assertEqual(create_res.status_code, 201)
        slug = create_res.data["slug"]
        self.assertTrue(create_res.data["is_available"])
        self.assertEqual(create_res.data["availability_status"], "AVAILABLE")

        # Update own listing
        edit_res = self.client.patch(
            f"/api/properties/listings/{slug}/",
            {"price": "14000000.00", "bedrooms": 4},
            format="json",
        )
        self.assertEqual(edit_res.status_code, 200)
        self.assertEqual(edit_res.data["bedrooms"], 4)

        # Other seller cannot see or modify this listing
        self.auth_as("seller2@example.com")
        self.assertEqual(self.client.patch(f"/api/properties/listings/{slug}/", {"title": "Hack"}).status_code, 404)
        self.assertEqual(self.client.delete(f"/api/properties/listings/{slug}/").status_code, 404)

        # Buyer cannot create listings
        self.auth_as("buyer@example.com")
        self.assertEqual(
            self.client.post(
                "/api/properties/listings/",
                {
                    "category": self.category.id,
                    "title": "Buyer Attempt",
                    "listing_type": "SALE",
                    "price": "1000000.00",
                    "address": "Test",
                    "city": "Kathmandu",
                },
                format="json",
            ).status_code,
            403,
        )

        # Owner deletes listing
        self.auth_as("seller@example.com")
        self.assertEqual(self.client.delete(f"/api/properties/listings/{slug}/").status_code, 204)
        self.assertFalse(Property.objects.filter(slug=slug).exists())

    def test_availability_management(self):
        prop = Property.objects.create(
            seller=self.seller,
            category=self.category,
            title="Commercial Space",
            listing_type=Property.ListingType.RENT,
            price="95000.00",
            address="New Baneshwor",
            city="Kathmandu",
        )
        self.auth_as("seller@example.com")

        res = self.client.patch(
            f"/api/properties/listings/{prop.slug}/availability/",
            {"availability_status": "RESERVED"},
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["availability_status"], "RESERVED")
        self.assertFalse(res.data["is_available"])

        res2 = self.client.patch(
            f"/api/properties/listings/{prop.slug}/availability/",
            {"availability_status": "AVAILABLE"},
            format="json",
        )
        self.assertEqual(res2.status_code, 200)
        self.assertTrue(res2.data["is_available"])

    @patch("properties.viewsets.property_viewset.delete_image_from_cloudinary")
    @patch("properties.viewsets.property_viewset.upload_image_to_cloudinary")
    def test_cloudinary_image_upload_and_delete(self, mock_upload, mock_delete):
        mock_upload.return_value = {
            "secure_url": "https://res.cloudinary.com/demo/image/upload/v1/smartestate/properties/flat.jpg",
            "public_id": "smartestate/properties/flat",
        }
        prop = Property.objects.create(
            seller=self.seller,
            category=self.category,
            title="Luxury Villa",
            listing_type=Property.ListingType.SALE,
            price="42000000.00",
            address="Budhanilkantha",
            city="Kathmandu",
        )
        self.auth_as("seller@example.com")

        upload_res = self.client.post(
            f"/api/properties/listings/{prop.slug}/images/",
            {"image": make_test_image(), "caption": "Front view"},
            format="multipart",
        )
        self.assertEqual(upload_res.status_code, 201)
        self.assertTrue(upload_res.data["is_primary"])
        self.assertEqual(upload_res.data["public_id"], "smartestate/properties/flat")
        mock_upload.assert_called_once()

        image_id = upload_res.data["id"]
        del_res = self.client.delete(f"/api/properties/listings/{prop.slug}/images/{image_id}/")
        self.assertEqual(del_res.status_code, 204)
        mock_delete.assert_called_once_with("smartestate/properties/flat")
        self.assertFalse(PropertyImage.objects.filter(pk=image_id).exists())
