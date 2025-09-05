from pydantic import BaseModel

# === Request Schemas ===
class UserRegister(BaseModel):
    username: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str