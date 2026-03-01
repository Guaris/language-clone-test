from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Count, Q, Subquery, OuterRef
from django.utils import timezone
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model

from .models import Conversation, Message
from .serializers import ConversationSerializer, MessageSerializer

User = get_user_model()


def _unread_count_annotation(user):
    """Returns a queryset annotation for unread messages not sent by the user."""
    return Count(
        "messages",
        filter=Q(messages__read_at__isnull=True) & ~Q(messages__sender=user),
    )


class ConversationListCreateView(generics.ListCreateAPIView):
    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = ConversationSerializer
    pagination_class = None  # Return plain list — users rarely have thousands of conversations

    def get_queryset(self):
        user = self.request.user
        return (
            Conversation.objects.filter(Q(participant_1=user) | Q(participant_2=user))
            .select_related("participant_1", "participant_2", "lesson")
            .annotate(unread_count=_unread_count_annotation(user))
            .order_by("-created_at")
        )

    def create(self, request, *args, **kwargs):
        other_user_id = request.data.get("other_user_id")
        lesson_id = request.data.get("lesson_id")

        if not other_user_id:
            return Response({"detail": "other_user_id is required."}, status=status.HTTP_400_BAD_REQUEST)

        other_user = get_object_or_404(User, pk=other_user_id)
        lesson = None
        if lesson_id:
            from apps.lessons.models import Lesson
            lesson = get_object_or_404(Lesson, pk=lesson_id)

        conversation, _ = Conversation.get_or_create_for(request.user, other_user, lesson=lesson)
        # Re-fetch with annotation for serializer
        conversation = (
            Conversation.objects.filter(pk=conversation.pk)
            .select_related("participant_1", "participant_2", "lesson")
            .annotate(unread_count=_unread_count_annotation(request.user))
            .first()
        )
        serializer = self.get_serializer(conversation)
        return Response(serializer.data, status=status.HTTP_200_OK)


class ConversationDetailView(generics.RetrieveAPIView):
    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = ConversationSerializer

    def get_queryset(self):
        user = self.request.user
        return (
            Conversation.objects.filter(Q(participant_1=user) | Q(participant_2=user))
            .select_related("participant_1", "participant_2", "lesson")
            .annotate(unread_count=_unread_count_annotation(user))
        )


class MessageListCreateView(generics.ListCreateAPIView):
    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = MessageSerializer

    def get_conversation(self):
        user = self.request.user
        return get_object_or_404(
            Conversation,
            Q(participant_1=user) | Q(participant_2=user),
            pk=self.kwargs["conversation_id"],
        )

    def get_queryset(self):
        conversation = self.get_conversation()
        return Message.objects.filter(conversation=conversation).select_related("sender")

    def perform_create(self, serializer):
        conversation = self.get_conversation()
        serializer.save(sender=self.request.user, conversation=conversation)


class MarkReadView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, conversation_id):
        user = request.user
        conversation = get_object_or_404(
            Conversation,
            Q(participant_1=user) | Q(participant_2=user),
            pk=conversation_id,
        )
        Message.objects.filter(
            conversation=conversation,
            read_at__isnull=True,
        ).exclude(sender=user).update(read_at=timezone.now())
        return Response({"detail": "Marked as read."})


class UnreadCountView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        user = request.user
        count = Message.objects.filter(
            conversation__in=Conversation.objects.filter(
                Q(participant_1=user) | Q(participant_2=user)
            ),
            read_at__isnull=True,
        ).exclude(sender=user).count()
        return Response({"unread_count": count})
