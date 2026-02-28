from django.urls import path
from .views import (
    LessonListCreateView,
    LessonDetailView,
    LessonConfirmView,
    LessonCancelView,
    LessonDisputeView,
)

urlpatterns = [
    path("", LessonListCreateView.as_view(), name="lesson-list-create"),
    path("<int:pk>/", LessonDetailView.as_view(), name="lesson-detail"),
    path("<int:pk>/confirm/", LessonConfirmView.as_view(), name="lesson-confirm"),
    path("<int:pk>/cancel/", LessonCancelView.as_view(), name="lesson-cancel"),
    path("<int:pk>/dispute/", LessonDisputeView.as_view(), name="lesson-dispute"),
]
