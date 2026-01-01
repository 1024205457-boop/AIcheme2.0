# 视频处理 API 文档

## 概述

视频处理模块提供视频转录和情绪分析功能。所有接口都需要JWT认证。

**Base URL**: `/api/v1/video`

**认证方式**: Bearer Token

在请求头中携带JWT token：
```
Authorization: Bearer <your_token>
```

---

## 1. 视频转录接口

### 接口信息

- **路径**: `/api/v1/video/transcribe`
- **方法**: `POST`
- **描述**: 上传视频文件，提取音频并转录为文字，支持情绪识别
- **需要认证**: ✅ 是

### 请求参数

#### Headers
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| Authorization | string | 是 | Bearer token格式的JWT令牌 |

#### Body (multipart/form-data)
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| video | File | 是 | 视频文件 |

### 响应格式

#### 成功响应 (200 OK)

```json
{
  "success": true,
  "data": {
    "transcription": "转录的文字内容",
    "emotion": {
      "angry": 0.1,
      "sad": 0.2,
      "neutral": 0.5,
      "happy": 0.2
    }
  },
  "message": "处理成功"
}
```

#### 响应字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| success | boolean | 请求是否成功 |
| data | object | 返回数据 |
| data.transcription | string | 转录的文字内容 |
| data.emotion | object | 情绪识别结果（各情绪的概率分布） |
| message | string | 响应消息 |

#### 错误响应

**400 Bad Request** - 不支持的视频格式
```json
{
  "detail": "不支持的视频格式。支持的格式: mp4, avi, mov, mkv"
}
```

**400 Bad Request** - 文件大小超过限制
```json
{
  "detail": "文件大小超过限制（最大xxx字节）"
}
```

**401 Unauthorized** - 未认证或token无效
```json
{
  "detail": "未认证"
}
```

**500 Internal Server Error** - 音频转文字失败
```json
{
  "detail": "音频转文字失败: [错误详情]"
}
```

**500 Internal Server Error** - 其他处理错误
```json
{
  "detail": "处理失败: [错误详情]"
}
```

### 请求示例

#### cURL
```bash
curl -X POST "http://localhost:8000/api/v1/video/transcribe" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -F "video=@/path/to/video.mp4" \
```

---

## 2. 视频情绪分析接口

### 接口信息

- **路径**: `/api/v1/video/emotion`
- **方法**: `POST`
- **描述**: 上传视频文件，分析视频中的面部情绪
- **需要认证**: ✅ 是

### 请求参数

#### Headers
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| Authorization | string | 是 | Bearer token格式的JWT令牌 |

#### Body (multipart/form-data)
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| video | File | 是 | 视频文件 |

### 响应格式

#### 成功响应 (200 OK)

```json
{
  "success": true,
  "data": {
    "emotion_stats": {
      "angry": 15,
      "disgust": 2,
      "fear": 5,
      "happy": 120,
      "sad": 8,
      "surprise": 10,
      "neutral": 40
    }
  },
  "message": "处理成功"
}
```

#### 响应字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| success | boolean | 请求是否成功 |
| data | object | 返回数据 |
| data.emotion_stats | object | 情绪统计结果 |
| data.emotion_stats.angry | integer | 愤怒情绪出现次数 |
| data.emotion_stats.disgust | integer | 厌恶情绪出现次数 |
| data.emotion_stats.fear | integer | 恐惧情绪出现次数 |
| data.emotion_stats.happy | integer | 高兴情绪出现次数 |
| data.emotion_stats.sad | integer | 悲伤情绪出现次数 |
| data.emotion_stats.surprise | integer | 惊讶情绪出现次数 |
| data.emotion_stats.neutral | integer | 中性情绪出现次数 |
| message | string | 响应消息 |

#### 错误响应

**400 Bad Request** - 不支持的视频格式
```json
{
  "detail": "不支持的视频格式。支持的格式: mp4, avi, mov, mkv"
}
```

**400 Bad Request** - 文件大小超过限制
```json
{
  "detail": "文件大小超过限制（最大xxx字节）"
}
```

**401 Unauthorized** - 未认证或token无效
```json
{
  "detail": "未认证"
}
```

**500 Internal Server Error** - 情绪分析失败
```json
{
  "detail": "情绪分析失败: [错误详情]"
}
```

### 请求示例

#### cURL
```bash
curl -X POST "http://localhost:8000/api/v1/video/emotion" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -F "video=@/path/to/video.mp4"
```