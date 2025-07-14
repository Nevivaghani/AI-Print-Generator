from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import router as image_router
import uvicorn

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Replace "*" with your frontend domain in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(image_router, prefix="/image", tags=["Image Generation"])

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
