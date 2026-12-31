from fastapi import APIRouter

from app.conflict_engine.models import ConflictRequest
from app.conflict_engine.rules import detect_conflicts

router = APIRouter()


@router.post("/conflicts/detect")
async def detect(request: ConflictRequest):
    return detect_conflicts(request.work_orders)
