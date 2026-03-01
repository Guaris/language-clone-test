import uuid
from django.db import models
from django.conf import settings
from django.utils import timezone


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


class TextLessonPlan(models.Model):
    teacher = models.ForeignKey(
        "teachers.TeacherProfile",
        on_delete=models.CASCADE,
        related_name="text_lesson_plans",
    )
    name = models.CharField(max_length=100)
    duration_days = models.PositiveIntegerField()
    price = models.DecimalField(max_digits=8, decimal_places=2)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.teacher})"


class TextLessonSubscription(models.Model):
    STATUS_ACTIVE = "active"
    STATUS_EXPIRED = "expired"
    STATUS_CANCELLED = "cancelled"
    STATUS_CHOICES = [
        (STATUS_ACTIVE, "Active"),
        (STATUS_EXPIRED, "Expired"),
        (STATUS_CANCELLED, "Cancelled"),
    ]

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="text_subscriptions",
    )
    plan = models.ForeignKey(
        TextLessonPlan,
        on_delete=models.PROTECT,
        related_name="subscriptions",
    )
    conversation = models.OneToOneField(
        Conversation,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="text_subscription",
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_ACTIVE)
    purchased_at = models.DateTimeField(auto_now_add=True)
    starts_at = models.DateTimeField()
    expires_at = models.DateTimeField()

    class Meta:
        unique_together = [("student", "plan")]

    def save(self, *args, **kwargs):
        if not self.pk and not self.starts_at:
            self.starts_at = timezone.now()
        if not self.pk and not self.expires_at:
            from datetime import timedelta
            self.expires_at = self.starts_at + timedelta(days=self.plan.duration_days)
        super().save(*args, **kwargs)

    @property
    def is_currently_active(self):
        return self.status == self.STATUS_ACTIVE and self.expires_at > timezone.now()

    def __str__(self):
        return f"TextSubscription({self.student}, {self.plan})"


class UsageEvent(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    type = models.CharField(max_length=100)
    subject = models.CharField(max_length=255)
    source = models.CharField(max_length=255, default="lingualink")
    subscription = models.ForeignKey(
        TextLessonSubscription,
        on_delete=models.CASCADE,
        related_name="usage_events",
    )
    data = models.JSONField(default=dict)
    time = models.DateTimeField(auto_now_add=True)
    synced_to_openmeter = models.BooleanField(default=False)

    class Meta:
        ordering = ["-time"]

    def __str__(self):
        return f"UsageEvent({self.type}, {self.subject})"
