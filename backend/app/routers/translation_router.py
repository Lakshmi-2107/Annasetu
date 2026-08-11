from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services.translation_service import translate_text

router = APIRouter(
    prefix="/api/ai",
    tags=["AI Translation"]
)


class TranslationRequest(BaseModel):
    text: str
    target_language: str


@router.post("/translate")
async def translate(request: TranslationRequest):
    try:
        translated = await translate_text(
            request.text,
            request.target_language
        )

        return {
            "success": True,
            "translation": translated,
            "language": request.target_language
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        print("Translation error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to translate text."
        )