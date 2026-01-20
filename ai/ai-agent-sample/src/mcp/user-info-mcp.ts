import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  [key: string]: string;
}

interface Database {
  users: Record<string, User>;
}

const database: Database = {
  users: {
    "001": {
      id: "001",
      name: "张三",
      email: "zhangsan@example.com",
      role: "admin",
    },
    "002": { id: "002", name: "李四", email: "lisi@example.com", role: "user" },
    "003": {
      id: "003",
      name: "王五",
      email: "wangwu@example.com",
      role: "user",
    },
  },
};

const server = new McpServer({
  name: "user-info-mcp",
  version: "1.0.0",
  title: "User Info MCP",
  description: "查询用户信息的 MCP 服务",
});

server.registerTool(
  "query_user",
  {
    description: "查询用户信息，输入用户 ID",
    inputSchema: z.object({
      userId: z.string().describe("用户 ID"),
    }),
  },
  ({ userId }) => {
    if (!database.users[userId]) {
      return {
        content: [
          {
            type: "text",
            text: `用户 ${userId} 不存在`,
          },
        ],
      };
    }

    return {
      content: [
        {
          type: "text",
          text: `用户 ${userId} 信息: \n- ID: ${database.users[userId].id}\n- 姓名: ${database.users[userId].name}\n- 邮箱: ${database.users[userId].email}\n- 角色: ${database.users[userId].role}`,
        },
      ],
      structuredContent: database.users[userId],
    };
  },
);

server.registerResource(
  "使用指南",
  "docs://guide",
  {
    description: "MCP Server 使用文档",
    mimeType: "text/plain",
  },
  () => {
    return {
      contents: [
        {
          uri: "docs://guide",
          mimeType: "text/plain",
          text: `# MCP Server 使用指南

## 功能：提供用户查询等工具。

## 使用：在 Cursor 等 MCP Client 中通过自然语言对话，Cursor 会自动调用相应工具。`,
        },
      ],
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
