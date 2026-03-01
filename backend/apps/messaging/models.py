from django.db import models
from django.conf import settings


class Conversation(models.Model):
    participant_1 = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="conversations_as_p1",
    )
    participant_2 = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="conversations_as_p2",
    )
    lesson = models.ForeignKey(
        "lessons.Lesson",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="conversations",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("participant_1", "participant_2", "lesson")]

    def __str__(self):
        return f"Conversation({self.participant_1}, {self.participant_2})"

    @classmethod
    def get_or_create_for(cls, user_a, user_b, lesson=None):
        """Always stores participant_1 as the user with the lower id."""
        p1, p2 = (user_a, user_b) if user_a.id < user_b.id else (user_b, user_a)
        return cls.objects.get_or_create(participant_1=p1, participant_2=p2, lesson=lesson)


class Message(models.Model):
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name="messages",
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="sent_messages",
    )
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["created_at"]
        indexes = [
            models.Index(fields=["conversation", "created_at"]),
        ]

    def __str__(self):
        return f"Message({self.sender}, {self.conversation_id})"
