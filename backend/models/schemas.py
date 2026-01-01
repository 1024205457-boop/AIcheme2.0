"""数据模型定义"""
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


# ==================== 视频转录相关模型 ====================

class VideoTranscribeRequest(BaseModel):
    """视频转录请求模型"""
    prompt_type: str = Field(
        default="default",
        description="提示词类型: default/emotion/summary/keywords"
    )


class TranscriptionResponse(BaseModel):
    """转录响应模型"""
    success: bool = Field(description="是否成功")
    data: Optional[dict] = Field(default=None, description="返回数据")
    message: str = Field(default="", description="消息")


class TranscriptionData(BaseModel):
    """转录数据模型"""
    transcription: str = Field(description="原始转录文字")
    openai_result: str = Field(description="OpenAI处理后的结果")
    task_id: Optional[str] = Field(default=None, description="任务ID")


class ErrorResponse(BaseModel):
    """错误响应模型"""
    success: bool = Field(default=False, description="是否成功")
    message: str = Field(description="错误信息")
    error: Optional[str] = Field(default=None, description="详细错误")


# ==================== 用户认证相关模型 ====================

class RegisterRequest(BaseModel):
    """注册请求模型"""
    phone: str = Field(description="手机号，必须是11位数字")
    password: str = Field(min_length=6, description="密码，至少6位")


class LoginRequest(BaseModel):
    """登录请求模型"""
    phone: str = Field(description="手机号")
    password: str = Field(description="密码")


class UpdateProfileRequest(BaseModel):
    """更新用户信息请求模型"""
    nickname: Optional[str] = Field(default=None, description="昵称")
    password: Optional[str] = Field(default=None, min_length=6, description="新密码，至少6位")


class UserInfo(BaseModel):
    """用户信息模型"""
    user_id: int = Field(description="用户ID")
    phone: str = Field(description="手机号")
    nickname: str = Field(description="昵称")
    
    class Config:
        from_attributes = True


class UserInfoDetail(BaseModel):
    """用户详细信息模型"""
    user_id: int = Field(description="用户ID")
    phone: str = Field(description="手机号")
    nickname: str = Field(description="昵称")
    memory: Optional[str] = Field(default=None, description="对用户的记忆")
    created_at: datetime = Field(description="创建时间")
    
    class Config:
        from_attributes = True


class LoginResponse(BaseModel):
    """登录响应模型"""
    success: bool = Field(description="是否成功")
    message: str = Field(description="消息")
    data: dict = Field(description="返回数据")


class AuthResponse(BaseModel):
    """认证响应模型"""
    success: bool = Field(description="是否成功")
    message: str = Field(description="消息")
    data: Optional[dict] = Field(default=None, description="返回数据")


# ==================== 引导问题相关模型 ====================

class InitialQuestionRequest(BaseModel):
    """初始引导问题请求模型"""
    weather: Optional[str] = Field(default=None, description="天气信息")


class FollowUpQuestionRequest(BaseModel):
    """后续引导问题请求模型"""
    previous_question: str = Field(description="上一个问题")
    user_response: str = Field(description="用户的视频转录回答")
    question_layer: int = Field(description="当前问题层级 (1/2/3)")
    conversation_history: Optional[list] = Field(default=None, description="对话历史")


class QuestionResponse(BaseModel):
    """引导问题响应模型"""
    success: bool = Field(description="是否成功")
    message: str = Field(description="消息")
    data: Optional[dict] = Field(default=None, description="返回数据")


# ==================== 建议生成相关模型 ====================

class SuggestionRequest(BaseModel):
    """建议生成请求模型"""
    transcription: str = Field(description="用户的文字内容（视频转录）")
    emotion_tags: Optional[list] = Field(default=None, description="情感标签列表")


class SuggestionResponse(BaseModel):
    """建议生成响应模型"""
    success: bool = Field(description="是否成功")
    message: str = Field(description="消息")
    data: Optional[dict] = Field(default=None, description="返回数据")
