from datetime import datetime

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.models.database import async_session, Conversation, Message

router = APIRouter(prefix="/api/conversations", tags=["conversations"])


class ConversationCreate(BaseModel):
    title: str = "新对话"
    thinking_enabled: bool = True


class ConversationUpdate(BaseModel):
    title: str | None = None
    thinking_enabled: bool | None = None


class MessageResponse(BaseModel):
    id: str
    role: str
    content: str
    reasoning_content: str | None = None
    created_at: str


class ConversationResponse(BaseModel):
    id: str
    title: str
    thinking_enabled: bool
    created_at: str
    updated_at: str


class ConversationDetailResponse(ConversationResponse):
    messages: list[MessageResponse]


@router.get("", response_model=list[ConversationResponse])
async def list_conversations():
    async with async_session() as session:
        result = await session.execute(
            select(Conversation).order_by(Conversation.updated_at.desc())
        )
        conversations = result.scalars().all()
        return [
            ConversationResponse(
                id=c.id,
                title=c.title,
                thinking_enabled=c.thinking_enabled,
                created_at=c.created_at.isoformat(),
                updated_at=c.updated_at.isoformat(),
            )
            for c in conversations
        ]


@router.post("", response_model=ConversationResponse)
async def create_conversation(body: ConversationCreate):
    async with async_session() as session:
        conv = Conversation(title=body.title, thinking_enabled=body.thinking_enabled)
        session.add(conv)
        await session.commit()
        await session.refresh(conv)
        return ConversationResponse(
            id=conv.id,
            title=conv.title,
            thinking_enabled=conv.thinking_enabled,
            created_at=conv.created_at.isoformat(),
            updated_at=conv.updated_at.isoformat(),
        )


@router.get("/{conversation_id}", response_model=ConversationDetailResponse)
async def get_conversation(conversation_id: str):
    async with async_session() as session:
        result = await session.execute(
            select(Conversation)
            .where(Conversation.id == conversation_id)
            .options(selectinload(Conversation.messages))
        )
        conv = result.scalar_one_or_none()
        if not conv:
            raise HTTPException(status_code=404, detail="Conversation not found")

        sorted_messages = sorted(conv.messages, key=lambda m: m.created_at)
        return ConversationDetailResponse(
            id=conv.id,
            title=conv.title,
            thinking_enabled=conv.thinking_enabled,
            created_at=conv.created_at.isoformat(),
            updated_at=conv.updated_at.isoformat(),
            messages=[
                MessageResponse(
                    id=m.id,
                    role=m.role,
                    content=m.content,
                    reasoning_content=m.reasoning_content,
                    created_at=m.created_at.isoformat(),
                )
                for m in sorted_messages
            ],
        )


@router.put("/{conversation_id}", response_model=ConversationResponse)
async def update_conversation(conversation_id: str, body: ConversationUpdate):
    async with async_session() as session:
        result = await session.execute(
            select(Conversation).where(Conversation.id == conversation_id)
        )
        conv = result.scalar_one_or_none()
        if not conv:
            raise HTTPException(status_code=404, detail="Conversation not found")

        if body.title is not None:
            conv.title = body.title
        if body.thinking_enabled is not None:
            conv.thinking_enabled = body.thinking_enabled
        conv.updated_at = datetime.utcnow()
        await session.commit()
        await session.refresh(conv)

        return ConversationResponse(
            id=conv.id,
            title=conv.title,
            thinking_enabled=conv.thinking_enabled,
            created_at=conv.created_at.isoformat(),
            updated_at=conv.updated_at.isoformat(),
        )


@router.delete("/{conversation_id}")
async def delete_conversation(conversation_id: str):
    async with async_session() as session:
        result = await session.execute(
            select(Conversation).where(Conversation.id == conversation_id)
        )
        conv = result.scalar_one_or_none()
        if not conv:
            raise HTTPException(status_code=404, detail="Conversation not found")

        await session.delete(conv)
        await session.commit()
        return {"status": "ok"}
