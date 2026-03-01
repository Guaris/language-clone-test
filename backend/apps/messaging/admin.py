from django.contrib import admin
from .models import Conversation, Message


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ("id", "participant_1", "participant_2", "lesson", "created_at")
    raw_id_fields = ("participant_1", "participant_2", "lesson")


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ("id", "conversation", "sender", "created_at", "read_at")
    raw_id_fields = ("conversation", "sender")
