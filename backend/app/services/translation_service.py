import os
from google import genai

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise RuntimeError("GEMINI_API_KEY is not configured.")

client = genai.Client(api_key=GEMINI_API_KEY)

LANGUAGE_NAMES = {
    "English": "English",
    "Hindi": "Hindi",
    "Kannada": "Kannada"
}


async def translate_text(text: str, target_language: str) -> str:
    if not text.strip():
        return text

    if target_language == "English":
        return text

    language = LANGUAGE_NAMES.get(target_language)

    if not language:
        raise ValueError("Unsupported target language.")

    prompt = f"""
Translate the following AnnaSetu government public-distribution-system
interface text into {language}.

Rules:
- Return ONLY the translated text.
- Preserve numbers exactly.
- Preserve ration-card numbers, transaction IDs, officer codes, FPS IDs,
  phone numbers, currency values, and other identifiers exactly.
- Do not translate names or user-provided data.
- Keep the meaning clear and natural for Indian users.
- Do not add explanations.

Text:
{text}
"""

    response = client.models.generate_content(
        model="gemini-3.5-flash",
        contents=prompt
    )

    translated = response.text

    if not translated:
        raise RuntimeError("Gemini returned an empty translation.")

    return translated.strip()