from rest_framework import serializers
from django.utils import timezone
from apps.users.serializers import UserSerializer
from .models import Conversation, Message, TextLessonPlan, TextLessonSubscription


class MessageSerializer(serializers.ModelSerializer):
    sender = UserSerializer(read_only=True)

    class Meta:
        model = Message
        fields = ("id", "sender", "body", "created_at", "read_at")


class ConversationSerializer(serializers.ModelSerializer):
    other_user = serializers.SerializerMethodField()
    lesson = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Conversation
        fields = ("id", "other_user", "lesson", "last_message", "unread_count", "created_at")

    def get_other_user(self, obj):
        request = self.context["request"]
        user = request.user
        other = obj.participant_2 if obj.participant_1_id == user.id else obj.participant_1
        return UserSerializer(other, context=self.context).data

    def get_lesson(self, obj):
        if obj.lesson_id is None:
            return None
        return {"id": obj.lesson_id, "scheduled_at": obj.lesson.scheduled_at}

    def get_last_message(self, obj):
        last = obj.messages.order_by("-created_at").first()
        if last is None:
            return None
        return MessageSerializer(last).data


class TextLessonPlanSerializer(serializers.ModelSerializer):
    teacher_name = serializers.CharField(source="teacher.user.full_name", read_only=True)

    class Meta:
        model = TextLessonPlan
        fields = ("id", "teacher", "teacher_name", "name", "duration_days", "price", "is_active", "created_at")
        read_only_fields = ("id", "teacher", "teacher_name", "created_at")


class TextLessonSubscriptionSerializer(serializers.ModelSerializer):
    plan = TextLessonPlanSerializer(read_only=True)
    days_remaining = serializers.SerializerMethodField()
    conversation_id = serializers.IntegerField(source="conversation_id", read_only=True)

    class Meta:
        model = TextLessonSubscription
        fields = (
            "id", "plan", "status", "purchased_at", "starts_at", "expires_at",
            "days_remaining", "conversation_id",
        )
        read_only_fields = fields

    def get_days_remaining(self, obj):
        if not obj.is_currently_active:
            return 0
        delta = obj.expires_at - timezone.now()
        return max(0, delta.days)
