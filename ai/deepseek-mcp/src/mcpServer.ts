import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import process from "node:process";
import { z } from "zod";

// 创建一个MCP服务器实例
const server = new McpServer({
  name: "calculator-server",
  version: "1.0.0",
});

// 主函数
async function main() {
  try {
    console.error("启动计算器服务器...");

    // 添加一个处理用户计算请求的工具
    server.tool(
      "calculate",
      "执行数学计算操作，包括加减乘除",
      {
        operation: z.enum(["add", "subtract", "multiply", "divide"]),
        a: z.number().describe("第一个数字"),
        b: z.number().describe("第二个数字"),
      },
      async ({ operation, a, b }) => {
        console.error(`执行操作: ${operation}, a=${a}, b=${b}`);

        // 处理所有计算操作
        let result;
        switch (operation) {
          case "add":
            result = a + b;
            break;
          case "subtract":
            result = a - b;
            break;
          case "multiply":
            result = a * b;
            break;
          case "divide":
            if (b === 0) {
              return {
                isError: true,
                content: [{ type: "text", text: "错误: 除数不能为零" }],
              };
            }
            result = a / b;
            break;
        }

        return {
          content: [{ type: "text", text: `计算结果: ${result}` }],
        };
      }
    );

    // 创建一个基于标准输入/输出的传输层
    const transport = new StdioServerTransport();

    // 连接服务器到传输层
    await server.connect(transport);

    console.error("计算器服务器已启动并等待连接");
  } catch (error) {
    console.error("服务器错误:", error);
    process.exit(1);
  }
}

// 启动服务器
main().catch((error) => {
  console.error("未捕获的错误:", error);
  process.exit(1);
});
