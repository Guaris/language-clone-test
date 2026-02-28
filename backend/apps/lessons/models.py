from django.db import models
from django.conf import settings
from django.utils import timezone
from datetime import timedelta


class Lesson(models.Model):
    class Duration(models.IntegerChoices):
        THIRTY = 30, "30 min"
        FORTYFIVE = 45, "45 min"
        SIXTY = 60, "60 min"
        NINETY = 90, "90 min"

    class LessonType(models.TextChoices):
        TRIAL = "trial", "Trial"
        REGULAR = "regular", "Regular"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        CONFIRMED = "confirmed", "Confirmed"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"
        DISPUTED = "disputed", "Disputed"

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="student_lessons",
    )
    teacher = models.ForeignKey(
        "teachers.TeacherProfile",
        on_delete=models.CASCADE,
        related_name="lessons",
    )
    language = models.ForeignKey(
        "teachers.Language",
        on_delete=models.SET_NULL,
        null=True,
    )
    scheduled_at = models.DateTimeField()
    duration_minutes = models.IntegerField(choices=Duration.choices, default=Duration.SIXTY)
    lesson_type = models.CharField(max_length=10, choices=LessonType.choices, default=LessonType.REGULAR)
    status = models.CharField(max_length=15, choices=Status.choices, default=Status.PENDING)
    notes = models.TextField(blank=True)
    confirmation_deadline = models.DateTimeField(null=True, blank=True)
    student_confirmed_at = models.DateTimeField(null=True, blank=True)
    teacher_confirmed_at = models.DateTimeField(null=True, blank=True)
    auto_confirmed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-scheduled_at"]

    def __str__(self):
        return f"{self.student} → {self.teacher} at {self.scheduled_at}"

    @property
    def ends_at(self):
        return self.scheduled_at + timedelta(minutes=self.duration_minutes)

    def check_and_complete(self):
        if self.student_confirmed_at and self.teacher_confirmed_at:
            self.status = self.Status.COMPLETED
            self.save(update_fields=["status", "updated_at"])
            return True
        return False
