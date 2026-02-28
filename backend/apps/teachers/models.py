from django.db import models
from django.conf import settings


class Language(models.Model):
    code = models.CharField(max_length=10, unique=True)
    name = models.CharField(max_length=100)

    def __str__(self):
        return self.name

    class Meta:
        ordering = ["name"]


class TeacherProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="teacher_profile",
    )
    hourly_rate = models.DecimalField(max_digits=8, decimal_places=2)
    is_professional = models.BooleanField(default=False)
    specialties = models.TextField(blank=True, help_text="Comma-separated specialties")
    video_intro_url = models.URLField(blank=True)
    languages = models.ManyToManyField(Language, through="TeacherLanguage", blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.full_name} (Teacher)"

    @property
    def total_lessons(self):
        return self.lessons.filter(status="completed").count()

    @property
    def average_rating(self):
        ratings = self.reviews.values_list("rating", flat=True)
        if not ratings:
            return None
        return round(sum(ratings) / len(ratings), 2)

    @property
    def specialties_list(self):
        return [s.strip() for s in self.specialties.split(",") if s.strip()]

    class Meta:
        ordering = ["-created_at"]


class TeacherLanguage(models.Model):
    class Proficiency(models.TextChoices):
        NATIVE = "native", "Native"
        FLUENT = "fluent", "Fluent"
        ADVANCED = "advanced", "Advanced"

    teacher = models.ForeignKey(TeacherProfile, on_delete=models.CASCADE, related_name="teacher_languages")
    language = models.ForeignKey(Language, on_delete=models.CASCADE)
    is_teaching = models.BooleanField(default=True)
    proficiency = models.CharField(max_length=10, choices=Proficiency.choices, default=Proficiency.NATIVE)

    class Meta:
        unique_together = ("teacher", "language")

    def __str__(self):
        return f"{self.teacher} - {self.language} ({self.proficiency})"


class Availability(models.Model):
    class DayOfWeek(models.IntegerChoices):
        MONDAY = 0, "Monday"
        TUESDAY = 1, "Tuesday"
        WEDNESDAY = 2, "Wednesday"
        THURSDAY = 3, "Thursday"
        FRIDAY = 4, "Friday"
        SATURDAY = 5, "Saturday"
        SUNDAY = 6, "Sunday"

    teacher = models.ForeignKey(TeacherProfile, on_delete=models.CASCADE, related_name="availability")
    day_of_week = models.IntegerField(choices=DayOfWeek.choices)
    start_time = models.TimeField()
    end_time = models.TimeField()
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name_plural = "Availabilities"
        ordering = ["day_of_week", "start_time"]

    def __str__(self):
        return f"{self.teacher} - {self.get_day_of_week_display()} {self.start_time}-{self.end_time}"
