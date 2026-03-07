"""语音转录路由 - 仅处理音频，无视频/面部分析"""
import os
import uuid
import logging
import time
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends

from config import get_config
from services import SpeechToTextService
from models.schemas import TranscriptionResponse
from models.user import User
from utils.dependencies import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/voice",
    tags=["语音处理"]
)


@router.post("/process", response_model=TranscriptionResponse)
async def process_voice(
    audio: UploadFile = File(None, description="音频文件"),
    current_user: User = Depends(get_current_user)
):
    """
    语音处理接口（需要认证）：
    1) 保存音频文件
    2) 音频转文字（含语音情绪分析）
    3) 返回 transcription + voice_emotion
    
    支持的音频格式: mp3, wav, m4a, aac, ogg, flac, opus
    """
    # 检查文件是否上传
    if audio is None or audio.filename is None:
        logger.error("未收到音频文件")
        raise HTTPException(status_code=422, detail="未上传音频文件")
    
    logger.info(f"收到音频文件: {audio.filename}, content_type: {audio.content_type}")
    audio_path = None
    start_time = time.time()

    try:
        config = get_config()

        # 1. 验证并保存音频文件
        file_ext = Path(audio.filename).suffix.lower().lstrip('.')
        allowed_audio_formats = ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac', 'opus']
        
        if file_ext not in allowed_audio_formats:
            raise HTTPException(
                status_code=400,
                detail=f"不支持的音频格式。支持的格式: {', '.join(allowed_audio_formats)}"
            )

        unique_filename = f"{uuid.uuid4()}.{file_ext}"
        audio_path = os.path.join(config.upload.temp_dir, unique_filename)
        
        with open(audio_path, "wb") as f:
            content = await audio.read()
            if len(content) > config.upload.max_file_size:
                raise HTTPException(
                    status_code=400,
                    detail=f"文件大小超过限制（最大{config.upload.max_file_size}字节）"
                )
            f.write(content)

        logger.info(f"✅ 音频文件已保存: {audio_path}")

        # 2. 音频转文字 + 语音情绪分析
        logger.info("⏱️ 开始音频转文字...")
        stt_service = SpeechToTextService(
            api_key=config.speech_to_text.api_key,
            base_url=config.speech_to_text.base_url,
            model=config.speech_to_text.model,
            enable_itn=config.speech_to_text.enable_itn,
            language=config.speech_to_text.language
        )
        
        transcription, error, voice_emotion = stt_service.transcribe_audio(audio_path)
        if error:
            raise HTTPException(status_code=500, detail=f"音频转文字失败: {error}")

        total_time = time.time() - start_time
        logger.info(f"🎉 语音处理完成，总耗时: {total_time:.2f}秒")

        return TranscriptionResponse(
            success=True,
            data={
                "transcription": transcription,
                "voice_emotion": voice_emotion,
            },
            message=f"处理成功 (耗时: {total_time:.2f}秒)"
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"处理失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"处理失败: {str(e)}")
    finally:
        # 清理临时文件
        if audio_path and os.path.exists(audio_path):
            try:
                os.remove(audio_path)
                logger.info(f"已删除临时音频文件: {audio_path}")
            except Exception as e:
                logger.warning(f"删除音频文件失败: {str(e)}")


@router.post("/transcribe", response_model=TranscriptionResponse)
async def transcribe_audio(
    audio: UploadFile = File(..., description="音频文件"),
    current_user: User = Depends(get_current_user)
):
    """
    音频转录API（需要认证）
    
    与 /process 接口相同，保持兼容性
    """
    return await process_voice(audio=audio, current_user=current_user)
