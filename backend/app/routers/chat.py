import json
from datetime import datetime

from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from openai import AsyncOpenAI
from pydantic import BaseModel
from sqlalchemy import select

from app.config import DEEPSEEK_API_KEY, DEEPSEEK_BASE_URL, DEEPSEEK_MODEL
from app.models.database import async_session, Conversation, Message

router = APIRouter(prefix="/api/chat", tags=["chat"])

client = AsyncOpenAI(api_key=DEEPSEEK_API_KEY, base_url=DEEPSEEK_BASE_URL)


class ChatRequest(BaseModel):
    conversation_id: str | None = None
    message: str
    thinking_enabled: bool = True
    reasoning_effort: str = "high"
    temperature: float | None = None
    max_tokens: int | None = None
    system_prompt: str | None = None


async def generate_title(user_message: str, assistant_content: str) -> str:
    """Use LLM to generate a short conversation title."""
    try:
        response = await client.chat.completions.create(
            model=DEEPSEEK_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": "根据以下对话内容，生成一个简短的中文标题（不超过10个字，不要加标点符号）。只输出标题本身。",
                },
                {
                    "role": "user",
                    "content": f"用户: {user_message}\n助手: {assistant_content[:200]}",
                },
            ],
            max_tokens=20,
            extra_body={"thinking": {"type": "disabled"}},
        )
        title = response.choices[0].message.content.strip()
        return title[:20] if title else user_message[:20]
    except Exception:
        return user_message[:20]


@router.post("")
async def chat(request: ChatRequest):
    # Load or create conversation
    async with async_session() as session:
        conversation_id = request.conversation_id
        if conversation_id:
            result = await session.execute(
                select(Conversation).where(Conversation.id == conversation_id)
            )
            conv = result.scalar_one_or_none()
            if not conv:
                conv = Conversation(thinking_enabled=request.thinking_enabled)
                session.add(conv)
                await session.commit()
                await session.refresh(conv)
                conversation_id = conv.id
        else:
            conv = Conversation(thinking_enabled=request.thinking_enabled)
            session.add(conv)
            await session.commit()
            await session.refresh(conv)
            conversation_id = conv.id

        # Load message history
        msg_result = await session.execute(
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(Message.created_at)
        )
        history_messages = msg_result.scalars().all()

        api_messages = []

        # Add system prompt if provided
        if request.system_prompt:
            api_messages.append({"role": "system", "content": request.system_prompt})

        for m in history_messages:
            msg_dict = {"role": m.role, "content": m.content}
            if m.role == "assistant" and m.reasoning_content:
                msg_dict["reasoning_content"] = m.reasoning_content
            api_messages.append(msg_dict)

        api_messages.append({"role": "user", "content": request.message})

        # Save user message
        user_msg = Message(
            conversation_id=conversation_id,
            role="user",
            content=request.message,
        )
        session.add(user_msg)
        conv.updated_at = datetime.utcnow()
        await session.commit()

        is_first_message = len(history_messages) == 0

    thinking_enabled = request.thinking_enabled
    final_conversation_id = conversation_id
    user_message_text = request.message

    async def generate():
        reasoning_content = ""
        content = ""

        try:
            kwargs = {
                "model": DEEPSEEK_MODEL,
                "messages": api_messages,
                "stream": True,
            }

            if thinking_enabled:
                kwargs["reasoning_effort"] = request.reasoning_effort
                kwargs["extra_body"] = {"thinking": {"type": "enabled"}}
            else:
                kwargs["extra_body"] = {"thinking": {"type": "disabled"}}

            if request.temperature is not None:
                kwargs["temperature"] = request.temperature
            if request.max_tokens is not None:
                kwargs["max_tokens"] = request.max_tokens

            response = await client.chat.completions.create(**kwargs)

            async for chunk in response:
                if not chunk.choices:
                    continue

                choice = chunk.choices[0]
                delta = choice.delta

                if hasattr(delta, "reasoning_content") and delta.reasoning_content:
                    reasoning_content += delta.reasoning_content
                    data = json.dumps({"type": "reasoning", "text": delta.reasoning_content})
                    yield f"data: {data}\n\n"

                if hasattr(delta, "content") and delta.content:
                    content += delta.content
                    data = json.dumps({"type": "content", "text": delta.content})
                    yield f"data: {data}\n\n"

                if choice.finish_reason == "stop":
                    usage_info = None
                    if hasattr(chunk, "usage") and chunk.usage:
                        usage_info = {
                            "total_tokens": chunk.usage.total_tokens,
                            "prompt_tokens": chunk.usage.prompt_tokens,
                            "completion_tokens": chunk.usage.completion_tokens,
                        }
                        if hasattr(chunk.usage, "completion_tokens_details") and chunk.usage.completion_tokens_details:
                            usage_info["reasoning_tokens"] = chunk.usage.completion_tokens_details.reasoning_tokens
                    data = json.dumps({"type": "done", "usage": usage_info})
                    yield f"data: {data}\n\n"

        except Exception as e:
            data = json.dumps({"type": "error", "message": str(e)})
            yield f"data: {data}\n\n"
            return

        # Save assistant message and generate title
        async with async_session() as save_session:
            assistant_msg = Message(
                conversation_id=final_conversation_id,
                role="assistant",
                content=content,
                reasoning_content=reasoning_content if reasoning_content else None,
            )
            save_session.add(assistant_msg)

            result = await save_session.execute(
                select(Conversation).where(Conversation.id == final_conversation_id)
            )
            save_conv = result.scalar_one_or_none()

            if save_conv and is_first_message and save_conv.title == "新对话":
                title = await generate_title(user_message_text, content)
                save_conv.title = title
                save_conv.updated_at = datetime.utcnow()

            await save_session.commit()

        data = json.dumps({"type": "conversation_id", "id": final_conversation_id})
        yield f"data: {data}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")
