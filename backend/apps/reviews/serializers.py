from rest_framework import serializers
from .models import Review
from apps.lessons.models import Lesson


class ReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.CharField(source="reviewer.full_name", read_only=True)
    reviewer_avatar = serializers.ImageField(source="reviewer.avatar", read_only=True)
    lesson_id = serializers.PrimaryKeyRelatedField(
        queryset=Lesson.objects.all(), source="lesson", write_only=True
    )

    class Meta:
        model = Review
        fields = (
            "id",
            "lesson_id",
            "reviewer_name",
            "reviewer_avatar",
            "teacher",
            "rating",
            "content",
            "created_at",
        )
        read_only_fields = ("id", "reviewer_name", "reviewer_avatar", "teacher", "created_at")

    def validate_lesson_id(self, lesson):
        user = self.context["request"].user
        if lesson.student != user:
            raise serializers.ValidationError("You can only review your own lessons.")
        if lesson.status != "completed":
            raise serializers.ValidationError("Lesson must be completed before reviewing.")
        if hasattr(lesson, "review"):
            raise serializers.ValidationError("This lesson already has a review.")
        return lesson

    def create(self, validated_data):
        lesson = validated_data["lesson"]
        validated_data["reviewer"] = self.context["request"].user
        validated_data["teacher"] = lesson.teacher
        return super().create(validated_data)
