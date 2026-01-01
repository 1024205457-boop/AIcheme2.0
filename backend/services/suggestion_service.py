"""建议生成服务"""
import logging
from typing import Optional, Tuple, Dict
from openai import OpenAI

from prompts import SUGGESTION_PROMPT

logger = logging.getLogger(__name__)


class SuggestionService:
    """建议生成服务类"""

    def __init__(self, api_key: str, model: str = "gpt-4o-mini", temperature: float = 0.7, base_url: Optional[str] = None):
        """
        初始化建议生成服务
        
        Args:
            api_key: OpenAI API密钥
            model: 模型名称
            temperature: 温度参数
            base_url: 自定义API端点（可选）
        """
        self.client = OpenAI(api_key=api_key, base_url=base_url)
        self.model = model
        self.temperature = temperature

    def generate_suggestion(
        self,
        transcription: str,
        emotion_tags: Optional[list] = None
    ) -> Tuple[Optional[Dict], Optional[str]]:
        """
        生成生活建议和视频关键词
        
        Args:
            transcription: 用户的文字内容（视频转录）
            emotion_tags: 情感标签列表（可选）
            
        Returns:
            (建议结果, 错误信息)
            结果格式: {
                "life_suggestions": "生活建议内容",
                "video_keywords": ["关键词1", "关键词2", "关键词3"]
            }
        """
        try:
            # 格式化提示词 - 严格使用原始 SUGGESTION_PROMPT
            prompt = SUGGESTION_PROMPT.format(transcription=transcription)
            
            # 如果有情感标签，添加到提示词中
            if emotion_tags and len(emotion_tags) > 0:
                tags_str = "、".join(emotion_tags)
                # 在转录文字后添加情感标签
                prompt = prompt.replace(
                    f"转录文字：\n{transcription}",
                    f"转录文字：\n{transcription}\n\n情感标签：{tags_str}"
                )
            
            logger.info(f"生成建议，文字长度: {len(transcription)}, 情感标签: {emotion_tags}")
            
            # 调用OpenAI API - 使用原始提示词
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                temperature=self.temperature
            )
            
            result_text = response.choices[0].message.content.strip()
            
            # 解析输出内容
            result = self._parse_suggestion_output(result_text)
            
            logger.info(f"建议生成成功")
            return result, None
            
        except Exception as e:
            error_msg = f"生成建议失败: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return None, error_msg


    def _parse_suggestion_output(self, output: str) -> Dict:
        """
        解析建议输出文本
        
        Args:
            output: 模型输出的文本
            
        Returns:
            解析后的字典
        """
        result = {
            "life_suggestions": "",
            "video_keywords": []
        }
        
        # 提取生活建议
        if "💡生活建议" in output or "生活建议" in output:
            parts = output.split("🎬")
            if len(parts) > 0:
                suggestion_part = parts[0]
                suggestion_part = suggestion_part.replace("💡生活建议", "").replace("生活建议", "").strip()
                # 移除开头的符号和空白
                suggestion_part = suggestion_part.lstrip("*-• \n")
                result["life_suggestions"] = suggestion_part
        
        # 提取视频关键词
        if "🎬视频关键词" in output or "视频关键词" in output:
            parts = output.split("🎬")
            if len(parts) > 1:
                keywords_part = parts[1]
                keywords_part = keywords_part.replace("视频关键词", "").strip()
                # 按行分割
                lines = keywords_part.split("\n")
                for line in lines:
                    line = line.strip()
                    # 移除列表符号
                    line = line.lstrip("-•* \t")
                    if line:
                        result["video_keywords"].append(line)
        
        # 如果解析失败，返回原始内容
        if not result["life_suggestions"] and not result["video_keywords"]:
            result["life_suggestions"] = output
        
        return result
