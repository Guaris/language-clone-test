from django.urls import path
from .views import (
    LanguageListView,
    TeacherListView,
    TeacherDetailView,
    TeacherProfileCreateView,
    TeacherProfileUpdateView,
    TeacherAvailabilityListView,
    AvailabilityListCreateView,
    AvailabilityDetailView,
)

urlpatterns = [
    path("", TeacherListView.as_view(), name="teacher-list"),
    path("languages/", LanguageListView.as_view(), name="language-list"),
    path("<int:pk>/", TeacherDetailView.as_view(), name="teacher-detail"),
    path("profile/", TeacherProfileCreateView.as_view(), name="teacher-profile-create"),
    path("profile/me/", TeacherProfileUpdateView.as_view(), name="teacher-profile-me"),
    path("<int:pk>/availability/", TeacherAvailabilityListView.as_view(), name="teacher-availability"),
    path("availability/", AvailabilityListCreateView.as_view(), name="availability-list-create"),
    path("availability/<int:pk>/", AvailabilityDetailView.as_view(), name="availability-detail"),
]
