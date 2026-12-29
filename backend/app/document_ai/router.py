from fastapi import APIRouter, HTTPException, UploadFile

from app.document_ai.parser import read_work_order

router = APIRouter()


@router.post("/work-orders/upload")
async def upload(file: UploadFile):
    try:
        return read_work_order(file.filename or "", await file.read())
    except ValueError as error:
        raise HTTPException(400, str(error))
