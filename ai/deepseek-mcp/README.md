# DeepSeek 命令行客户端

这是一个简单的命令行客户端，用于与 DeepSeek 模型进行交互，支持 Model Context Protocol (MCP) 功能。

## 功能特点

- 交互式聊天界面
- 支持 DeepSeek-v3-241226 模型
- 支持使用 MCP 进行函数调用
- 内置数学计算器工具
- 简单易用的命令行界面
- 彩色输出提示

## 安装

1. 克隆仓库：

```bash
git clone <repository-url>
cd deepseek-cli
```

2. 安装依赖：

```bash
pnpm install
```

3. 编译 TypeScript 代码：

```bash
pnpm build
```

4. 配置环境变量：
   创建 `.env` 文件并设置以下必需的环境变量：

```
OPENAI_API_KEY=您的API密钥
OPENAI_BASE_URL=API基础URL
```

## 使用方法

启动客户端：

```bash
pnpm start
```

在交互式界面中：

- 输入问题并按回车发送
- 输入 "exit" 或按 Ctrl+C 退出程序
- 尝试让 AI 进行计算，例如："计算 5 加 3" 或 "17 乘以 24 等于多少?"

## MCP 功能

该客户端集成了 Model Context Protocol (MCP) 支持，使 DeepSeek 模型能够调用外部工具。目前支持的工具包括：

- `calculate`: 执行基本数学计算（加法、减法、乘法、除法）

MCP 实现允许模型识别需要计算的问题，并自动调用适当的工具处理请求。

## 许可证

MIT
