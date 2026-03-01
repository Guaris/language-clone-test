from rest_framework import serializers
from apps.users.serializers import UserSerializer
from .models import Conversation, Message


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
