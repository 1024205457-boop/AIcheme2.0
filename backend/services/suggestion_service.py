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
                "main_content": "生成结果（主要内容）",
                "actionable_suggestions": ["可尝试的小事1", "可尝试的小事2"],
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
            "main_content": "",
            "actionable_suggestions": [],
            "video_keywords": []
        }
        
        # 查找两个分隔符的位置
        action_markers = ["### 🪞可尝试的小事", "###🪞可尝试的小事", "🪞可尝试的小事"]
        video_markers = ["### 🎬推荐视频关键词", "###🎬推荐视频关键词", "🎬推荐视频关键词"]
        
        action_index = -1
        video_index = -1
        
        # 查找可尝试的小事的位置
        for marker in action_markers:
            if marker in output:
                action_index = output.index(marker)
                break
        
        # 查找推荐视频关键词的位置
        for marker in video_markers:
            if marker in output:
                video_index = output.index(marker)
                break
        
        # 提取三个部分
        if action_index > 0:
            # 提取生成结果（主要内容）
            result["main_content"] = output[:action_index].strip()
            
            # 提取可尝试的小事
            if video_index > action_index:
                action_part = output[action_index:video_index].strip()
            else:
                action_part = output[action_index:].strip()
            
            # 移除标题行
            for marker in action_markers:
                action_part = action_part.replace(marker, "").strip()
            
            # 按行分割并提取建议项
            lines = action_part.split("\n")
            current_item = ""
            for line in lines:
                line = line.strip()
                # 跳过空行和分隔线
                if not line or line.startswith("---"):
                    continue
                
                # 检测是否是新的编号项（以数字开头）
                if line and line[0].isdigit() and "." in line[:3]:
                    if current_item:
                        result["actionable_suggestions"].append(current_item.strip())
                    current_item = line
                else:
                    # 继续当前项（可能是括号内的说明）
                    if current_item:
                        current_item += " " + line
            
            # 添加最后一项
            if current_item:
                result["actionable_suggestions"].append(current_item.strip())
        else:
            # 如果没有找到可尝试的小事，整个内容作为主要内容
            if video_index > 0:
                result["main_content"] = output[:video_index].strip()
            else:
                result["main_content"] = output.strip()
        
        # 提取推荐视频关键词
        if video_index > 0:
            keywords_part = output[video_index:].strip()
            # 移除标题行
            for marker in video_markers:
                keywords_part = keywords_part.replace(marker, "").strip()
            
            # 按行分割并提取关键词
            lines = keywords_part.split("\n")
            for line in lines:
                line = line.strip()
                # 移除列表符号（支持 * - 等）
                if line.startswith("*"):
                    line = line[1:].strip()
                elif line.startswith("-"):
                    line = line[1:].strip()
                elif line.startswith("•"):
                    line = line[1:].strip()
                
                # 过滤空行和分隔线
                if line and not line.startswith("---"):
                    result["video_keywords"].append(line)
        
        return result
