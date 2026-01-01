"""简单脚本：测试 VideoService 的视频情绪分析功能。

运行方式示例（在项目根目录 Intuition 下）：
    python alcheme/backend/test_video_emotion.py
"""
import os
import sys
import pprint


# 将 backend 目录加入 sys.path，确保可以导入 services
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.append(CURRENT_DIR)

from services import VideoService  # noqa: E402


# 要测试的视频绝对路径（按你的要求固定写死）
VIDEO_PATH = "F:/Files/bisai/hackson/Intuition/input/videos/53e94a24ad24400967c8540bcdb0fa7b.mp4"


def main() -> None:
    if not os.path.exists(VIDEO_PATH):
        print("错误：视频文件不存在：", VIDEO_PATH)
        return

    print("开始进行视频情绪分析：")
    print("视频路径：", VIDEO_PATH)

    service = VideoService()
    try:
        stats = service.analyze_video_emotion(VIDEO_PATH)
    except Exception as e:
        print("分析过程中发生错误：", e)
        return

    print("\n分析结果（原始字典）：")
    pprint.pprint(stats, width=120)

    # 如果需要，更友好地打印关键信息
    if stats and "emotion_stats" in stats:
        es = stats["emotion_stats"]
        print("\n情绪统计：")
        print("  总检测次数:", es.get("total_detections"))
        print("  情绪分布:")
        for emo, cnt in es.get("overall_emotions", {}).items():
            print(f"    {emo}: {cnt}")


if __name__ == "__main__":
    main()
