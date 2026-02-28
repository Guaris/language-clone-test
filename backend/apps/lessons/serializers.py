from rest_framework import serializers
from django.utils import timezone
from .models import Lesson
from apps.teachers.serializers import TeacherProfileSerializer, LanguageSerializer
from apps.users.serializers import UserSerializer


class LessonSerializer(serializers.ModelSerializer):
    student = UserSerializer(read_only=True)
    teacher = TeacherProfileSerializer(read_only=True)
    language = LanguageSerializer(read_only=True)
    teacher_id = serializers.PrimaryKeyRelatedField(
        queryset=__import__("apps.teachers.models", fromlist=["TeacherProfile"]).TeacherProfile.objects.all(),
        source="teacher",
        write_only=True,
    )
    language_id = serializers.PrimaryKeyRelatedField(
        queryset=__import__("apps.teachers.models", fromlist=["Language"]).Language.objects.all(),
        source="language",
        write_only=True,
    )
    ends_at = serializers.ReadOnlyField()

    class Meta:
        model = Lesson
        fields = (
            "id",
            "student",
            "teacher",
            "teacher_id",
            "language",
            "language_id",
            "scheduled_at",
            "duration_minutes",
            "lesson_type",
            "status",
            "notes",
            "confirmation_deadline",
            "student_confirmed_at",
            "teacher_confirmed_at",
            "auto_confirmed_at",
            "ends_at",
            "created_at",
        )
        read_only_fields = (
            "id",
            "student",
            "status",
            "confirmation_deadline",
            "student_confirmed_at",
            "teacher_confirmed_at",
            "auto_confirmed_at",
            "created_at",
        )

    def validate_scheduled_at(self, value):
        if value <= timezone.now():
            raise serializers.ValidationError("Scheduled time must be in the future.")
        return value

    def create(self, validated_data):
        validated_data["student"] = self.context["request"].user
        return super().create(validated_data)


class LessonListSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="student.full_name", read_only=True)
    teacher_name = serializers.CharField(source="teacher.user.full_name", read_only=True)
    language_name = serializers.CharField(source="language.name", read_only=True, allow_null=True)
    ends_at = serializers.ReadOnlyField()

    class Meta:
        model = Lesson
        fields = (
            "id",
            "student_name",
            "teacher_name",
            "language_name",
            "scheduled_at",
            "ends_at",
            "duration_minutes",
            "lesson_type",
            "status",
            "confirmation_deadline",
            "student_confirmed_at",
            "teacher_confirmed_at",
        )
