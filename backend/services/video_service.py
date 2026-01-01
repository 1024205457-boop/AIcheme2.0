"""视频处理服务"""
import os
from pathlib import Path
from typing import Tuple
from moviepy import VideoFileClip
import logging

logger = logging.getLogger(__name__)


class VideoService:
    """视频处理服务类"""

    @staticmethod
    def extract_audio(video_path: str, output_dir: str) -> str:
        """
        从视频文件中提取音频
        
        Args:
            video_path: 视频文件路径
            output_dir: 输出目录
            
        Returns:
            音频文件路径
            
        Raises:
            Exception: 提取音频失败时抛出异常
        """
        try:
            # 确保输出目录存在
            Path(output_dir).mkdir(parents=True, exist_ok=True)
            
            # 获取视频文件名（不含扩展名）
            video_filename = Path(video_path).stem
            audio_path = os.path.join(output_dir, f"{video_filename}.wav")
            
            logger.info(f"开始从视频中提取音频: {video_path}")
            
            # 加载视频文件
            video = VideoFileClip(video_path)
            
            # 提取音频
            audio = video.audio
            if audio is None:
                raise ValueError("视频文件中没有音频轨道")
            
            # 保存为WAV格式（API要求）
            audio.write_audiofile(
                audio_path,
                codec='pcm_s16le',
                logger=None  # 禁用moviepy的进度日志
            )
            
            # 关闭资源
            audio.close()
            video.close()
            
            logger.info(f"音频提取成功: {audio_path}")
            return audio_path
            
        except Exception as e:
            logger.error(f"提取音频失败: {str(e)}")
            raise Exception(f"提取音频失败: {str(e)}")
    
    @staticmethod
    def validate_video_file(file_path: str, allowed_formats: list) -> Tuple[bool, str]:
        """
        验证视频文件
        
        Args:
            file_path: 文件路径
            allowed_formats: 允许的格式列表
            
        Returns:
            (是否有效, 错误信息)
        """
        if not os.path.exists(file_path):
            return False, "文件不存在"
        
        # 检查文件扩展名
        file_ext = Path(file_path).suffix.lower().lstrip('.')
        if file_ext not in allowed_formats:
            return False, f"不支持的视频格式。支持的格式: {', '.join(allowed_formats)}"
        
        return True, ""
    
    @staticmethod
    def get_video_info(video_path: str) -> dict:
        """
        获取视频信息
        
        Args:
            video_path: 视频文件路径
            
        Returns:
            视频信息字典
        """
        try:
            video = VideoFileClip(video_path)
            info = {
                "duration": video.duration,  # 时长（秒）
                "size": video.size,  # 分辨率 (width, height)
                "fps": video.fps,  # 帧率
                "has_audio": video.audio is not None,
            }
            video.close()
            return info
        except Exception as e:
            logger.error(f"获取视频信息失败: {str(e)}")
            return {}
