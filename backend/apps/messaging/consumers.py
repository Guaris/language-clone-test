import json
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.db import database_sync_to_async
from django.db.models import Q
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import TokenError


class ChatConsumer(AsyncJsonWebsocketConsumer):

    async def connect(self):
        conversation_id = self.scope["url_route"]["kwargs"]["conversation_id"]
        self.conversation_id = int(conversation_id)
        self.group_name = f"conversation_{self.conversation_id}"

        # Authenticate via token in query string
        query_string = self.scope.get("query_string", b"").decode()
        token_str = None
        for part in query_string.split("&"):
            if part.startswith("token="):
                token_str = part[len("token="):]
                break

        if not token_str:
            await self.close(code=4001)
            return

        try:
            token = AccessToken(token_str)
            user_id = token["user_id"]
        except (TokenError, KeyError):
            await self.close(code=4001)
            return

        user = await self._get_user(user_id)
        if user is None:
            await self.close(code=4001)
            return

        is_participant = await self._is_participant(user, self.conversation_id)
        if not is_participant:
            await self.close(code=4001)
            return

        self.user = user

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive_json(self, content):
        body = content.get("body", "").strip()
        if not body:
            return

        is_open = await self._conversation_is_open(self.conversation_id)
        if not is_open:
            await self.send_json({"error": "subscription_expired"})
            return

        message = await self._save_message(self.user, self.conversation_id, body)

        await self.channel_layer.group_send(
            self.group_name,
            {
                "type": "chat.message",
                "message": {
                    "id": message.id,
                    "sender": {
                        "id": self.user.id,
                        "full_name": self.user.full_name,
                        "avatar": self.user.avatar.url if self.user.avatar else None,
                    },
                    "body": message.body,
                    "created_at": message.created_at.isoformat(),
                    "read_at": None,
                },
            },
        )

    async def chat_message(self, event):
        await self.send_json(event["message"])

    @database_sync_to_async
    def _get_user(self, user_id):
        from django.contrib.auth import get_user_model
        User = get_user_model()
        try:
            return User.objects.get(pk=user_id)
        except User.DoesNotExist:
            return None

    @database_sync_to_async
    def _is_participant(self, user, conversation_id):
        from .models import Conversation
        return Conversation.objects.filter(
            Q(participant_1=user) | Q(participant_2=user),
            pk=conversation_id,
        ).exists()

    @database_sync_to_async
    def _conversation_is_open(self, conversation_id):
        from .models import Conversation
        from .utils import conversation_is_open
        try:
            conversation = Conversation.objects.select_related("text_subscription").get(pk=conversation_id)
        except Conversation.DoesNotExist:
            return False
        return conversation_is_open(conversation)

    @database_sync_to_async
    def _save_message(self, user, conversation_id, body):
        from .models import Conversation, Message
        conversation = Conversation.objects.get(pk=conversation_id)
        return Message.objects.create(
            conversation=conversation,
            sender=user,
            body=body,
        )
