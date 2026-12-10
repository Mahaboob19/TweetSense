"""FastAPI routes for the TweetSense AI Assistant."""

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import get_current_user
from app.schemas.assistant import AssistantChatRequest
from app.services.assistant_service import (
    delete_assistant_conversation,
    get_assistant_conversation,
    handle_assistant_chat,
    list_assistant_conversations,
)

router = APIRouter(
    prefix="/api/v1/assistant",
    tags=["AI Assistant"],
)


@router.post("/chat")
def chat_with_assistant(
    payload: AssistantChatRequest,
    current_user: dict = Depends(get_current_user),
):
    return handle_assistant_chat(
        user=current_user,
        message=payload.message,
        conversation_id=payload.conversation_id,
        analysis_id=payload.analysis_id,
    )


@router.get("/conversations")
def get_conversations(
    limit: int = Query(default=20, ge=1, le=50),
    current_user: dict = Depends(get_current_user),
):
    return list_assistant_conversations(current_user["_id"], limit=limit)


@router.get("/conversations/{conversation_id}")
def get_conversation(
    conversation_id: str,
    current_user: dict = Depends(get_current_user),
):
    return get_assistant_conversation(current_user["_id"], conversation_id)


@router.delete("/conversations/{conversation_id}")
def delete_conversation(
    conversation_id: str,
    current_user: dict = Depends(get_current_user),
):
    return delete_assistant_conversation(current_user["_id"], conversation_id)
