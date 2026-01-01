"""OpenAI服务"""
from openai import OpenAI
import logging
from typing import Optional, Tuple

logger = logging.getLogger(__name__)


class OpenAIService:
    """OpenAI服务类"""

    def __init__(self, api_key: str, model: str = "gpt-4o-mini", temperature: float = 0.7, max_tokens: int = 2000, base_url: Optional[str] = None):
        """
        初始化OpenAI服务
        
        Args:
            api_key: OpenAI API密钥
            model: 模型名称
            temperature: 温度参数
            max_tokens: 最大token数
            base_url: 自定义API端点（可选）
        """
        self.client = OpenAI(api_key=api_key, base_url=base_url)
        self.model = model
        self.temperature = temperature
        self.max_tokens = max_tokens

    def process_text(self, prompt: str, transcription: str) -> Tuple[Optional[str], Optional[str]]:
        """
        使用OpenAI处理文字
        
        Args:
            prompt: 提示词模板
            transcription: 转录文字
            
        Returns:
            (处理结果, 错误信息)
        """
        try:
            # 格式化提示词
            formatted_prompt = prompt.format(transcription=transcription)
            
            logger.info(f"开始调用OpenAI API, 模型: {self.model}")
            
            # 调用OpenAI API
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "user",
                        "content": formatted_prompt
                    }
                ],
                temperature=self.temperature,
                max_tokens=self.max_tokens
            )
            
            # 提取结果
            result = response.choices[0].message.content
            
            logger.info(f"OpenAI API调用成功")
            return result, None
            
        except Exception as e:
            error_msg = f"OpenAI API调用失败: {str(e)}"
            logger.error(error_msg)
            return None, error_msg

    def process_text_with_system_message(
        self, 
        system_message: str, 
        user_message: str
    ) -> Tuple[Optional[str], Optional[str]]:
        """
        使用系统消息和用户消息处理文字
        
        Args:
            system_message: 系统消息
            user_message: 用户消息
            
        Returns:
            (处理结果, 错误信息)
        """
        try:
            logger.info(f"开始调用OpenAI API, 模型: {self.model}")
            
            # 调用OpenAI API
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": system_message
                    },
                    {
                        "role": "user",
                        "content": user_message
                    }
                ],
                temperature=self.temperature,
                max_tokens=self.max_tokens
            )
            
            # 提取结果
            result = response.choices[0].message.content
            
            logger.info(f"OpenAI API调用成功")
            return result, None
            
        except Exception as e:
            error_msg = f"OpenAI API调用失败: {str(e)}"
            logger.error(error_msg)
            return None, error_msg
