from fastapi import UploadFile, File, Form, HTTPException, APIRouter, Request
from fastapi.responses import JSONResponse
from io import BytesIO
from PIL import Image
import base64
import os
import requests
from google import genai
from google.genai import types
from typing import Optional
import dotenv

# make backend more better
# Add removebg thing - Done
# add maniquine thing
# add front and back print thing - is not woking properly 

router = APIRouter()

# === Configure Gemini ===
dotenv.load_dotenv()
GROQ_API_KEY = os.getenv("GOOGLE_API_KEY")
REMOVE_BG_API_KEY = os.getenv("REMOVE_BG_API_KEY")
client = genai.Client()


def remove_bg_from_base64(base64_img: str) -> str:
    """
    Calls remove.bg API to remove background from a base64 PNG image.
    Returns a new base64 string with the background removed, or the original if failed.
    """
    if not REMOVE_BG_API_KEY:
        return base64_img
    try:
        response = requests.post(
            "https://api.remove.bg/v1.0/removebg",
            data={"image_file_b64": base64_img, "size": "auto"},
            headers={"X-Api-Key": REMOVE_BG_API_KEY},
        )
        if response.status_code == 200:
            return base64.b64encode(response.content).decode("utf-8")
        else:
            print(f"remove.bg error: {response.status_code} {response.text}")
            return base64_img
    except Exception as e:
        print(f"remove.bg exception: {e}")
        return base64_img


@router.post("/generate-image/")
async def generate_image_api(
    theme: Optional[str] = Form(None),
    prompt: Optional[str] = Form(None),
    user_text: Optional[str] = Form(None),
    remove_bg: Optional[bool] = Form(False)
):
    # === Construct Prompt Dynamically ===
    theme_section = f"Theme: {theme}\n" if theme else ""
    prompt_section = f"Concept: {prompt}\n" if prompt else ""
    text_emotion_section = f"Try to capture the emotion or message of: \"{user_text}\"\n" if user_text else ""

    # Front prompt
    tshirt_prompt_front = f"""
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

    # Back prompt (matching, simpler, symbolic)
    tshirt_prompt_back = f"""
        🎨 You are a world-class illustrator.

        🎯 Objective:
        Create a matching but smaller, simpler, and more minimalist and more suitable with little font design for the BACK. It should complement the front design, but not repeat it. Use a symbol, icon, or minimal element inspired by the front.

        🧠 Concept:
        {"Theme: " + theme if theme else ""}
        {"Idea: " + prompt if prompt else ""}

        📐 Technical Requirements:
        - High-contrast and sharp details
        - Transparent or solid neutral background (no clutter)
        - Optimized for DTG/screen printing

        📝 Text:
        {"If the front has text, use  a single word from the phrase."}

        💡 Notes:
        The back design should feel like a subtle, matching accent to the front. It should not overpower or duplicate the front design.
        """

    print("🔮 Prompt Sent to Gemini (FRONT):\n", tshirt_prompt_front)
    print("🔮 Prompt Sent to Gemini (BACK):\n", tshirt_prompt_back)

    try:
        images_list = []

        for i in range(4):  # Generate 4 image variants
            # --- FRONT ---
            response_front = client.models.generate_content(
                model="gemini-2.0-flash-preview-image-generation",
                contents=tshirt_prompt_front,
                config=types.GenerateContentConfig(
                    response_modalities=["TEXT", "IMAGE"]
                )
            )
            front_img_b64 = None
            if response_front and response_front.candidates and response_front.candidates[0].content and hasattr(response_front.candidates[0].content, "parts"):
                for part in response_front.candidates[0].content.parts:
                    if part.inline_data is not None:
                        img = Image.open(BytesIO(part.inline_data.data)).convert("RGBA")
                        buffer = BytesIO()
                        img.save(buffer, format="PNG")
                        buffer.seek(0)
                        base64_img = base64.b64encode(buffer.read()).decode("utf-8")
                        if remove_bg:
                            base64_img = remove_bg_from_base64(base64_img)
                        front_img_b64 = f"data:image/png;base64,{base64_img}"
                        break

            # --- BACK ---
            response_back = client.models.generate_content(
                model="gemini-2.0-flash-preview-image-generation",
                contents=tshirt_prompt_back,
                config=types.GenerateContentConfig(
                    response_modalities=["TEXT", "IMAGE"]
                )
            )
            back_img_b64 = None
            if response_back and response_back.candidates and response_back.candidates[0].content and hasattr(response_back.candidates[0].content, "parts"):
                for part in response_back.candidates[0].content.parts:
                    if part.inline_data is not None:
                        img = Image.open(BytesIO(part.inline_data.data)).convert("RGBA")
                        buffer = BytesIO()
                        img.save(buffer, format="PNG")
                        buffer.seek(0)
                        base64_img = base64.b64encode(buffer.read()).decode("utf-8")
                        if remove_bg:
                            base64_img = remove_bg_from_base64(base64_img)
                        back_img_b64 = f"data:image/png;base64,{base64_img}"
                        break

            if front_img_b64 and back_img_b64:
                images_list.append({"front": front_img_b64, "back": back_img_b64})

        if not images_list:
            raise HTTPException(status_code=500, detail="No images found in responses.")

        return JSONResponse(content={"images": images_list})

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gemini error: {str(e)}")


@router.post("/remove-bg/")
async def remove_bg_api(request: Request):
    try:
        data = await request.json()
        base64_img = data.get("image")
        if not base64_img:
            raise HTTPException(status_code=400, detail="No image provided.")
        # Remove data URL prefix if present
        if base64_img.startswith("data:image"):
            base64_img = base64_img.split(",", 1)[-1]
        result_base64 = remove_bg_from_base64(base64_img)
        return {"image": f"data:image/png;base64,{result_base64}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"remove.bg error: {str(e)}")
