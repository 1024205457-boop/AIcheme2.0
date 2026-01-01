"""建议生成功能测试脚本"""
import sys
from pathlib import Path
import logging

# 添加项目根目录到Python路径
sys.path.insert(0, str(Path(__file__).parent))

from openai import OpenAI
from config import get_config
from prompts import SUGGESTION_PROMPT

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)


class SuggestionServiceTest:
    """建议生成服务测试类"""

    def __init__(self, api_key: str, model: str = "gpt-4o-mini", temperature: float = 0.7, base_url: str = None):
        self.client = OpenAI(api_key=api_key, base_url=base_url)
        self.model = model
        self.temperature = temperature

    def generate_suggestion(self, transcription: str, emotion_tags: list = None):
        """生成建议"""
        try:
            # 格式化提示词 - 严格使用原始 SUGGESTION_PROMPT
            prompt = SUGGESTION_PROMPT.format(transcription=transcription)
            
            # 如果有情感标签，添加到提示词中
            if emotion_tags and len(emotion_tags) > 0:
                tags_str = "、".join(emotion_tags)
                prompt = prompt.replace(
                    f"转录文字：\n{transcription}",
                    f"转录文字：\n{transcription}\n\n情感标签：{tags_str}"
                )
            
            logger.info(f"生成建议，文字长度: {len(transcription)}, 情感标签: {emotion_tags}")
            
            # 调用OpenAI API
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
            
            logger.info("建议生成成功")
            return result_text, None
            
        except Exception as e:
            error_msg = f"生成建议失败: {str(e)}"
            logger.error(error_msg)
            return None, error_msg


def test_suggestion_basic():
    """测试基础建议生成"""
    print("\n" + "="*60)
    print("测试 1: 基础建议生成")
    print("="*60)
    
    config = get_config()
    
    service = SuggestionServiceTest(
        api_key=config.openai.api_key,
        model=config.openai.model,
        temperature=config.openai.temperature,
        base_url=config.openai.base_url
    )
    
    # 测试案例1: 失落、无动力
    print("\n测试 1.1: 失落、无动力")
    transcription = "最近总觉得自己做什么都提不起劲，不知道为什么就是感觉很累，好像失去了目标。"
    emotion_tags = ["失落", "无动力"]
    
    result, error = service.generate_suggestion(transcription, emotion_tags)
    
    if error:
        print(f"❌ 错误: {error}")
    else:
        print(f"✅ 生成结果:\n{result}")
    
    # 测试案例2: 焦虑
    print("\n测试 1.2: 焦虑")
    transcription = "明天要做一个重要的演讲，我现在特别紧张，心跳加速，总是担心会出错。"
    emotion_tags = ["焦虑"]
    
    result, error = service.generate_suggestion(transcription, emotion_tags)
    
    if error:
        print(f"❌ 错误: {error}")
    else:
        print(f"✅ 生成结果:\n{result}")


def test_suggestion_different_emotions():
    """测试不同情绪场景"""
    print("\n" + "="*60)
    print("测试 2: 不同情绪场景")
    print("="*60)
    
    config = get_config()
    
    service = SuggestionServiceTest(
        api_key=config.openai.api_key,
        model=config.openai.model,
        temperature=config.openai.temperature,
        base_url=config.openai.base_url
    )
    
    test_cases = [
        {
            "name": "场景1: 孤独",
            "transcription": "一个人在外地工作，感觉很孤独，没有朋友，周末也不知道做什么。",
            "tags": ["孤独", "无助"]
        },
        {
            "name": "场景2: 愤怒",
            "transcription": "今天工作上被误解了，明明是别人的错却要我背锅，我真的很生气。",
            "tags": ["愤怒", "委屈"]
        },
        {
            "name": "场景3: 愉悦",
            "transcription": "今天收到了一个好消息，我的提案被通过了，感觉特别开心！",
            "tags": ["愉悦", "兴奋"]
        },
        {
            "name": "场景4: 沮丧",
            "transcription": "努力了很久的项目失败了，感觉之前的付出都白费了，很沮丧。",
            "tags": ["沮丧", "失望"]
        }
    ]
    
    for case in test_cases:
        print(f"\n{case['name']}")
        print(f"内容: {case['transcription']}")
        print(f"标签: {case['tags']}")
        
        result, error = service.generate_suggestion(case['transcription'], case['tags'])
        
        if error:
            print(f"❌ 错误: {error}")
        else:
            print(f"✅ 生成结果:\n{result}")
            print("-" * 60)


def test_suggestion_without_tags():
    """测试不带情感标签的场景"""
    print("\n" + "="*60)
    print("测试 3: 不带情感标签")
    print("="*60)
    
    config = get_config()
    
    service = SuggestionServiceTest(
        api_key=config.openai.api_key,
        model=config.openai.model,
        temperature=config.openai.temperature,
        base_url=config.openai.base_url
    )
    
    print("\n测试 3.1: 无标签场景")
    transcription = "今天过得还算平静，但总感觉少了点什么，说不上来的感觉。"
    
    result, error = service.generate_suggestion(transcription, None)
    
    if error:
        print(f"❌ 错误: {error}")
    else:
        print(f"✅ 生成结果:\n{result}")


def test_suggestion_complex_emotions():
    """测试复杂情绪场景"""
    print("\n" + "="*60)
    print("测试 4: 复杂情绪场景")
    print("="*60)
    
    config = get_config()
    
    service = SuggestionServiceTest(
        api_key=config.openai.api_key,
        model=config.openai.model,
        temperature=config.openai.temperature,
        base_url=config.openai.base_url
    )
    
    print("\n测试 4.1: 混合情绪")
    transcription = "新工作机会很好，但要离开现在的团队，既兴奋又不舍，还有点担心自己能不能胜任。"
    emotion_tags = ["兴奋", "不舍", "焦虑"]
    
    result, error = service.generate_suggestion(transcription, emotion_tags)
    
    if error:
        print(f"❌ 错误: {error}")
    else:
        print(f"✅ 生成结果:\n{result}")


def main():
    """主测试函数"""
    print("\n" + "="*60)
    print("开始测试建议生成功能")
    print("="*60)
    
    try:
        # 测试基础建议生成
        test_suggestion_basic()
        
        # 测试不同情绪场景
        test_suggestion_different_emotions()
        
        # 测试不带标签场景
        test_suggestion_without_tags()
        
        # 测试复杂情绪场景
        test_suggestion_complex_emotions()
        
        print("\n" + "="*60)
        print("所有测试完成")
        print("="*60)
        
    except Exception as e:
        print(f"\n❌ 测试过程中发生错误: {str(e)}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    # 运行测试
    main()
