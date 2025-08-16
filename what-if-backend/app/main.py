from fastapi import FastAPI
from contextlib import asynccontextmanager
from pinecone import Pinecone
from app.api.v1.endpoints import what_if
from app.core.config import settings
from app.services.vector_db import vector_db_service

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("INFO:     Initializing Pinecone connection...")
    try:
        pc = Pinecone(api_key=settings.PINECONE_API_KEY)
        index = pc.Index(host=settings.PINECONE_INDEX_HOST)
        vector_db_service.set_index(index)
        print("INFO:     Pinecone connection successful.")
    except Exception as e:
        print(f"ERROR:    Could not initialize Pinecone: {e}")
    
    yield
    
    print("INFO:     Shutting down application.")

app = FastAPI(
    title="The 'What If' Machine API (Groq Edition)",
    lifespan=lifespan
)

app.include_router(what_if.router, prefix="/api/v1/what-if", tags=["What If"])

@app.get("/", tags=["Health Check"])
async def read_root():
    return {"status": "The 'What If' Machine is online and ready to bend reality at high speed."}

