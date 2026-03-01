from celery import shared_task
from django.utils import timezone
from .models import TextLessonSubscription, UsageEvent


@shared_task
def expire_text_lesson_subscriptions():
    now = timezone.now()
    subs = TextLessonSubscription.objects.filter(status="active", expires_at__lte=now).select_related("plan")
    for sub in subs:
        sub.status = TextLessonSubscription.STATUS_EXPIRED
        sub.save(update_fields=["status"])
        UsageEvent.objects.create(
            type="text_lesson.expired",
            subject=str(sub.student_id),
            subscription=sub,
            data={"plan_id": sub.plan_id, "teacher_id": sub.plan.teacher_id},
        )
