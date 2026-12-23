from django.db import migrations
from django.utils.text import slugify


DEFAULT_CATEGORIES = [
    "House",
    "Apartment",
    "Land",
    "Commercial",
    "Villa",
]


def seed_categories(apps, schema_editor):
    PropertyCategory = apps.get_model("properties", "PropertyCategory")
    for name in DEFAULT_CATEGORIES:
        slug = slugify(name)
        PropertyCategory.objects.get_or_create(name=name, defaults={"slug": slug})


def unseed_categories(apps, schema_editor):
    PropertyCategory = apps.get_model("properties", "PropertyCategory")
    PropertyCategory.objects.filter(name__in=DEFAULT_CATEGORIES).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("properties", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_categories, unseed_categories),
    ]
