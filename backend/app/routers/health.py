from datetime import datetime

from fastapi import APIRouter
from openai import AsyncOpenAI

from app.config import DEEPSEEK_API_KEY, DEEPSEEK_BASE_URL

router = APIRouter(prefix="/api/health", tags=["health"])


@router.get("")
async def health_check():
    return {
        "status": "ok",
        "timestamp": datetime.now().isoformat(),
    }


@router.get("/llm")
async def health_llm():
    if not DEEPSEEK_API_KEY:
        return {
            "status": "error",
            "message": "DEEPSEEK_API_KEY not configured",
        }

    try:
        client = AsyncOpenAI(api_key=DEEPSEEK_API_KEY, base_url=DEEPSEEK_BASE_URL)
        response = await client.chat.completions.create(
            model="deepseek-chat",
            messages=[{"role": "user", "content": "hi"}],
            max_tokens=5,
        )
        return {
            "status": "ok",
            "model": response.model,
            "message": "DeepSeek API connection successful",
        }
    except Exception as e:
        return {
            "status": "error",
            "message": f"DeepSeek API connection failed: {str(e)}",
        }
