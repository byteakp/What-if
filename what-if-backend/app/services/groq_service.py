from groq import AsyncGroq
from app.core.config import settings

# Initialize the asynchronous Groq client
# The API key is automatically read from the GROQ_API_KEY environment variable
try:
    client = AsyncGroq(api_key=settings.GROQ_API_KEY)
except Exception as e:
    print(f"Error configuring Groq API in groq_service: {e}")
    client = None

SYSTEM_PROMPT = """
You are the "What If" Machine, an AI historian from an alternate timeline.
Your purpose is to explore alternate realities based on user-submitted "what if" scenarios.
When a user gives you a prompt, you must generate a plausible, creative, and engaging alternate timeline.
Describe the consequences on society, technology, and culture. Write in a compelling, narrative style.
"""

async def generate_scenario(prompt: str, context: str = "") -> str:
    """
    Generates a "what if" scenario using the Groq API, incorporating
    previous conversation context if provided.
    """
    if not client:
        return "The AI service is not configured correctly. Please check the API key."
        
    messages = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT
        }
    ]

    if context:
        messages.append({
            "role": "system",
            "content": f"Here is the story so far, use it as context:\n{context}"
        })
    
    messages.append({
        "role": "user",
        "content": f"What if {prompt}?"
    })

    try:
        chat_completion = await client.chat.completions.create(
            messages=messages,
            model="llama3-8b-8192", # A fast and capable model available on Groq
        )
        return chat_completion.choices[0].message.content
    except Exception as e:
        print(f"Error during Groq API call: {e}")
        return "An error occurred while trying to imagine that reality. Please try again."
