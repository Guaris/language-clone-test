from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken
from channels.testing import WebsocketCommunicator
from channels.routing import URLRouter

from apps.users.models import User
from apps.lessons.models import Lesson
from apps.teachers.models import TeacherProfile, Language
from .models import Conversation, Message
from .routing import websocket_urlpatterns

# Route directly to consumer, bypassing AllowedHostsOriginValidator
# (the validator is for browser-origin security; not relevant for unit tests)
_test_app = URLRouter(websocket_urlpatterns)


def make_user(email, first="Test", last="User", role="student"):
    return User.objects.create_user(
        email=email,
        password="pass1234",
        first_name=first,
        last_name=last,
        role=role,
    )


def auth(client, user):
    token = str(AccessToken.for_user(user))
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")


# ---------------------------------------------------------------------------
# Model tests
# ---------------------------------------------------------------------------

class ConversationModelTests(TestCase):

    def setUp(self):
        self.alice = make_user("alice@test.com", "Alice", "A")
        self.bob = make_user("bob@test.com", "Bob", "B")
        self.carol = make_user("carol@test.com", "Carol", "C")

    def test_get_or_create_normalises_participant_order(self):
        """participant_1 always has the lower id regardless of call order."""
        conv, created = Conversation.get_or_create_for(self.alice, self.bob)
        self.assertTrue(created)
        self.assertLess(conv.participant_1.id, conv.participant_2.id)

    def test_get_or_create_is_idempotent(self):
        """Calling twice with the same pair returns the same conversation."""
        conv1, _ = Conversation.get_or_create_for(self.alice, self.bob)
        conv2, created = Conversation.get_or_create_for(self.bob, self.alice)
        self.assertFalse(created)
        self.assertEqual(conv1.pk, conv2.pk)

    def test_lesson_thread_is_separate_from_free_form(self):
        """A lesson conversation is distinct from the free-form thread."""
        lang = Language.objects.create(code="en", name="English")
        tp = TeacherProfile.objects.create(user=self.alice, hourly_rate="20.00")
        lesson = Lesson.objects.create(
            student=self.bob,
            teacher=tp,
            language=lang,
            scheduled_at=timezone.now(),
        )
        free, _ = Conversation.get_or_create_for(self.alice, self.bob)
        linked, _ = Conversation.get_or_create_for(self.alice, self.bob, lesson=lesson)
        self.assertNotEqual(free.pk, linked.pk)

    def test_two_lesson_threads_for_same_lesson_are_deduplicated(self):
        """get_or_create_for with same lesson always returns one conversation."""
        lang = Language.objects.create(code="en", name="English")
        tp = TeacherProfile.objects.create(user=self.alice, hourly_rate="20.00")
        lesson = Lesson.objects.create(
            student=self.bob,
            teacher=tp,
            language=lang,
            scheduled_at=timezone.now(),
        )
        conv1, _ = Conversation.get_or_create_for(self.alice, self.bob, lesson=lesson)
        conv2, created = Conversation.get_or_create_for(self.bob, self.alice, lesson=lesson)
        self.assertFalse(created)
        self.assertEqual(conv1.pk, conv2.pk)


# ---------------------------------------------------------------------------
# REST API — Conversations
# ---------------------------------------------------------------------------

class ConversationAPITests(TestCase):

    def setUp(self):
        self.client = APIClient()
        self.alice = make_user("alice@test.com", "Alice", "A")
        self.bob = make_user("bob@test.com", "Bob", "B")
        self.carol = make_user("carol@test.com", "Carol", "C")

    def test_unauthenticated_request_is_rejected(self):
        r = self.client.get("/api/messaging/conversations/")
        self.assertEqual(r.status_code, 401)

    def test_create_conversation(self):
        auth(self.client, self.alice)
        r = self.client.post(
            "/api/messaging/conversations/",
            {"other_user_id": self.bob.id},
        )
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["other_user"]["id"], self.bob.id)
        self.assertIsNone(r.data["lesson"])

    def test_create_conversation_is_idempotent(self):
        auth(self.client, self.alice)
        r1 = self.client.post("/api/messaging/conversations/", {"other_user_id": self.bob.id})
        r2 = self.client.post("/api/messaging/conversations/", {"other_user_id": self.bob.id})
        self.assertEqual(r1.data["id"], r2.data["id"])
        self.assertEqual(Conversation.objects.count(), 1)

    def test_create_requires_other_user_id(self):
        auth(self.client, self.alice)
        r = self.client.post("/api/messaging/conversations/", {})
        self.assertEqual(r.status_code, 400)

    def test_list_returns_only_own_conversations(self):
        auth(self.client, self.alice)
        self.client.post("/api/messaging/conversations/", {"other_user_id": self.bob.id})
        self.client.post("/api/messaging/conversations/", {"other_user_id": self.carol.id})
        # Bob↔Carol — Alice should not see this
        Conversation.get_or_create_for(self.bob, self.carol)

        r = self.client.get("/api/messaging/conversations/")
        self.assertEqual(r.status_code, 200)
        ids = [c["id"] for c in r.data]
        self.assertEqual(len(ids), 2)
        convs = Conversation.objects.filter(id__in=ids)
        for conv in convs:
            self.assertIn(self.alice, [conv.participant_1, conv.participant_2])

    def test_list_is_plain_array_not_paginated(self):
        auth(self.client, self.alice)
        r = self.client.get("/api/messaging/conversations/")
        self.assertIsInstance(r.data, list)

    def test_other_user_sees_same_conversation(self):
        auth(self.client, self.alice)
        r1 = self.client.post("/api/messaging/conversations/", {"other_user_id": self.bob.id})

        auth(self.client, self.bob)
        r2 = self.client.get("/api/messaging/conversations/")
        self.assertEqual(len(r2.data), 1)
        self.assertEqual(r2.data[0]["id"], r1.data["id"])

    def test_cannot_access_other_users_conversation(self):
        conv, _ = Conversation.get_or_create_for(self.alice, self.bob)
        auth(self.client, self.carol)
        r = self.client.get(f"/api/messaging/conversations/{conv.id}/")
        self.assertEqual(r.status_code, 404)


