from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_yasg import openapi
from drf_yasg.views import get_schema_view
from rest_framework import permissions

schema_view = get_schema_view(
    openapi.Info(
        title="SmartEstate API",
        default_version="v1",
        description="SmartEstate Authentication API",
    ),
    public=True,
    permission_classes=[permissions.AllowAny],
)

v1_urlpatterns = [
    path("", include("authentication.urls")),
    path("properties/", include("properties.urls")),
]

api_urlpatterns = [
    path("", include("authentication.urls")),
    path("properties/", include("properties.urls")),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/", include((v1_urlpatterns, "v1"), namespace="v1")),
    # Preserve /api/ prefix for the existing SmartEstate mobile frontend
    path("api/", include(api_urlpatterns)),
    path("swagger/", schema_view.with_ui("swagger", cache_timeout=0), name="schema-swagger-ui"),
    path("redoc/", schema_view.with_ui("redoc", cache_timeout=0), name="schema-redoc"),
    path("swagger.json", schema_view.without_ui(cache_timeout=0), name="schema-json"),
    path("swagger.yaml", schema_view.without_ui(cache_timeout=0), name="schema-yaml"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
