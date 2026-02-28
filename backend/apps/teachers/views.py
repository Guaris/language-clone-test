from rest_framework import generics, permissions, filters
from rest_framework.exceptions import PermissionDenied
from .models import Language, TeacherProfile, TeacherLanguage, Availability
from .serializers import (
    LanguageSerializer,
    TeacherProfileSerializer,
    TeacherProfileWriteSerializer,
    TeacherLanguageSerializer,
    AvailabilitySerializer,
)


class LanguageListView(generics.ListAPIView):
    queryset = Language.objects.all()
    serializer_class = LanguageSerializer
    permission_classes = (permissions.AllowAny,)
    pagination_class = None


class TeacherListView(generics.ListAPIView):
    serializer_class = TeacherProfileSerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        qs = TeacherProfile.objects.select_related("user").prefetch_related(
            "teacher_languages__language"
        )
        language = self.request.query_params.get("language")
        max_price = self.request.query_params.get("max_price")
        is_professional = self.request.query_params.get("is_professional")

        if language:
            qs = qs.filter(teacher_languages__language__code=language, teacher_languages__is_teaching=True)
        if max_price:
            qs = qs.filter(hourly_rate__lte=max_price)
        if is_professional is not None:
            qs = qs.filter(is_professional=is_professional.lower() == "true")
        return qs.distinct()


class TeacherDetailView(generics.RetrieveAPIView):
    queryset = TeacherProfile.objects.select_related("user").prefetch_related(
        "teacher_languages__language"
    )
    serializer_class = TeacherProfileSerializer
    permission_classes = (permissions.AllowAny,)


class TeacherProfileCreateView(generics.CreateAPIView):
    serializer_class = TeacherProfileWriteSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def perform_create(self, serializer):
        if hasattr(self.request.user, "teacher_profile"):
            raise PermissionDenied("Teacher profile already exists.")
        serializer.save()

    def create(self, request, *args, **kwargs):
        response = super().create(request, *args, **kwargs)
        # Return full profile including id
        profile = request.user.teacher_profile
        response.data = TeacherProfileSerializer(profile, context={"request": request}).data
        return response


class TeacherProfileUpdateView(generics.RetrieveUpdateAPIView):
    serializer_class = TeacherProfileWriteSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_object(self):
        try:
            return self.request.user.teacher_profile
        except TeacherProfile.DoesNotExist:
            from rest_framework.exceptions import NotFound
            raise NotFound("Teacher profile not found.")

    def get_serializer_class(self):
        if self.request.method == "GET":
            return TeacherProfileSerializer
        return TeacherProfileWriteSerializer


class TeacherAvailabilityListView(generics.ListAPIView):
    serializer_class = AvailabilitySerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        teacher_id = self.kwargs["pk"]
        return Availability.objects.filter(teacher_id=teacher_id, is_active=True)


class AvailabilityListCreateView(generics.ListCreateAPIView):
    serializer_class = AvailabilitySerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return Availability.objects.filter(teacher=self.request.user.teacher_profile)

    def perform_create(self, serializer):
        serializer.save(teacher=self.request.user.teacher_profile)


class AvailabilityDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AvailabilitySerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return Availability.objects.filter(teacher=self.request.user.teacher_profile)
