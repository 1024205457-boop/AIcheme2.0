"""用户记忆路由（基于本地文件存储）"""
import json
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Dict, Any

from fastapi import APIRouter, Depends, HTTPException, Body

from config import get_config
from models.user import User
from models.schemas import (
    UserMemoryCreate,
    UserMemoryItem,
    UserMemoryListResponse,
)
from services.openai_service import OpenAIService
from utils.dependencies import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/memory",
    tags=["用户记忆"],
)

# 本地 memory 文件目录：放在 backend/memory 下
BASE_DIR = Path(__file__).resolve().parent.parent
MEMORY_DIR = BASE_DIR / "memory"
MEMORY_DIR.mkdir(parents=True, exist_ok=True)


def _get_user_memory_file(user_id: int) -> Path:
    return MEMORY_DIR / f"user_{user_id}.json"


def _load_user_memories(user_id: int) -> Dict[str, Any]:
    """从本地文件加载用户记忆"""
    file_path = _get_user_memory_file(user_id)
    if not file_path.exists():
        return {"user_id": user_id, "items": []}

    try:
        content = file_path.read_text(encoding="utf-8")
        data = json.loads(content)
        if "items" not in data or not isinstance(data["items"], list):
            data["items"] = []
        return data
    except Exception as e:
        logger.error(f"读取用户记忆文件失败: {str(e)}", exc_info=True)
        # 如果文件损坏，返回空结构，避免整个服务崩溃
        return {"user_id": user_id, "items": []}


def _save_user_memories(user_id: int, data: Dict[str, Any]) -> None:
    """将用户记忆保存到本地文件"""
    file_path = _get_user_memory_file(user_id)
    try:
        file_path.write_text(
            json.dumps(data, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
    except Exception as e:
        logger.error(f"写入用户记忆文件失败: {str(e)}", exc_info=True)
        raise


@router.post("/events", response_model=UserMemoryListResponse)
async def create_memory_event(
    request: UserMemoryCreate = Body(...),
    current_user: User = Depends(get_current_user),
):
    """创建一条用户生活事件记忆（本地文件存储）"""
    try:
        config = get_config()
        
        # 1. 验证输入
        if not request.responses or len(request.responses) != 2:
            raise HTTPException(
                status_code=400,
                detail="responses 必须包含两个元素（前两轮用户回答）"
            )
        
        if not request.importance_label or not request.importance_label.strip():
            raise HTTPException(
                status_code=400,
                detail="importance_label 不能为空（第三轮用户回答）"
            )
        
        # 2. 调用 OpenAI 生成 summary
        openai_service = OpenAIService(
            api_key=config.openai.api_key,
            model=config.openai.model,
            temperature=0.7,
            base_url=config.openai.base_url,
        )
        
        # 构造 prompt
        combined_text = f"""
第一轮回答（事件描述）：
{request.responses[0]}

第二轮回答（感受细化）：
{request.responses[1]}

用户对这段记忆的评价：{request.importance_label}
"""
        
        summary_prompt = f"""请根据以下用户的三轮回答，生成一个简洁的记忆摘要（50字以内），抓住核心事件和情绪体验。

{combined_text}

请直接返回摘要，不要添加任何额外说明。"""
        
        logger.info(f"用户 {current_user.id} 请求创建记忆，开始生成 summary")
        
        summary, error = openai_service.process_text_with_system_message(
            system_message="你是一个擅长提炼用户记忆核心的助手。",
            user_message=summary_prompt
        )
        
        if error:
            logger.error(f"生成 summary 失败: {error}")
            # 如果生成失败，使用默认摘要
            summary = f"{request.responses[0][:30]}..."
        else:
            summary = summary.strip()
        
        logger.info(f"生成的 summary: {summary}")
        
        # 3. 加载现有记忆
        data = _load_user_memories(current_user.id)
        items: List[Dict[str, Any]] = data.get("items", [])

        # 简单的本地自增 ID
        next_id = items[-1]["id"] + 1 if items else 1

        now = datetime.now(timezone.utc)

        new_item = {
            "id": next_id,
            "type": "treasured",
            "summary": summary,
            "responses": request.responses,
            "importance_label": request.importance_label,
            "emotion_tags": request.emotion_tags or [],
            "occurred_at": request.occurred_at.isoformat() if request.occurred_at else None,
            "created_at": now.isoformat(),
        }

        items.append(new_item)
        data["items"] = items

        _save_user_memories(current_user.id, data)

        item_model = UserMemoryItem(
            id=new_item["id"],
            summary=new_item["summary"],
            responses=new_item["responses"],
            importance_label=new_item["importance_label"],
            emotion_tags=new_item["emotion_tags"],
            occurred_at=datetime.fromisoformat(new_item["occurred_at"]) if new_item["occurred_at"] else None,
            created_at=datetime.fromisoformat(new_item["created_at"]),
        )

        return UserMemoryListResponse(
            success=True,
            message="记忆创建成功（本地文件）",
            data={"items": [item_model]},
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"创建用户记忆失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"创建用户记忆失败: {str(e)}")


@router.get("/events", response_model=UserMemoryListResponse)
async def list_memory_events(
    current_user: User = Depends(get_current_user),
    limit: int = 20,
):
    """获取当前用户最近的记忆列表（按创建时间倒序，本地文件存储）"""
    try:
        data = _load_user_memories(current_user.id)
        items: List[Dict[str, Any]] = data.get("items", [])

        # 按 created_at 倒序排序
        def _parse_created_at(item: Dict[str, Any]) -> datetime:
            created_at_str = item.get("created_at")
            if not created_at_str:
                return datetime.fromtimestamp(0, tz=timezone.utc)
            try:
                return datetime.fromisoformat(created_at_str)
            except Exception:
                return datetime.fromtimestamp(0, tz=timezone.utc)

        items_sorted = sorted(items, key=_parse_created_at, reverse=True)
        items_limited = items_sorted[:limit]

        result_items: List[UserMemoryItem] = []
        for item in items_limited:
            occurred_at = None
            if item.get("occurred_at"):
                try:
                    occurred_at = datetime.fromisoformat(item["occurred_at"])
                except Exception:
                    occurred_at = None

            created_at = _parse_created_at(item)

            result_items.append(
                UserMemoryItem(
                    id=item.get("id", 0),
                    summary=item.get("summary", ""),
                    responses=item.get("responses", []),
                    importance_label=item.get("importance_label", ""),
                    emotion_tags=item.get("emotion_tags") or [],
                    occurred_at=occurred_at,
                    created_at=created_at,
                )
            )

        return UserMemoryListResponse(
            success=True,
            message="获取记忆列表成功（本地文件）",
            data={"items": result_items},
        )

    except Exception as e:
        logger.error(f"获取用户记忆失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"获取用户记忆失败: {str(e)}")
