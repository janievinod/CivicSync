from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.document_ai.router import router as document_router

app = FastAPI(title="CivicSync API")
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(document_router)
