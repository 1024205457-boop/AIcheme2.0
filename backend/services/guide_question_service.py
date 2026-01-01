"""引导问题生成服务"""
import logging
from datetime import datetime
from typing import Optional, Tuple, Dict
from openai import OpenAI

from prompts import QUESTION_GENERATION_PROMPT

logger = logging.getLogger(__name__)


class GuideQuestionService:
    """引导问题生成服务类"""

    def __init__(self, api_key: str, model: str = "gpt-4o-mini", temperature: float = 0.8, base_url: Optional[str] = None):
        """
        初始化引导问题服务
        
        Args:
            api_key: OpenAI API密钥
            model: 模型名称
            temperature: 温度参数
            base_url: 自定义API端点（可选）
        """
        self.client = OpenAI(api_key=api_key, base_url=base_url)
        self.model = model
        self.temperature = temperature

    def _get_time_period(self, hour: int) -> str:
        """
        根据小时数获取时段描述
        
        Args:
            hour: 小时数 (0-23)
            
        Returns:
            时段描述
        """
        if 5 <= hour < 8:
            return "清晨"
        elif 8 <= hour < 12:
            return "上午"
        elif 12 <= hour < 14:
            return "中午"
        elif 14 <= hour < 18:
            return "下午"
        elif 18 <= hour < 22:
            return "晚上"
        else:
            return "深夜"

    def _get_day_of_week(self, weekday: int) -> str:
        """
        获取星期描述
        
        Args:
            weekday: 星期数 (0=周一, 6=周日)
            
        Returns:
            星期描述
        """
        days = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]
        return days[weekday]

    def _build_environment_info(self, weather: Optional[str] = None) -> str:
        """
        构建环境信息
        
        Args:
            weather: 天气信息（可选）
            
        Returns:
            格式化的环境信息
        """
        now = datetime.now()
        current_time = now.strftime("%H:%M")
        day_of_week = self._get_day_of_week(now.weekday())
        time_period = self._get_time_period(now.hour)
        
        env_info = f"当前时间：{current_time}，{day_of_week}，{time_period}"
        
        if weather:
            env_info += f"，天气：{weather}"
        
        return env_info

    def generate_initial_question(
        self, 
        weather: Optional[str] = None,
        user_profile: Optional[str] = None
    ) -> Tuple[Optional[str], Optional[str]]:
        """
        生成初始引导问题（第一层：环境关联式情绪事件探索）
        
        Args:
            weather: 天气信息（可选）
            user_profile: 用户画像信息（可选）
            
        Returns:
            (引导问题, 错误信息)
        """
        try:
            env_info = self._build_environment_info(weather)
            
            # 构建系统消息
            system_message = """你是一位资深心理引导提问师，专注于情绪觉察与温柔陪伴式沟通。
你温柔、稳重、具有高度同理心。

现在请生成第一层问题：环境关联式情绪事件探索。

要求：
1. 结合环境信息，提出一个开放式问题
2. 引导用户回忆当天影响心情的事件
3. 语言温柔、非评判性
4. 最多两句话，总字数不超过100字
5. 只输出问题本身，不要其他内容"""

            # 构建用户消息
            user_message = f"环境信息：{env_info}"
            if user_profile:
                user_message += f"\n\n用户画像：{user_profile}"
            
            logger.info(f"生成初始引导问题（第一层），环境信息: {env_info}")
            
            # 调用OpenAI API
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": system_message},
                    {"role": "user", "content": user_message}
                ],
                temperature=self.temperature,
                max_tokens=150
            )
            
            question = response.choices[0].message.content.strip()
            
            logger.info(f"初始引导问题生成成功: {question}")
            return question, None
            
        except Exception as e:
            error_msg = f"生成初始引导问题失败: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return None, error_msg

    def generate_follow_up_question(
        self,
        previous_question: str,
        user_response: str,
        question_layer: int,
        conversation_history: Optional[list] = None
    ) -> Tuple[Optional[str], Optional[str]]:
        """
        根据用户回答生成后续引导问题
        
        Args:
            previous_question: 上一个问题
            user_response: 用户的视频转录回答
            question_layer: 当前层级 (1=第一层已回答, 2=第二层已回答, 3=第三层已回答)
            conversation_history: 对话历史（可选）
            
        Returns:
            (下一个问题, 错误信息)，如果已经是第三层则返回 (None, None)
        """
        try:
            # 如果已经是第三层，不再生成新问题
            if question_layer >= 3:
                logger.info("已完成三层问题，不再生成新问题")
                return None, None
            
            # 确定下一层的提问类型
            next_layer = question_layer + 1
            
            if next_layer == 2:
                # 第二层：情绪体验细化描绘
                system_message = """你是一位资深心理引导提问师。

现在请生成第二层问题：情绪体验细化描绘。

要求：
1. 基于用户的回答，提出追问
2. 引导用户更细致地描述心理与生理的感受
3. 语言温柔、非评判性
4. 最多两句话，总字数不超过100字
5. 只输出问题本身，不要其他内容

示例：
- "当那件事情发生时，你的心、身体或者脑海里分别出现了什么反应呢？"
- "那一刻，你的内心和身体有什么样的感觉？"
"""
            elif next_layer == 3:
                # 第三层：情绪认知与分类
                system_message = """你是一位资深心理引导提问师。

现在请生成第三层问题：情绪认知与分类。

要求：
1. 引导用户为情绪找到定位或类别
2. 帮助他们完成对当下感受的认知
3. 语言温柔、非评判性
4. 最多两句话，总字数不超过100字
5. 可以提供选项（如a/b/c），让用户选择
6. 只输出问题本身，不要其他内容

示例：
- "如果让你为这种情绪选一个归类，它更像是：a. 值得珍视、让人回味的记忆；b. 让人难受、希望随时间淡去的回忆；c. 平静、已经沉淀下来的回忆？"
- "这种感觉对你来说，更接近哪种状态呢？"
"""
            else:
                return None, "无效的问题层级"
            
            # 构建用户消息
            user_message = f"上一个问题：{previous_question}\n\n用户的回答：{user_response}"
            
            if conversation_history:
                history_text = "\n\n".join([f"Q: {item.get('question', '')}\nA: {item.get('answer', '')}" for item in conversation_history])
                user_message += f"\n\n对话历史：\n{history_text}"
            
            logger.info(f"生成第{next_layer}层引导问题")
            
            # 调用OpenAI API
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": system_message},
                    {"role": "user", "content": user_message}
                ],
                temperature=self.temperature,
                max_tokens=200
            )
            
            question = response.choices[0].message.content.strip()
            
            logger.info(f"第{next_layer}层引导问题生成成功: {question}")
            return question, None
            
        except Exception as e:
            error_msg = f"生成后续引导问题失败: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return None, error_msg


