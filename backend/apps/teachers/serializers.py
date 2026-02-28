from rest_framework import serializers
from .models import Language, TeacherProfile, TeacherLanguage, Availability
from apps.users.serializers import UserSerializer


class LanguageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Language
        fields = ("id", "code", "name")


class TeacherLanguageSerializer(serializers.ModelSerializer):
    language = LanguageSerializer(read_only=True)
    language_id = serializers.PrimaryKeyRelatedField(
        queryset=Language.objects.all(), source="language", write_only=True
    )

    class Meta:
        model = TeacherLanguage
        fields = ("id", "language", "language_id", "is_teaching", "proficiency")


class AvailabilitySerializer(serializers.ModelSerializer):
    day_name = serializers.CharField(source="get_day_of_week_display", read_only=True)

    class Meta:
        model = Availability
        fields = ("id", "day_of_week", "day_name", "start_time", "end_time", "is_active")


class TeacherProfileSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    teacher_languages = TeacherLanguageSerializer(many=True, read_only=True)
    specialties_list = serializers.ReadOnlyField()
    total_lessons = serializers.ReadOnlyField()
    average_rating = serializers.ReadOnlyField()

    class Meta:
        model = TeacherProfile
        fields = (
            "id",
            "user",
            "hourly_rate",
            "is_professional",
            "specialties",
            "specialties_list",
            "video_intro_url",
            "teacher_languages",
            "total_lessons",
            "average_rating",
            "created_at",
        )
        read_only_fields = ("id", "created_at")


class TeacherProfileWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = TeacherProfile
        fields = (
            "hourly_rate",
            "is_professional",
            "specialties",
            "video_intro_url",
        )

    def create(self, validated_data):
        user = self.context["request"].user
        return TeacherProfile.objects.create(user=user, **validated_data)
