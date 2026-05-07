# DeepSeek API 响应字段规范

> 基于 DeepSeek v3.2 混合推理模型实际测试结果

## 关键发现

### 1. 统一使用 `deepseek-chat` 模型接入

- DeepSeek v3.2 是混合推理模型，统一通过 `model="deepseek-chat"` 接入
- 思考模式（thinking）默认开启
- 通过参数控制思考开关和强度：
  - `extra_body={"thinking": {"type": "enabled"}}` — 开启思考（默认）
  - `extra_body={"thinking": {"type": "disabled"}}` — 关闭思考
  - `reasoning_effort="high"` — 思考强度（默认 high，可选 high/max）
  - low/medium 会映射为 high，xhigh 会映射为 max

### 2. 流式响应 Chunk 结构

每个 chunk 为 `ChatCompletionChunk` 对象：

```
chunk.id            = "f9690524-4040-4cce-be70-5ca1254e098c"  # 同一请求所有 chunk 相同
chunk.model         = "deepseek-v4-pro"
chunk.created       = 1778143728                               # Unix timestamp
chunk.object        = "chat.completion.chunk"
chunk.choices[0]:
  .index            = 0
  .finish_reason    = None | "stop"
  .delta:
    .role               = "assistant" | None     # 仅第一个 chunk 有值
    .content            = str | None             # 正文内容片段
    .reasoning_content  = str | None             # 推理内容片段
    .function_call      = None
    .tool_calls         = None
    .refusal            = None
chunk.usage         = CompletionUsage(...)  # 仅最后一个 chunk 有值
```

### 3. 流式输出分阶段

流式响应分为两个阶段，**先输出 reasoning_content，再输出 content**：

```
阶段 1（推理阶段）:
  delta.reasoning_content = "文本片段"
  delta.content = None

--- 切换点 ---

阶段 2（正文阶段）:
  delta.reasoning_content = None
  delta.content = "文本片段"
```

### 4. 各阶段 Chunk 示例

**第 1 个 Chunk（开始标记）：**
```json
{
  "delta": {
    "role": "assistant",
    "content": null,
    "reasoning_content": ""   // 空字符串，非 null
  },
  "finish_reason": null
}
```

**推理阶段 Chunk：**
```json
{
  "delta": {
    "role": null,
    "content": null,
    "reasoning_content": "We need"  // 推理内容片段
  },
  "finish_reason": null
}
```

**切换到正文的第一个 Chunk：**
```json
{
  "delta": {
    "role": null,
    "content": "9",                // 正文开始
    "reasoning_content": null       // 变为 null
  },
  "finish_reason": null
}
```

**正文阶段 Chunk：**
```json
{
  "delta": {
    "role": null,
    "content": ".8 is",           // 正文片段
    "reasoning_content": null
  },
  "finish_reason": null
}
```

**最后一个 Chunk（结束标记）：**
```json
{
  "delta": {
    "role": null,
    "content": "",                  // 空字符串
    "reasoning_content": null
  },
  "finish_reason": "stop"
}
```

### 5. Usage 统计（仅最后一个 Chunk）

```python
CompletionUsage(
  completion_tokens=225,
  prompt_tokens=17,
  total_tokens=242,
  completion_tokens_details=CompletionTokensDetails(
    reasoning_tokens=120,           # 推理消耗的 token 数
    ...
  ),
  prompt_tokens_details=PromptTokensDetails(
    cached_tokens=0,
  ),
  prompt_cache_hit_tokens=0,
  prompt_cache_miss_tokens=17,
)
```

### 6. 多轮对话消息格式

Turn 2 时，assistant 消息需包含 `reasoning_content` 字段：

```python
messages = [
    {"role": "user", "content": "What is 15 + 28?"},
    {
        "role": "assistant",
        "reasoning_content": "...(上一轮的推理内容)...",  # API 会忽略但建议保留
        "content": "15 + 28 = 43"
    },
    {"role": "user", "content": "Now multiply that result by 3"}
]
```

### 7. 判断逻辑（前端 SSE 解析）

```typescript
for (chunk of stream) {
  const delta = chunk.choices[0].delta;

  if (delta.reasoning_content !== null && delta.reasoning_content !== undefined) {
    // → 追加到思考过程展示区
    appendReasoning(delta.reasoning_content);
  }

  if (delta.content !== null && delta.content !== undefined && delta.content !== '') {
    // → 追加到正文展示区
    appendContent(delta.content);
  }

  if (chunk.choices[0].finish_reason === 'stop') {
    // → 流式结束
    finishStream();
  }
}
```

## 后端 SSE 转发格式设计

后端接收 OpenAI SDK 的 chunk 后，转发为以下 SSE 格式给前端：

```
data: {"type": "reasoning", "text": "We need to compare..."}
data: {"type": "reasoning", "text": " these numbers"}
data: {"type": "content", "text": "9.8 is greater"}
data: {"type": "content", "text": " than 9.11"}
data: {"type": "done", "usage": {"reasoning_tokens": 120, "total_tokens": 242}}
```

## 调用参数汇总

| 参数 | 值 | 说明 |
|------|----|----|
| model | `"deepseek-chat"` | 统一使用 deepseek-chat 接入（v3.2 混合推理模型） |
| messages | `[{role, content}]` | 对话历史 |
| stream | `True` | 流式输出 |
| reasoning_effort | `"high"` / `"max"` | 思考强度（默认 high） |
| extra_body | `{"thinking": {"type": "enabled"}}` | 开启思考模式（默认开启） |
| extra_body | `{"thinking": {"type": "disabled"}}` | 关闭思考模式（纯对话） |

## 两种使用模式

### 模式 1：开启思考（推理模式）
```python
response = client.chat.completions.create(
    model="deepseek-chat",
    messages=messages,
    stream=True,
    reasoning_effort="high",
    extra_body={"thinking": {"type": "enabled"}},
)
```

### 模式 2：关闭思考（纯对话模式）
```python
response = client.chat.completions.create(
    model="deepseek-chat",
    messages=messages,
    stream=True,
    extra_body={"thinking": {"type": "disabled"}},
)
```
