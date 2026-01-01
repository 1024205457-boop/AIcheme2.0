"""健康检查路由"""
from fastapi import APIRouter

router = APIRouter(tags=["健康检查"])


@router.get("/")
async def root():
    """根路径"""
    return {"message": "Alcheme Video Transcription API", "status": "running"}


@router.get("/health")
async def health_check():
    """健康检查"""
    return {"status": "healthy"}
