# Python 语法笔记 - main.py 代码解析

> 面向前端开发工程师的 Python 学习笔记

## 目录
- [模块导入](#模块导入)
- [类型注解](#类型注解)
- [函数定义](#函数定义)
- [字符串操作](#字符串操作)
- [列表操作](#列表操作)
- [字典操作](#字典操作)
- [异常处理](#异常处理)
- [文件操作](#文件操作)
- [环境变量](#环境变量)
- [JSON 处理](#json-处理)
- [条件与循环](#条件与循环)
- [第三方 API](#第三方-api)

---

## 模块导入

### 基本导入
```python
import os                    # 导入整个模块
import json                  # 导入整个模块
```

### 从模块导入特定内容
```python
from typing import TypedDict  # 从 typing 模块导入 TypedDict
from openai import OpenAI     # 从 openai 包导入 OpenAI 类
from openai.types.chat import ChatCompletionMessageParam  # 导入嵌套类型
```

**对比 JavaScript:**
| Python | JavaScript |
|--------|------------|
| `import os` | `const os = require('os')` |
| `from x import y` | `import { y } from 'x'` |

---

## 类型注解

### TypedDict - 精确定义字典类型
```python
from typing import TypedDict

class Action(TypedDict):
    """智能体动作的类型定义"""
    tool_name: str
    args: dict[str, object]
```

**对比 TypeScript:**
```typescript
// TypeScript 等价写法
interface Action {
    tool_name: string;
    args: Record<string, unknown>;
}
```

### 函数参数和返回值类型
```python
def list_files() -> list[str]:        # 返回字符串列表
    return os.listdir(".")

def read_file(file_name: str) -> str:  # 参数和返回值都有类型
    ...

def parse_action(response: str) -> Action:  # 返回自定义类型
    ...
```

### List vs list - 两种类型注解写法
```python
# 方式1: 使用 typing 模块的 List (Python 3.8 及以下推荐)
from typing import List

def list_files() -> List[str]:
    return os.listdir(".")

# 方式2: 使用内置 list (Python 3.9+ 推荐)
def list_files() -> list[str]:
    return os.listdir(".")
```

**要点:**
- Python 3.9+ 推荐使用小写 `list[str]`
- Python 3.8 及以下必须使用 `List[str]`
- 两者功能完全相同

### cast - 类型转换/类型断言
```python
from typing import cast

# 用于告诉类型检查器某个值的类型
tool = cast(ChatCompletionMessageFunctionToolCall, tool_raw)
```

**对比 TypeScript:**
```typescript
// TypeScript 类型断言
const tool = tool_raw as ChatCompletionMessageFunctionToolCall;
```

---

## 函数定义

### 基本语法
```python
def function_name(param: type) -> return_type:
    """文档字符串 (docstring)"""
    # 函数体
    return value
```

### 示例
```python
def extract_markdown_block(response: str, block_type: str = "json") -> str:
    """
    从LLM响应中提取代码块内容

    参数:
        response: LLM的原始响应文本
        block_type: 要提取的代码块类型，默认为"json"

    返回:
        提取出的代码块内容
    """
    if "```" not in response:
        return response
    ...
```

**要点:**
- `def` 关键字定义函数
- 默认参数用 `=` 设置: `block_type: str = "json"`
- 三引号 `"""` 包裹文档字符串

---

## 字符串操作

### f-string 格式化
```python
var = "OPENAI_API_KEY"
f"{var}: "           # 输出: "OPENAI_API_KEY: "

# 复杂示例
f"Error: {file_name} not found."
```

**对比 JavaScript:**
```javascript
// JavaScript 模板字符串
`${var}: `
`Error: ${fileName} not found.`
```

### 字符串方法
```python
response.split("```")[1]      # 分割字符串，返回列表
code_block.strip()            # 去除首尾空白
code_block.startswith("json") # 检查是否以某字符串开头
content.strip() if content else ""  # 三元表达式
```

### 字符串切片
```python
code_block[len(block_type):]  # 从指定位置切片到末尾
# 类似 JavaScript 的 code_block.slice(block_type.length)
```

---

## 列表操作

### 列表定义
```python
agent_rules: list[ChatCompletionMessageParam] = [
    {"role": "system", "content": "..."}
]
```

### 列表合并
```python
prompt = agent_rules + memory  # 两个列表合并
# 类似 JavaScript 的 [...agent_rules, ...memory]
```

### 列表扩展
```python
memory.extend([
    {"role": "assistant", "content": response},
    {"role": "system", "content": json.dumps(result)},
])
# 类似 JavaScript 的 memory.push(...items)
```

---

## 字典操作

### 字典定义
```python
action = {
    "tool_name": "error",
    "args": {"message": "Invalid JSON response."}
}
```

### 访问和检查
```python
action["tool_name"]              # 访问值
if "tool_name" in response_json: # 检查键是否存在
    ...
```

**对比 JavaScript:**
| Python | JavaScript |
|--------|------------|
| `d["key"]` | `d["key"]` 或 `d.key` |
| `"key" in d` | `"key" in d` 或 `d.hasOwnProperty("key")` |

### 字典作为函数映射 (高级用法)
```python
# 将函数作为值存储在字典中
tool_functions = {
    "list_files": list_files,
    "read_file": read_file,
    "terminate": terminate,
}

# 通过字典键调用函数
tool_functions["list_files"]()
```

**对比 JavaScript:**
```javascript
// JavaScript - 非常相似的用法
const toolFunctions = {
    listFiles: listFiles,
    readFile: readFile,
    terminate: terminate,
};

toolFunctions["listFiles"]();
```

---

## 异常处理

### try-except 语法
```python
try:
    response_json = json.loads(response)
except json.JSONDecodeError:     # 捕获特定异常
    return {"tool_name": "error", "args": {...}}
```

### 多异常捕获
```python
try:
    with open(file_name, "r") as file:
        return file.read()
except FileNotFoundError:        # 文件不存在
    return f"Error: {file_name} not found."
except Exception as e:           # 捕获所有其他异常
    return f"Error: {str(e)}"
```

**对比 JavaScript:**
```javascript
// JavaScript
try {
    const data = JSON.parse(response);
} catch (error) {
    // 只有一种 catch
}
```

---

## 文件操作

### with 语句 (上下文管理器)
```python
with open(file_name, "r") as file:
    return file.read()
```

**要点:**
- `with` 自动处理文件关闭
- `"r"` 表示读取模式
- 类似 JavaScript 的 `using` 或手动 `try-finally`

### 文件模式
| 模式 | 说明 |
|------|------|
| `"r"` | 读取 (默认) |
| `"w"` | 写入 (覆盖) |
| `"a"` | 追加 |
| `"rb"` | 二进制读取 |

---

## 环境变量

### dotenv - 从 .env 文件加载
```python
from dotenv import load_dotenv

load_dotenv()  # 从 .env 文件加载环境变量到 os.environ
```

**.env 文件格式:**
```env
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_API_KEY=your-api-key-here
MODEL_NAME=gpt-4o
```

**安装依赖:**
```bash
pip install python-dotenv
```

### os.environ
```python
import os

os.environ["OPENAI_BASE_URL"]   # 访问环境变量 (不存在会报错)
os.environ.get(var)             # 安全访问 (不存在返回 None)
os.environ[var] = value         # 设置环境变量
```

### getpass 安全输入
```python
import getpass

getpass.getpass(f"{var}: ")  # 隐藏输入内容，适合密码/API密钥
# 类似 HTML 的 <input type="password">
```

> **注意:** 原代码使用 `getpass` 让用户手动输入敏感信息，现已重构为从 `.env` 文件读取，更加方便和安全。

---

## JSON 处理

### json 模块
```python
import json

# 解析 JSON 字符串为 Python 对象
response_json = json.loads(response)

# 将 Python 对象转换为 JSON 字符串
json.dumps(result)
```

**对比 JavaScript:**
| Python | JavaScript |
|--------|------------|
| `json.loads(str)` | `JSON.parse(str)` |
| `json.dumps(obj)` | `JSON.stringify(obj)` |

---

## 条件与循环

### while 循环
```python
iterations = 0
max_iterations = 10

while iterations < max_iterations:
    # 循环体
    iterations += 1  # 自增 (Python 没有 i++)
```

### if-elif-else
```python
if action["tool_name"] == "list_files":
    result = {"result": list_files()}
elif action["tool_name"] == "read_file":
    result = {"result": read_file(...)}
elif action["tool_name"] == "error":
    result = {"error": action["args"]["message"]}
else:
    result = {"error": "Unknown action: " + action["tool_name"]}
```

### 用户输入
```python
user_task = input("What would you like me to do? ")
# 类似 JavaScript 的 prompt() 或 readline-sync
```

### print() - 控制台输出
```python
print("Hello, World!")                    # 基本输出
print(f"Result: {result}")                # f-string 格式化输出
print(f"Error: {str(e)}")                 # 将对象转为字符串输出
```

**对比 JavaScript:**
```javascript
// JavaScript
console.log("Hello, World!");
console.log(`Result: ${result}`);
console.log(`Error: ${e.toString()}`);
```

### break - 循环控制
```python
while iterations < max_iterations:
    if should_stop:
        break  # 立即退出循环
    iterations += 1
```

**对比 JavaScript:**
```javascript
// JavaScript - 完全相同
while (iterations < max_iterations) {
    if (shouldStop) {
        break;
    }
    iterations++;
}
```

---

## 第三方 API

### OpenAI SDK
```python
from openai import OpenAI

# 创建客户端
client = OpenAI(
    base_url=os.environ["OPENAI_BASE_URL"],
    api_key=os.environ["OPENAI_API_KEY"]
)

# 调用 Chat API
response = client.chat.completions.create(
    model=os.environ["MODEL_NAME"],
    messages=messages,
    max_tokens=1024,
)

# 获取响应内容
content = response.choices[0].message.content
```

### OpenAI Tools API - 工具调用
```python
# 定义工具列表
tools = [
    {
        "type": "function",
        "function": {
            "name": "read_file",
            "description": "读取指定文件的内容",
            "parameters": {
                "type": "object",
                "properties": {
                    "file_name": {"type": "string"}
                },
                "required": ["file_name"],
            },
        },
    }
]

# 调用 API 时传入 tools 参数
response = client.chat.completions.create(
    model=os.environ["MODEL_NAME"],
    messages=messages,
    tools=tools,  # 提供可用工具
    max_tokens=1024,
)

# 检查模型是否调用了工具
if response.choices[0].message.tool_calls:
    tool_call = response.choices[0].message.tool_calls[0]

    # 获取工具名称和参数
    tool_name = tool_call.function.name
    tool_args = json.loads(tool_call.function.arguments)  # 参数是 JSON 字符串

    # 执行工具并获取结果
    result = tool_functions[tool_name](**tool_args)
```

**要点:**
- `tools` 参数告诉模型有哪些工具可用
- 模型返回 `tool_calls` 表示要调用工具
- `tool_call.function.arguments` 是 JSON 字符串，需要 `json.loads()` 解析
- 使用 `**tool_args` 将字典解包为函数参数

---

## 快速对照表

| Python | JavaScript | 说明 |
|--------|------------|------|
| `None` | `null` / `undefined` | 空值 |
| `True` / `False` | `true` / `false` | 布尔值 |
| `and` / `or` / `not` | `&&` / `\|\|` / `!` | 逻辑运算 |
| `len(x)` | `x.length` | 长度 |
| `x in list` | `list.includes(x)` | 包含检查 |
| `list.append(x)` | `list.push(x)` | 添加元素 |
| `list.extend([x,y])` | `list.push(x, y)` | 批量添加 |
| `dict["key"]` | `obj.key` / `obj["key"]` | 访问属性 |
| `f"{var}"` | `` `${var}` `` | 字符串插值 |
| `# 注释` | `// 注释` | 单行注释 |
| `"""多行"""` | `/* 多行 */` | 多行字符串/注释 |
| `print(x)` | `console.log(x)` | 控制台输出 |
| `input("提示")` | `prompt("提示")` | 用户输入 |
| `str(x)` | `String(x)` / `x.toString()` | 转字符串 |
| `int(x)` | `parseInt(x)` | 转整数 |
| `break` | `break` | 退出循环 |
| `func(**dict)` | `func(...args)` | 参数解包 |

---

## 补充：Python 特有概念

### 三元表达式
```python
content.strip() if content else ""
# 对比 JavaScript: content?.trim() ?? ""
```

### 切片语法
```python
list[1:3]     # 索引 1 到 2 (不含 3)
list[:3]      # 前 3 个元素
list[2:]      # 从索引 2 到末尾
list[::2]     # 每隔一个取一个
list[::-1]    # 反转列表
```

### None 检查
```python
if not content:     # 检查 None/空字符串/空列表
    ...

return content or ""  # 如果 content 为假，返回 ""
```

### 字典解包 (**kwargs)
```python
def read_file(file_name: str) -> str:
    return file_name

# 字典解包 - 将字典的键值对作为函数参数传递
tool_args = {"file_name": "test.txt"}
result = read_file(**tool_args)  # 等价于 read_file(file_name="test.txt")
```

**对比 JavaScript:**
```javascript
// JavaScript 展开语法
function readFile(fileName) {
    return fileName;
}

const toolArgs = { fileName: "test.txt" };
const result = readFile(...toolArgs);  // 但 JS 对象展开不能直接用于函数参数
// JavaScript 需要这样:
const result = readFile(toolArgs.fileName);
```

**要点:**
- `**dict` 将字典的键作为参数名，值作为参数值
- 字典的键必须与函数参数名匹配
- 常用于动态调用函数

### 类型转换函数
```python
str(123)        # "123" - 整数转字符串
str(e)          # 将异常对象转为字符串描述
int("123")      # 123 - 字符串转整数
float("3.14")   # 3.14 - 字符串转浮点数
bool(1)         # True - 整数转布尔值
```

**对比 JavaScript:**
```javascript
// JavaScript
String(123)        // "123"
e.toString()       // 将对象转为字符串
parseInt("123")    // 123
parseFloat("3.14") // 3.14
Boolean(1)         // true
```
