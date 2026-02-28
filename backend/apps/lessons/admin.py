from django.contrib import admin
from .models import Lesson


@admin.register(Lesson)
class LessonAdmin(admin.ModelAdmin):
    list_display = ("student", "teacher", "scheduled_at", "duration_minutes", "status", "lesson_type")
    list_filter = ("status", "lesson_type", "duration_minutes")
    search_fields = ("student__email", "teacher__user__email")
    date_hierarchy = "scheduled_at"
    readonly_fields = ("created_at", "updated_at", "student_confirmed_at", "teacher_confirmed_at", "auto_confirmed_at")