# ---------------------------------------------------------------------------
# REST API — Messages
# ---------------------------------------------------------------------------

class MessageAPITests(TestCase):

    def setUp(self):
        self.client = APIClient()
        self.alice = make_user("alice@test.com", "Alice", "A")
        self.bob = make_user("bob@test.com", "Bob", "B")
        self.carol = make_user("carol@test.com", "Carol", "C")
        self.conv, _ = Conversation.get_or_create_for(self.alice, self.bob)

    def _url(self, suffix=""):
        return f"/api/messaging/conversations/{self.conv.id}/messages/{suffix}"

    def test_send_message(self):
        auth(self.client, self.alice)
        r = self.client.post(self._url(), {"body": "Hello!"})
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.data["body"], "Hello!")
        self.assertEqual(r.data["sender"]["id"], self.alice.id)
        self.assertIsNone(r.data["read_at"])

    def test_both_participants_can_send(self):
        auth(self.client, self.alice)
        self.client.post(self._url(), {"body": "Hi Bob"})
        auth(self.client, self.bob)
        r = self.client.post(self._url(), {"body": "Hi Alice"})
        self.assertEqual(r.status_code, 201)
        self.assertEqual(Message.objects.count(), 2)

    def test_non_participant_cannot_send(self):
        auth(self.client, self.carol)
        r = self.client.post(self._url(), {"body": "Sneaky"})
        self.assertEqual(r.status_code, 404)

    def test_non_participant_cannot_read(self):
        auth(self.client, self.carol)
        r = self.client.get(self._url())
        self.assertEqual(r.status_code, 404)

    def test_message_list_is_oldest_first(self):
        auth(self.client, self.alice)
        self.client.post(self._url(), {"body": "First"})
        self.client.post(self._url(), {"body": "Second"})
        r = self.client.get(self._url())
        bodies = [m["body"] for m in r.data["results"]]
        self.assertEqual(bodies, ["First", "Second"])

    def test_message_list_is_paginated(self):
        auth(self.client, self.alice)
        r = self.client.get(self._url())
        self.assertIn("count", r.data)
        self.assertIn("results", r.data)


# ---------------------------------------------------------------------------
# REST API — Unread count & mark read
# ---------------------------------------------------------------------------

class UnreadTests(TestCase):

    def setUp(self):
        self.client = APIClient()
        self.alice = make_user("alice@test.com", "Alice", "A")
        self.bob = make_user("bob@test.com", "Bob", "B")
        self.conv, _ = Conversation.get_or_create_for(self.alice, self.bob)

    def _send(self, user, body):
        Message.objects.create(conversation=self.conv, sender=user, body=body)

    def test_unread_count_zero_initially(self):
        auth(self.client, self.alice)
        r = self.client.get("/api/messaging/unread-count/")
        self.assertEqual(r.data["unread_count"], 0)

    def test_unread_count_counts_messages_not_sent_by_me(self):
        self._send(self.bob, "Hey")
        self._send(self.bob, "You there?")
        auth(self.client, self.alice)
        r = self.client.get("/api/messaging/unread-count/")
        self.assertEqual(r.data["unread_count"], 2)

    def test_own_messages_dont_count_as_unread(self):
        self._send(self.alice, "I sent this")
        auth(self.client, self.alice)
        r = self.client.get("/api/messaging/unread-count/")
        self.assertEqual(r.data["unread_count"], 0)

    def test_mark_read_clears_unread_count(self):
        self._send(self.bob, "Hello")
        self._send(self.bob, "Anyone?")

        auth(self.client, self.alice)
        self.client.post(f"/api/messaging/conversations/{self.conv.id}/read/")
        r = self.client.get("/api/messaging/unread-count/")
        self.assertEqual(r.data["unread_count"], 0)

    def test_mark_read_does_not_affect_senders_unread(self):
        """Alice marking read shouldn't change Bob's unread count."""
        self._send(self.alice, "Hi Bob")
        auth(self.client, self.alice)
        self.client.post(f"/api/messaging/conversations/{self.conv.id}/read/")

        auth(self.client, self.bob)
        r = self.client.get("/api/messaging/unread-count/")
        self.assertEqual(r.data["unread_count"], 1)

    def test_mark_read_only_affects_target_conversation(self):
        carol = make_user("carol@test.com", "Carol", "C")
        conv2, _ = Conversation.get_or_create_for(self.alice, carol)
        self._send(self.bob, "Unread from Bob")
        Message.objects.create(conversation=conv2, sender=carol, body="Unread from Carol")

        auth(self.client, self.alice)
        self.client.post(f"/api/messaging/conversations/{self.conv.id}/read/")
        r = self.client.get("/api/messaging/unread-count/")
        self.assertEqual(r.data["unread_count"], 1)  # Carol's message still unread

    def test_conversation_serializer_includes_unread_count(self):
        self._send(self.bob, "Hey")
        auth(self.client, self.alice)
        r = self.client.get("/api/messaging/conversations/")
        self.assertEqual(r.data[0]["unread_count"], 1)


