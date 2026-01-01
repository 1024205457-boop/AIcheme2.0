# 用户认证接口文档

## 基础信息

- **基础路径**: `/api/v1/auth`
- **标签**: 用户认证

---

## 1. 用户注册

### 接口信息
- **接口地址**: `POST /api/v1/auth/register`
- **接口描述**: 新用户注册，创建账号
- **认证要求**: 无需认证

### 请求参数

#### Body (application/json)

| 参数名 | 类型 | 必填 | 描述 | 示例 |
|--------|------|------|------|------|
| phone | string | 是 | 手机号，必须是11位数字 | "13800138000" |
| password | string | 是 | 密码，至少6位 | "password123" |

#### 请求示例

```json
{
  "phone": "13800138000",
  "password": "password123"
}
```

### 响应数据

#### 成功响应 (200)

```json
{
  "success": true,
  "message": "注册成功",
  "data": {
    "user_id": 1,
    "phone": "13800138000",
    "nickname": "momo"
  }
}
```

#### 响应字段说明

| 字段名 | 类型 | 描述 |
|--------|------|------|
| success | boolean | 操作是否成功 |
| message | string | 提示信息 |
| data | object | 返回的用户数据 |
| data.user_id | integer | 用户ID |
| data.phone | string | 手机号 |
| data.nickname | string | 用户昵称（默认为"momo"） |

#### 错误响应

**400 Bad Request** - 参数错误

```json
{
  "detail": "手机号格式不正确，必须是11位数字"
}
```

```json
{
  "detail": "该手机号已被注册"
}
```

**500 Internal Server Error** - 服务器错误

```json
{
  "detail": "注册失败: {错误详情}"
}
```

### 业务规则

1. 手机号必须是11位数字
2. 密码长度至少6位
3. 每个手机号只能注册一次

---

## 2. 用户登录

### 接口信息
- **接口地址**: `POST /api/v1/auth/login`
- **接口描述**: 用户登录，获取访问令牌
- **认证要求**: 无需认证

### 请求参数

#### Body (application/json)

| 参数名 | 类型 | 必填 | 描述 | 示例 |
|--------|------|------|------|------|
| phone | string | 是 | 手机号 | "13800138000" |
| password | string | 是 | 密码 | "password123" |

#### 请求示例

```json
{
  "phone": "13800138000",
  "password": "password123"
}
```

### 响应数据

#### 成功响应 (200)

```json
{
  "success": true,
  "message": "登录成功",
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "token_type": "bearer",
    "user": {
      "user_id": 1,
      "phone": "13800138000",
      "nickname": "momo"
    }
  }
}
```

#### 响应字段说明

| 字段名 | 类型 | 描述 |
|--------|------|------|
| success | boolean | 操作是否成功 |
| message | string | 提示信息 |
| data | object | 返回的登录数据 |
| data.access_token | string | JWT访问令牌 |
| data.token_type | string | 令牌类型（固定为"bearer"） |
| data.user | object | 用户信息 |
| data.user.user_id | integer | 用户ID |
| data.user.phone | string | 手机号 |
| data.user.nickname | string | 用户昵称 |

#### 错误响应

**401 Unauthorized** - 认证失败

```json
{
  "detail": "手机号或密码错误"
}
```

**500 Internal Server Error** - 服务器错误

```json
{
  "detail": "登录失败: {错误详情}"
}
```

### 业务规则

1. 登录成功后返回JWT令牌
2. 令牌需要在后续需要认证的接口中使用
3. 令牌的有效期由系统配置决定

### 使用说明

登录成功后，在后续需要认证的接口请求中，需要在请求头中携带返回的access_token：

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 3. 获取当前用户信息

### 接口信息
- **接口地址**: `GET /api/v1/auth/profile`
- **接口描述**: 获取当前登录用户的详细信息
- **认证要求**: 需要JWT令牌

### 请求参数

#### Headers

| 参数名 | 类型 | 必填 | 描述 | 示例 |
|--------|------|------|------|------|
| Authorization | string | 是 | JWT访问令牌 | "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." |

#### 请求示例

```bash
curl -X GET "http://localhost:8000/api/v1/auth/profile" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### 响应数据

#### 成功响应 (200)

```json
{
  "success": true,
  "message": "获取成功",
  "data": {
    "user_id": 1,
    "phone": "13800138000",
    "nickname": "momo",
    "memory": "用户喜欢科技类内容",
    "created_at": "2026-01-01T13:00:00"
  }
}
```

#### 响应字段说明

| 字段名 | 类型 | 描述 |
|--------|------|------|
| success | boolean | 操作是否成功 |
| message | string | 提示信息 |
| data | object | 返回的用户数据 |
| data.user_id | integer | 用户ID |
| data.phone | string | 手机号 |
| data.nickname | string | 用户昵称 |
| data.memory | string \| null | 系统对用户的记忆信息 |
| data.created_at | string \| null | 账号创建时间（ISO 8601格式） |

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

**500 Internal Server Error** - 服务器错误

```json
{
  "detail": "获取用户信息失败: {错误详情}"
}
```

---

## 4. 更新当前用户信息

### 接口信息
- **接口地址**: `PUT /api/v1/auth/profile`
- **接口描述**: 更新当前登录用户的昵称或密码
- **认证要求**: 需要JWT令牌

### 请求参数

#### Headers

| 参数名 | 类型 | 必填 | 描述 | 示例 |
|--------|------|------|------|------|
| Authorization | string | 是 | JWT访问令牌 | "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." |

#### Body (application/json)

| 参数名 | 类型 | 必填 | 描述 | 示例 |
|--------|------|------|------|------|
| nickname | string | 否 | 新昵称 | "小明" |
| password | string | 否 | 新密码，至少6位 | "newpassword123" |

**注意**: nickname 和 password 至少需要提供一个

#### 请求示例

**只更新昵称**:
```json
{
  "nickname": "小明"
}
```

**只更新密码**:
```json
{
  "password": "newpassword123"
}
```

**同时更新昵称和密码**:
```json
{
  "nickname": "小明",
  "password": "newpassword123"
}
```

**完整请求示例**:
```bash
curl -X PUT "http://localhost:8000/api/v1/auth/profile" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{"nickname": "小明", "password": "newpassword123"}'
```

### 响应数据

#### 成功响应 (200)

```json
{
  "success": true,
  "message": "更新成功",
  "data": {
    "user_id": 1,
    "phone": "13800138000",
    "nickname": "小明"
  }
}
```

#### 响应字段说明

| 字段名 | 类型 | 描述 |
|--------|------|------|
| success | boolean | 操作是否成功 |
| message | string | 提示信息 |
| data | object | 返回的用户数据 |
| data.user_id | integer | 用户ID |
| data.phone | string | 手机号 |
| data.nickname | string | 更新后的昵称 |

#### 错误响应

**400 Bad Request** - 参数错误

```json
{
  "detail": "请至少提供一个需要更新的字段"
}
```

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

**500 Internal Server Error** - 服务器错误

```json
{
  "detail": "更新用户信息失败: {错误详情}"
}
```

---