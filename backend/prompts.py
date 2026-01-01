"""OpenAI提示词管理"""


# 默认提示词：分析视频转录文字
DEFAULT_PROMPT = """请分析以下视频转录的文字内容，并提供以下信息：

1. 主要话题和内容摘要
2. 关键观点或信息
3. 情感倾向分析
4. 建议和总结

转录文字：
{transcription}
"""


# 情感分析提示词
EMOTION_ANALYSIS_PROMPT = """请对以下视频转录文字进行详细的情感分析：

分析维度：
- 整体情感倾向（积极/消极/中性）
- 情感强度评分（1-10分）
- 主要情绪类型（如：喜悦、愤怒、悲伤、焦虑等）
- 情绪变化趋势

转录文字：
{transcription}
"""


# 内容摘要提示词
SUMMARY_PROMPT = """请为以下视频转录文字生成简洁的内容摘要：

要求：
- 提炼核心要点
- 保持客观准确
- 不超过200字

转录文字：
{transcription}
"""


# 关键词提取提示词
KEYWORDS_PROMPT = """请从以下视频转录文字中提取5-10个关键词或短语，并说明其重要性。

转录文字：
{transcription}
"""


def get_prompt(prompt_type: str = "default") -> str:
    """
    获取指定类型的提示词
    
    Args:
        prompt_type: 提示词类型 (default/emotion/summary/keywords)
    
    Returns:
        提示词模板
    """
    prompts = {
        "default": DEFAULT_PROMPT,
        "emotion": EMOTION_ANALYSIS_PROMPT,
        "summary": SUMMARY_PROMPT,
        "keywords": KEYWORDS_PROMPT,
    }
    
    return prompts.get(prompt_type, DEFAULT_PROMPT)
