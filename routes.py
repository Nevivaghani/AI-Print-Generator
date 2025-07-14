from fastapi import UploadFile, File, Form, HTTPException, APIRouter
from fastapi.responses import JSONResponse
from io import BytesIO
from PIL import Image
import base64
import os
from google import genai
from google.genai import types
from typing import Optional

router = APIRouter()

# === Configure Gemini ===
os.environ['GOOGLE_API_KEY'] = 'AIzaSyASmUmKUvj_cLPXCQHDwoAxEYG3uFd1b6w'  # replace with your actual key
client = genai.Client()

@router.post("/generate-image/")
async def generate_image_api(
    theme: Optional[str] = Form(None),
    prompt: Optional[str] = Form(None),
    user_text: Optional[str] = Form(None)
):
    # === Construct Prompt Dynamically ===
    theme_section = f"Theme: {theme}\n" if theme else ""
    prompt_section = f"Concept: {prompt}\n" if prompt else ""
    text_emotion_section = f"Try to capture the emotion or message of: \"{user_text}\"\n" if user_text else ""

    tshirt_prompt = f"""
        🎨 You are a world-class illustrator.

        🎯 Objective:
        Create a high-resolution, print-ready vector illustration suitable for premium printing.

        🧠 Concept:
        {"Theme: " + theme if theme else ""}
        {"Idea: " + prompt if prompt else ""}

        🎨 Design Style:
        - Minimalist vector art
        - Soft pastel color palette
        - Clean, centered composition
        - Balanced use of space and negative space

        📐 Technical Requirements:
        - High-contrast and sharp details
        - Transparent or solid neutral background (no clutter)
        - Emotionally expressive but simple
        - Optimized for DTG/screen printing

        📝 Text:
        {"Incorporate the following phrase into the artwork: '" + user_text + "'. It should be integrated naturally into the design using a clean, artistic font." if user_text else "No text required unless implied by the design."}

        💡 Notes:
        Keep the overall feel modern, thoughtful, and unique — not fast fashion. The final image should feel artistic, memorable, and wearable.
        """

    print("🔮 Prompt Sent to Gemini:\n", tshirt_prompt)

    try:
        image_base64_list = []

        for i in range(4):  # Generate 4 image variants
            response = client.models.generate_content(
                model="gemini-2.0-flash-preview-image-generation",
                contents=tshirt_prompt,
                config=types.GenerateContentConfig(
                    response_modalities=["TEXT", "IMAGE"]
                )
            )

            for part in response.candidates[0].content.parts:
                if part.inline_data is not None:
                    img = Image.open(BytesIO(part.inline_data.data)).convert("RGBA")
                    buffer = BytesIO()
                    img.save(buffer, format="PNG")
                    buffer.seek(0)
                    base64_img = base64.b64encode(buffer.read()).decode("utf-8")
                    image_base64_list.append(f"data:image/png;base64,{base64_img}")

        if not image_base64_list:
            raise HTTPException(status_code=500, detail="No images found in responses.")

        return JSONResponse(content={"images": image_base64_list})

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gemini error: {str(e)}")
