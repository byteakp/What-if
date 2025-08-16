from pinecone import Pinecone
from app.core.config import settings
import hashlib
from typing import Optional

# NOTE: This file remains unchanged as it only interacts with Pinecone.
# For a production app, you would use a real embedding model to generate vectors.
# The simulated vectors here are for demonstration purposes.

class VectorDBService:
    def __init__(self):
        self.index: Optional[Index] = None

    def set_index(self, index: Index):
        self.index = index

    async def query_similar_context(self, prompt: str, session_id: str, top_k: int = 3) -> str:
        if not self.index:
            return ""
        # Updated vector dimension to 1024 to match llama-text-embed-v2 model
        query_vector = [0.0] * 1024 
        try:
            results = await self.index.query(
                vector=query_vector,
                top_k=top_k,
                filter={"session_id": session_id},
                include_metadata=True
            )
            context = " ".join([res['metadata']['text'] for res in results['matches']])
            return context
        except Exception as e:
            print(f"Error querying Pinecone: {e}")
            return ""

    async def upsert_conversation(self, prompt: str, response: str, session_id: str):
        if not self.index:
            return
        conversation_text = f"User asked: {prompt}. AI responded: {response}"
        vector_id = hashlib.sha256(conversation_text.encode()).hexdigest()
        # Updated vector dimension to 1024 to match llama-text-embed-v2 model
        vector = [0.0] * 1024 
        try:
            await self.index.upsert(
                vectors=[{
                    "id": vector_id,
                    "values": vector,
                    "metadata": {
                        "text": conversation_text,
                        "session_id": session_id
                    }
                }]
            )
        except Exception as e:
            print(f"Error upserting to Pinecone: {e}")

vector_db_service = VectorDBService()
