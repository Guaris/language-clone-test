from celery import shared_task
from django.utils import timezone
from datetime import timedelta


@shared_task
def schedule_lesson_confirmation(lesson_id):
    from .models import Lesson
    try:
        lesson = Lesson.objects.get(pk=lesson_id)
    except Lesson.DoesNotExist:
        return

    if lesson.status != Lesson.Status.CONFIRMED:
        return

    lesson.confirmation_deadline = timezone.now() + timedelta(hours=24)
    lesson.save(update_fields=["confirmation_deadline", "updated_at"])

    # Schedule auto-confirm 24h from now
    auto_confirm_lesson.apply_async(args=[lesson_id], countdown=60 * 60 * 24)


@shared_task
def auto_confirm_lesson(lesson_id):
    from .models import Lesson
    try:
        lesson = Lesson.objects.get(pk=lesson_id)
    except Lesson.DoesNotExist:
        return

    if lesson.status == Lesson.Status.COMPLETED:
        return  # Already confirmed by both parties

    if lesson.status == Lesson.Status.DISPUTED:
        return  # Admin handles disputes

    if lesson.status in (Lesson.Status.CONFIRMED, Lesson.Status.PENDING):
        now = timezone.now()
        lesson.auto_confirmed_at = now
        lesson.status = Lesson.Status.COMPLETED
        lesson.save(update_fields=["auto_confirmed_at", "status", "updated_at"])


@shared_task
def check_completed_lessons():
    """Periodic task: trigger confirmation window for lessons that have ended."""
    from .models import Lesson
    now = timezone.now()
    ended_lessons = Lesson.objects.filter(
        status=Lesson.Status.CONFIRMED,
        confirmation_deadline__isnull=True,
    )
    for lesson in ended_lessons:
        if lesson.ends_at <= now:
            schedule_lesson_confirmation.delay(lesson.pk)
