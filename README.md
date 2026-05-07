# ChatGPT Clone

基于 React + FastAPI + DeepSeek API 的类 ChatGPT 对话问答系统。

## 项目结构

```
ChatGpt/
├── frontend/    # React + Vite + TailwindCSS 前端
├── backend/     # FastAPI 后端
└── README.md
```

## 快速启动

### 1. 配置环境变量

编辑 `backend/.env`，填入你的 DeepSeek API Key：

```
DEEPSEEK_API_KEY=sk-your-key-here
```

### 2. 启动后端

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 3. 启动前端

```bash
cd frontend
npm install
npm run dev
```

访问 http://localhost:5173 查看应用。

## 健康检查

- 后端 API: `GET http://localhost:8000/api/health`
- DeepSeek 连通性: `GET http://localhost:8000/api/health/llm`
