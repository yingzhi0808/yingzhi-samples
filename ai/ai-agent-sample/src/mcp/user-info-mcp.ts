import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'

// 类型定义
interface User extends Record<string, string> {
  id: string
  name: string
  email: string
  role: string
}

interface Database {
  users: Record<string, User>
}

// 数据库
const database: Database = {
  users: {
    '001': {
      id: '001',
      name: '张三',
      email: 'zhangsan@example.com',
      role: 'admin',
    },
    '002': {
      id: '002',
      name: '李四',
      email: 'lisi@example.com',
      role: 'user',
    },
    '003': {
      id: '003',
      name: '王五',
      email: 'wangwu@example.com',
      role: 'user',
    },
  },
}

// MCP 服务器
const server = new McpServer({
  name: 'user-info-mcp',
  version: '1.0.0',
  title: 'User Info MCP',
  description: '查询用户信息的 MCP 服务',
})

// 注册查询用户工具
server.registerTool(
  'query_user',
  {
    description: '查询用户信息，输入用户 ID',
    inputSchema: z.object({
      userId: z.string().describe('用户 ID'),
    }),
  },
  ({ userId }) => {
    const user = database.users[userId]

    if (!user) {
      return {
        content: [
          {
            type: 'text',
            text: `用户 ${userId} 不存在`,
          },
        ],
      }
    }

    const userText = [
      `用户 ${userId} 信息:`,
      `- ID: ${user.id}`,
      `- 姓名: ${user.name}`,
      `- 邮箱: ${user.email}`,
      `- 角色: ${user.role}`,
    ].join('\n')

    return {
      content: [
        {
          type: 'text',
          text: userText,
        },
      ],
      structuredContent: user,
    }
  },
)

// 注册使用指南资源
server.registerResource(
  '使用指南',
  'docs://guide',
  {
    description: 'MCP Server 使用文档',
    mimeType: 'text/plain',
  },
  () => {
    return {
      contents: [
        {
          uri: 'docs://guide',
          mimeType: 'text/plain',
          text: `# MCP Server 使用指南

## 功能：提供用户查询等工具。

## 使用：在 Cursor 等 MCP Client 中通过自然语言对话，Cursor 会自动调用相应工具。`,
        },
      ],
    }
  },
)

const transport = new StdioServerTransport()
await server.connect(transport)
