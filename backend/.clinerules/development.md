## 开发规范

### 技术栈

- 包管理:uv
- python:3.12
- fastapi


### 项目架构

```
backend/
├── config.yml              # 配置文件（包含API密钥）
├── config.example.yml      # 配置文件模板
├── config.py               # 配置加载器（单例模式）
├── prompts.py              # OpenAI提示词管理
├── main.py                 # FastAPI应用入口
├── routers/                # 路由层
├── services/               # 服务层（业务逻辑）
├── models/                 # 数据模型层
│   └── schemas.py          # Pydantic模型
└── utils/                  # 工具层
```

### 注意事项

- 保持代码整洁、结构清晰
- 遇到不清楚的问题或者报错时使用context7查询文档