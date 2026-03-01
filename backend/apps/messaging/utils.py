from .models import TextLessonSubscription


def conversation_is_open(conversation) -> bool:
    """Free-form threads are always open. Subscription threads require an active sub."""
    try:
        sub = conversation.text_subscription
    except TextLessonSubscription.DoesNotExist:
        return True  # no subscription attached = free thread
    return sub.is_currently_active
