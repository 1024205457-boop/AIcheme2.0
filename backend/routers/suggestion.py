"""建议生成路由"""
import logging
from fastapi import APIRouter, Depends, HTTPException, Body

from config import get_config
from services.suggestion_service import SuggestionService
from models.schemas import SuggestionRequest, SuggestionResponse
from models.user import User
from utils.dependencies import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/suggestion",
    tags=["建议生成"]
)


@router.post("/generate", response_model=SuggestionResponse)
async def generate_suggestion(
    request: SuggestionRequest = Body(...),
    current_user: User = Depends(get_current_user)
):
    """
    生成生活建议和视频关键词
    
    基于用户的文字内容和情感标签，生成：
    1. 生成结果（主要内容）
    2. 可尝试的小事（具体可执行的建议列表）
    3. 推荐视频关键词（3-5个适合该情绪的视频关键词）
    
    需要在请求头中携带有效的JWT token：
    ```
    Authorization: Bearer <your_token>
    ```
    
    请求参数：
    - transcription: 用户的文字内容（视频转录）
    - emotion_tags: 情感标签列表（可选），如 ["焦虑", "失落"]
    
    返回：
    - main_content: 生成结果（主要内容）
    - actionable_suggestions: 可尝试的小事列表
    - video_keywords: 推荐视频关键词列表
    """
    try:
        config = get_config()
        
        # 创建建议生成服务
        suggestion_service = SuggestionService(
            api_key=config.openai.api_key,
            model=config.openai.model,
            temperature=config.openai.temperature,
            base_url=config.openai.base_url
        )
        
        logger.info(f"用户 {current_user.phone} 请求生成建议，情感标签: {request.emotion_tags}")
        
        # 生成建议
        result, error = suggestion_service.generate_suggestion(
            transcription=request.transcription,
            emotion_tags=request.emotion_tags
        )
        
        if error:
            raise HTTPException(status_code=500, detail=error)
        
        return SuggestionResponse(
            success=True,
            message="建议生成成功",
            data=result
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"生成建议失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"生成建议失败: {str(e)}")
