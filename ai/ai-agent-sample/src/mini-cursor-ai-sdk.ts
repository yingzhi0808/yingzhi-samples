import { deepseek } from "@ai-sdk/deepseek";
import { generateText, tool } from "ai";
import z from "zod";
import fs from "node:fs/promises";

const model = deepseek("deepseek-chat");

const result = await generateText({
  model,
  system: `你是一个代码助手，可以使用工具读取文件并解释代码。

工作流程：
1. 用户要求读取文件时，立即调用 read_file 工具
2. 等待工具返回文件内容
3. 基于文件内容进行分析和解释

可用工具：
- read_file: 读取文件内容（使用此工具来获取文件内容）
`,
  prompt: "请读取 ./src/index.ts 文件内容并解释代码",
  tools: {
    read_file: tool({
      description:
        "用此工具来读取文件内容。当用户要求读取文件、查看代码、分析文件内容时，调用此工具。输入文件路径（可以是相对路径或绝对路径）。",
      inputSchema: z.object({
        filePath: z.string().describe("要读取的文件路径"),
      }),
      async execute({ filePath }) {
        const content = await fs.readFile(filePath, "utf-8");
        console.log(
          `  [工具调用] read_file("${filePath}") - 成功读取 ${content.length} 字节`
        );
        return `文件内容:\n${content}`;
      },
    }),
  },
});

console.log(
  (await generateText({
    model,
    messages: result.response.messages,
  })).content
);
