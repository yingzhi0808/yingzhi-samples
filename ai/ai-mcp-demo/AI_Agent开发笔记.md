# AI Agent 开发笔记

> 基于 `02-AgentLoopWithFunctionCalling.ipynb` 代码整理

## 1. 智能体核心架构

### 1.1 基本组成部分

```
┌─────────────────────────────────────────────────────────┐
│                    AI Agent 架构                         │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     │
│  │  工具定义   │  │  系统提示   │  │  对话记忆   │     │
│  │  (Tools)    │  │  (System)   │  │  (Memory)   │     │
│  └─────────────┘  └─────────────┘  └─────────────┘     │
│                        ↓                                │
│              ┌─────────────────┐                        │
│              │   智能体循环    │                        │
│              │  (Agent Loop)   │                        │
│              └─────────────────┘                        │
│                        ↓                                │
│              ┌─────────────────┐                        │
│              │   工具执行      │                        │
│              │  (Execution)    │                        │
│              └─────────────────┘                        │
└─────────────────────────────────────────────────────────┘
```

---

## 2. 工具系统设计

### 2.1 工具函数定义

```python
# 工具函数映射字典 - 核心设计模式
tool_functions = {
    "list_files": list_files,    # 文件操作
    "read_file": read_file,      # 内容读取
    "terminate": terminate       # 流程控制
}
```

**设计要点：**
- 使用字典映射实现工具名称到函数的动态调用
- 便于扩展新工具，只需添加新函数和映射关系

### 2.2 工具配置规范

```python
tools = [
    {
        "type": "function",
        "function": {
            "name": "工具名称",
            "description": "工具描述（LLM理解用途的关键）",
            "parameters": {
                "type": "object",
                "properties": {
                    "参数名": {"type": "参数类型"}
                },
                "required": ["必需参数列表"]
            }
        }
    }
]
```

**配置要素：**

| 要素 | 作用 | 重要性 |
|------|------|--------|
| `name` | 工具唯一标识 | 必须 |
| `description` | 帮助LLM理解何时使用 | 关键 |
| `parameters` | 定义输入规范 | 必须 |
| `required` | 必需参数列表 | 可选 |

---

## 3. 系统提示设计

```python
agent_rules = [{
    "role": "system",
    "content": """
You are an AI agent that can perform tasks by using available tools.

If a user asks about files, documents, or content, first list the files before reading them.

When you are done, terminate the conversation by using the "terminate" tool.
"""
}]
```

**设计原则：**
1. 明确角色定位（是什么）
2. 指定行为规则（怎么做）
3. 定义终止条件（何时结束）

---

## 4. 智能体循环模式

### 4.1 循环结构

```
┌──────────────────────────────────┐
│          智能体循环              │
├──────────────────────────────────┤
│  1. 构建消息（系统+记忆）        │
│           ↓                      │
│  2. 调用 LLM 获取响应            │
│           ↓                      │
│  3. 判断响应类型                 │
│      ├── 工具调用 → 执行工具     │
│      └── 文本响应 → 结束循环     │
│           ↓                      │
│  4. 更新对话记忆                 │
│           ↓                      │
│  5. 迭代计数 + 1                 │
│           ↓                      │
│  6. 检查终止条件                 │
└──────────────────────────────────┘
```

### 4.2 核心代码模式

```python
iterations = 0
max_iterations = 10  # 防止无限循环

while iterations < max_iterations:
    # 1. 构建消息
    messages = agent_rules + memory

    # 2. 调用 LLM
    response = client.chat.completions.create(
        model=MODEL_NAME,
        messages=messages,
        tools=tools,
        max_tokens=1024
    )

    # 3. 处理响应
    if response.choices[0].message.tool_calls:
        # 执行工具并更新记忆
    else:
        # 返回文本并结束
        break

    iterations += 1
```

---

## 5. 对话记忆管理

### 5.1 记忆结构

```python
memory = [
    {"role": "user", "content": "用户任务"},
    {"role": "assistant", "content": "动作JSON"},
    {"role": "user", "content": "执行结果JSON"},
    # ... 循环累积
]
```

### 5.2 记忆更新模式

```python
# 工具执行后更新记忆
memory.extend([
    {"role": "assistant", "content": json.dumps(action)},  # 记录动作
    {"role": "user", "content": json.dumps(result)}        # 记录结果
])
```

**记忆管理要点：**
- 使用 `extend` 批量添加消息
- 动作和结果成对记录
- 保持对话上下文完整性

---

## 6. 工具执行流程

```python
# 提取工具信息
tool = response.choices[0].message.tool_calls[0]
tool_name = tool.function.name
tool_args = json.loads(tool.function.arguments)

# 执行工具
if tool_name in tool_functions:
    try:
        result = {"result": tool_functions[tool_name](**tool_args)}
    except Exception as e:
        result = {"error": f"Error: {str(e)}"}
else:
    result = {"error": f"Unknown tool: {tool_name}"}
```

**执行模式：**
1. 从 LLM 响应中解析工具名和参数
2. 通过字典映射动态调用函数
3. 异常捕获确保稳定性
4. 统一结果格式便于后续处理

---

## 7. 关键设计模式总结

| 模式 | 实现 | 作用 |
|------|------|------|
| **工具注册表** | `tool_functions` 字典 | 解耦工具定义与调用 |
| **记忆累积** | `memory.extend()` | 保持上下文连续性 |
| **循环保护** | `max_iterations` | 防止无限循环 |
| **异常处理** | `try-except` 包裹工具执行 | 保证系统稳定性 |
| **JSON 通信** | 工具参数和结果都用 JSON | 统一数据格式 |

---

## 8. 扩展建议

### 添加新工具的步骤：

1. **定义工具函数**
```python
def new_tool(param: str) -> str:
    # 实现逻辑
    return result
```

2. **注册到映射表**
```python
tool_functions["new_tool"] = new_tool
```

3. **添加工具配置**
```python
tools.append({
    "type": "function",
    "function": {
        "name": "new_tool",
        "description": "工具描述",
        "parameters": {...}
    }
})
```

---

## 9. 最佳实践清单

- [ ] 系统提示清晰定义角色和终止条件
- [ ] 工具描述准确说明使用场景
- [ ] 设置最大迭代次数防止死循环
- [ ] 所有工具调用都有异常处理
- [ ] 对话记忆完整记录动作和结果
- [ ] 工具执行结果格式统一（result/error）
- [ ] 使用环境变量管理 API 配置

---

## 10. 参考资源

- 源代码：`02-AgentLoopWithFunctionCalling.ipynb`
- OpenAI Function Calling 文档
- LangChain Tool 设计模式
