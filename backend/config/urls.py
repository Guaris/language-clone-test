from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("apps.users.urls")),
    path("api/teachers/", include("apps.teachers.urls")),
    path("api/lessons/", include("apps.lessons.urls")),
    path("api/reviews/", include("apps.reviews.urls")),
    path("api/messaging/", include("apps.messaging.urls")),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
