from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from django.utils import timezone
from .models import Lesson
from .serializers import LessonSerializer, LessonListSerializer


class LessonListCreateView(generics.ListCreateAPIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get_serializer_class(self):
        if self.request.method == "GET":
            return LessonListSerializer
        return LessonSerializer

    def get_queryset(self):
        user = self.request.user
        qs = Lesson.objects.select_related("student", "teacher__user", "language")
        # Return lessons where user is student or teacher
        from django.db.models import Q
        teacher_profile = getattr(user, "teacher_profile", None)
        if teacher_profile:
            qs = qs.filter(Q(student=user) | Q(teacher=teacher_profile))
        else:
            qs = qs.filter(student=user)

        status_filter = self.request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs


class LessonDetailView(generics.RetrieveAPIView):
    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = LessonSerializer

    def get_queryset(self):
        user = self.request.user
        from django.db.models import Q
        teacher_profile = getattr(user, "teacher_profile", None)
        if teacher_profile:
            return Lesson.objects.filter(Q(student=user) | Q(teacher=teacher_profile))
        return Lesson.objects.filter(student=user)


class LessonConfirmView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, pk):
        user = request.user
        teacher_profile = getattr(user, "teacher_profile", None)
        from django.db.models import Q
        qs = Lesson.objects.filter(Q(student=user) | Q(teacher=teacher_profile)) if teacher_profile else Lesson.objects.filter(student=user)
        lesson = get_object_or_404(qs, pk=pk)

        if lesson.status not in (Lesson.Status.CONFIRMED, Lesson.Status.PENDING):
            return Response({"detail": "Lesson cannot be confirmed."}, status=status.HTTP_400_BAD_REQUEST)

        now = timezone.now()
        if lesson.student == user:
            lesson.student_confirmed_at = now
        elif teacher_profile and lesson.teacher == teacher_profile:
            lesson.teacher_confirmed_at = now
        else:
            return Response({"detail": "Not authorized."}, status=status.HTTP_403_FORBIDDEN)

        lesson.save(update_fields=["student_confirmed_at", "teacher_confirmed_at", "updated_at"])
        lesson.check_and_complete()
        return Response(LessonSerializer(lesson, context={"request": request}).data)


class LessonCancelView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, pk):
        user = request.user
        teacher_profile = getattr(user, "teacher_profile", None)
        from django.db.models import Q
        qs = Lesson.objects.filter(Q(student=user) | Q(teacher=teacher_profile)) if teacher_profile else Lesson.objects.filter(student=user)
        lesson = get_object_or_404(qs, pk=pk)

        if lesson.status not in (Lesson.Status.PENDING, Lesson.Status.CONFIRMED):
            return Response({"detail": "Lesson cannot be cancelled."}, status=status.HTTP_400_BAD_REQUEST)

        lesson.status = Lesson.Status.CANCELLED
        lesson.save(update_fields=["status", "updated_at"])
        return Response(LessonSerializer(lesson, context={"request": request}).data)


class LessonDisputeView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, pk):
        user = request.user
        teacher_profile = getattr(user, "teacher_profile", None)
        from django.db.models import Q
        qs = Lesson.objects.filter(Q(student=user) | Q(teacher=teacher_profile)) if teacher_profile else Lesson.objects.filter(student=user)
        lesson = get_object_or_404(qs, pk=pk)

        if lesson.status != Lesson.Status.CONFIRMED:
            return Response({"detail": "Only confirmed lessons can be disputed."}, status=status.HTTP_400_BAD_REQUEST)

        lesson.status = Lesson.Status.DISPUTED
        lesson.save(update_fields=["status", "updated_at"])
        return Response(LessonSerializer(lesson, context={"request": request}).data)
