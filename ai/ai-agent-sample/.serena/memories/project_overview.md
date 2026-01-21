# AI Agent Sample 项目概述

## 项目目的

这是一个 AI 代理示例项目，展示了如何使用 LangChain 和 DeepSeek 创建能够执行工具调用的 AI 代理。主要包含两个示例：

### 1. Mini Cursor (mini-cursor.ts)

一个简单的项目管理助手代理，能够：

- 读取和写入文件
- 执行系统命令
- 列出目录内容
- 自动创建和配置项目（如 React TodoList 应用）

### 2. MCP 集成示例 (mcp-test.ts)

一个使用 Model Context Protocol (MCP) 的复杂代理，支持多个 MCP 服务器：

- 用户信息查询服务
- 高德地图服务
- 文件系统服务
- Chrome 开发者工具

## 技术栈

- **语言**: TypeScript (ESNext)
- **框架**: LangChain Core
- **AI 模型**: DeepSeek (deepseek-chat)
- **工具协议**: Model Context Protocol (MCP)
- **运行时**: Node.js
- **包管理**: pnpm
- **代码质量**: oxlint (linting), oxfmt (formatting)
- **类型验证**: Zod

## 代码库结构

```
src/
├── mini-cursor.ts      # 基础 AI 代理示例
├── mcp-test.ts         # MCP 集成示例
├── models.ts           # DeepSeek 模型配置
├── tools.ts            # 基础工具定义
└── mcp/
    └── user-info-map.ts # 用户信息 MCP 服务器
```
