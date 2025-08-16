from pydantic_settings import BaseSettings
import os

class Settings(BaseSettings):
    """
    Manages application settings and loads environment variables.
    Pydantic automatically reads from the .env file.
    """
    GROQ_API_KEY: str # Changed from GOOGLE_API_KEY
    PINECONE_API_KEY: str
    PINECONE_INDEX_HOST: str

    class Config:
        env_file = ".env"

# Create a single, reusable instance of the settings
settings = Settings()
