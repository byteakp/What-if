rom fastapi import APIRouter, HTTPException
from app.schemas.what_if import WhatIfRequest, WhatIfResponse
from app.services import groq_service, vector_db # Changed gemini_service to groq_service

router = APIRouter()

@router.post("/", response_model=WhatIfResponse)
async def generate_what_if_scenario(request: WhatIfRequest):
    """
    This is the main endpoint for the "What If" Machine.
    It takes a prompt and session_id, gets context from the vector DB,
    generates a new scenario with Groq, stores the new turn in the DB,
    and returns the result.
    """
    if not request.prompt or not request.session_id:
        raise HTTPException(status_code=400, detail="Prompt and session_id are required.")

    context = await vector_db.vector_db_service.query_similar_context(
        prompt=request.prompt,
        session_id=request.session_id
    )

    # Call the new groq_service
    scenario = await groq_service.generate_scenario(request.prompt, context)

    await vector_db.vector_db_service.upsert_conversation(
        prompt=request.prompt,
        response=scenario,
        session_id=request.session_id
    )

    return WhatIfResponse(scenario=scenario, session_id=request.session_id)
