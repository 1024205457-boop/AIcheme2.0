# 建议生成接口文档

## 基础信息

- **基础路径**: `/api/v1/suggestion`
- **标签**: 建议生成

---

## 1. 生成生活建议

### 接口信息
- **接口地址**: `POST /api/v1/suggestion/generate`
- **接口描述**: 基于用户的文字内容和情感标签，生成个性化的生活建议、可尝试的小事和推荐视频关键词
- **认证要求**: 需要JWT令牌

### 请求参数

#### Headers

| 参数名 | 类型 | 必填 | 描述 | 示例 |
|--------|------|------|------|------|
| Authorization | string | 是 | JWT访问令牌 | "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." |

#### Body (application/json)

| 参数名 | 类型 | 必填 | 描述 | 示例 |
|--------|------|------|------|------|
| transcription | string | 是 | 用户的文字内容（视频转录） | "今天工作很累，感觉压力很大..." |
| emotion_tags | array[string] | 否 | 情感标签列表 | ["焦虑", "失落"] |

#### 请求示例

```json
{
  "transcription": "今天工作很累，感觉压力很大，不知道该怎么放松",
  "emotion_tags": ["焦虑", "疲惫"]
}
```

**完整请求示例**:
```bash
curl -X POST "http://localhost:8000/api/v1/suggestion/generate" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "transcription": "今天工作很累，感觉压力很大，不知道该怎么放松",
    "emotion_tags": ["焦虑", "疲惫"]
  }'
```

### 响应数据

#### 成功响应 (200)

```json
{
  "success": true,
  "message": "建议生成成功",
  "data": {
    "main_content": "工作压力大是很常见的情况，重要的是要学会适时放松和调节。建议你在工作之余安排一些让自己放松的活动...",
    "actionable_suggestions": [
      "尝试做5-10分钟的深呼吸练习",
      "听一首喜欢的音乐，放松心情",
      "出门散步15分钟，呼吸新鲜空气",
      "和朋友聊聊天，分享你的感受",
      "泡一个热水澡，放松身心"
    ],
    "video_keywords": [
      "放松音乐",
      "减压技巧",
      "正念冥想",
      "办公室拉伸",
      "工作生活平衡"
    ]
  }
}
```

#### 响应字段说明

| 字段名 | 类型 | 描述 |
|--------|------|------|
| success | boolean | 操作是否成功 |
| message | string | 提示信息 |
| data | object | 返回的建议数据 |
| data.main_content | string | 生成结果（主要内容），包含对用户情况的理解和总体建议 |
| data.actionable_suggestions | array[string] | 可尝试的小事列表，具体可执行的建议 |
| data.video_keywords | array[string] | 推荐视频关键词列表，3-5个适合该情绪的视频搜索关键词 |

#### 错误响应

**401 Unauthorized** - 未授权

```json
{
  "detail": "未提供认证令牌"
}
```

```json
{
  "detail": "无效的认证令牌"
}
```

**422 Unprocessable Entity** - 参数验证错误

```json
{
  "detail": [
    {
      "loc": ["body", "transcription"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}
```

**500 Internal Server Error** - 服务器错误

```json
{
  "detail": "生成建议失败: {错误详情}"
}
```

### 使用说明

#### 认证

使用此接口前，需要先通过登录接口获取JWT令牌，然后在请求头中携带：

```
Authorization: Bearer <your_token>
```

#### 返回内容说明

- **main_content**: 适合展示在主界面的核心建议内容
- **actionable_suggestions**: 可以展示为列表形式，供用户选择和执行
- **video_keywords**: 可用于搜索和推荐相关的放松或治愈类视频内容