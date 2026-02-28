from django.contrib import admin
from .models import Language, TeacherProfile, TeacherLanguage, Availability


@admin.register(Language)
class LanguageAdmin(admin.ModelAdmin):
    list_display = ("code", "name")
    search_fields = ("name", "code")


class TeacherLanguageInline(admin.TabularInline):
    model = TeacherLanguage
    extra = 1


class AvailabilityInline(admin.TabularInline):
    model = Availability
    extra = 1


@admin.register(TeacherProfile)
class TeacherProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "hourly_rate", "is_professional", "total_lessons", "average_rating")
    list_filter = ("is_professional",)
    search_fields = ("user__email", "user__first_name", "user__last_name")
    inlines = [TeacherLanguageInline, AvailabilityInline]


@admin.register(Availability)
class AvailabilityAdmin(admin.ModelAdmin):
    list_display = ("teacher", "day_of_week", "start_time", "end_time", "is_active")
    list_filter = ("day_of_week", "is_active")
