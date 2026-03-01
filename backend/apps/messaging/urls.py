from django.urls import path
from . import views

urlpatterns = [
    path("conversations/", views.ConversationListCreateView.as_view()),
    path("conversations/<int:pk>/", views.ConversationDetailView.as_view()),
    path("conversations/<int:conversation_id>/messages/", views.MessageListCreateView.as_view()),
    path("conversations/<int:conversation_id>/read/", views.MarkReadView.as_view()),
    path("unread-count/", views.UnreadCountView.as_view()),
    # Text lesson plans (teacher-side)
    path("plans/", views.TextLessonPlanListCreateView.as_view()),
    path("plans/<int:pk>/", views.TextLessonPlanDetailView.as_view()),
    # Public plan listing for a teacher
    path("teachers/<int:teacher_id>/plans/", views.TeacherPlanListView.as_view()),
    # Student subscriptions
    path("subscriptions/", views.TextLessonSubscriptionListView.as_view()),
    path("subscriptions/create/", views.TextLessonSubscriptionCreateView.as_view()),
]
