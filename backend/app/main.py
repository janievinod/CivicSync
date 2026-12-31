from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.conflict_engine.router import router as conflict_router
from app.document_ai.router import router as document_router
from app.optimization.router import router as optimization_router

app = FastAPI(title="CivicSync API")
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(document_router)
app.include_router(conflict_router)
app.include_router(optimization_router)