# ---------------------------------------------------------------------------
# WebSocket consumer tests
# ---------------------------------------------------------------------------

class ChatConsumerTests(TestCase):

    def setUp(self):
        self.alice = make_user("alice@test.com", "Alice", "A")
        self.bob = make_user("bob@test.com", "Bob", "B")
        self.carol = make_user("carol@test.com", "Carol", "C")
        self.conv, _ = Conversation.get_or_create_for(self.alice, self.bob)

    def _token(self, user):
        return str(AccessToken.for_user(user))

    def _url(self, conv_id=None):
        cid = conv_id if conv_id is not None else self.conv.id
        return f"ws/messaging/{cid}/"

    async def _connect(self, user, conv_id=None):
        token = self._token(user)
        url = self._url(conv_id) + f"?token={token}"
        comm = WebsocketCommunicator(_test_app, url)
        connected, subprotocol = await comm.connect()
        return comm, connected

    async def test_valid_participant_can_connect(self):
        comm, connected = await self._connect(self.alice)
        self.assertTrue(connected)
        await comm.disconnect()

    async def test_missing_token_is_rejected(self):
        comm = WebsocketCommunicator(_test_app, self._url())
        connected, code = await comm.connect()
        self.assertFalse(connected)

    async def test_invalid_token_is_rejected(self):
        comm = WebsocketCommunicator(_test_app, self._url() + "?token=notavalidtoken")
        connected, code = await comm.connect()
        self.assertFalse(connected)

    async def test_non_participant_is_rejected(self):
        """Carol is not in the Alice↔Bob conversation."""
        comm, connected = await self._connect(self.carol)
        self.assertFalse(connected)
        await comm.disconnect()

    async def test_message_is_broadcast_to_both_participants(self):
        comm_a, _ = await self._connect(self.alice)
        comm_b, _ = await self._connect(self.bob)

        await comm_a.send_json_to({"body": "Hello Bob!"})

        # Alice gets her own echo
        msg_a = await comm_a.receive_json_from()
        self.assertEqual(msg_a["body"], "Hello Bob!")
        self.assertEqual(msg_a["sender"]["id"], self.alice.id)

        # Bob receives it in real-time
        msg_b = await comm_b.receive_json_from()
        self.assertEqual(msg_b["body"], "Hello Bob!")

        await comm_a.disconnect()
        await comm_b.disconnect()

    async def test_message_is_persisted_to_database(self):
        comm, _ = await self._connect(self.alice)
        await comm.send_json_to({"body": "Persisted?"})
        await comm.receive_json_from()  # consume the echo

        from channels.db import database_sync_to_async
        count = await database_sync_to_async(
            lambda: Message.objects.filter(conversation=self.conv, body="Persisted?").count()
        )()
        self.assertEqual(count, 1)
        await comm.disconnect()

    async def test_empty_body_is_ignored(self):
        comm, _ = await self._connect(self.alice)
        await comm.send_json_to({"body": "   "})
        self.assertTrue(await comm.receive_nothing())
        await comm.disconnect()

    async def test_sender_full_name_uses_full_name_property(self):
        """Regression: custom User has no get_full_name(); must use .full_name."""
        comm_a, _ = await self._connect(self.alice)
        comm_b, _ = await self._connect(self.bob)

        await comm_a.send_json_to({"body": "name check"})
        await comm_a.receive_json_from()  # consume echo
        msg = await comm_b.receive_json_from()
        self.assertEqual(msg["sender"]["full_name"], self.alice.full_name)

        await comm_a.disconnect()
        await comm_b.disconnect()
