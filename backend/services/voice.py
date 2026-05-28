import os
import tempfile

import httpx

from config import settings


async def transcribe_audio(audio_bytes: bytes) -> str:
    """Transcribe audio using OpenAI Whisper."""
    try:
        import whisper

        model = whisper.load_model("base")

        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp.write(audio_bytes)
            tmp_path = tmp.name

        try:
            result = model.transcribe(tmp_path)
            return result.get("text", "")
        finally:
            os.unlink(tmp_path)
    except Exception as e:
        raise RuntimeError(f"Transcription failed: {e}")


async def synthesize_speech(text: str) -> bytes:
    """Synthesize speech using Cartesia API."""
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            response = await client.post(
                "https://api.cartesia.ai/tts/bytes",
                headers={
                    "X-API-Key": settings.CARTESIA_API_KEY,
                    "Cartesia-Version": "2024-06-10",
                    "Content-Type": "application/json",
                },
                json={
                    "transcript": text,
                    "model_id": "sonic-english",
                    "voice": {
                        "mode": "id",
                        "id": "a0e99841-438c-4a64-b679-ae501e7d6091",
                    },
                    "output_format": {
                        "container": "wav",
                        "encoding": "pcm_f32le",
                        "sample_rate": 44100,
                    },
                },
            )
            response.raise_for_status()
            return response.content
    except Exception as e:
        raise RuntimeError(f"Speech synthesis failed: {e}")
