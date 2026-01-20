import { tool } from "@langchain/core/tools";
import { exec } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { z } from "zod";

const execAsync = promisify(exec);

export const readFileTool = tool(
  async ({ filePath }) => {
    const content = await fs.readFile(filePath, "utf-8");
    console.log(`[工具调用] read_file("${filePath}") - 成功读取 ${content.length} 字节`);
    return `文件内容:\n${content}`;
  },
  {
    name: "read_file",
    description:
      "用此工具来读取文件内容。当用户要求读取文件、查看代码、分析文件内容时，调用此工具。输入文件路径（可以是相对路径或绝对路径）。",
    schema: z.object({
      filePath: z.string().describe("要读取的文件路径"),
    }),
  },
);

export const writeFileTool = tool(
  async ({ filePath, content }) => {
    const dirPath = path.dirname(filePath);
    await fs.mkdir(dirPath, { recursive: true });
    await fs.writeFile(filePath, content);
    console.log(`[工具调用] write_file("${filePath}") - 成功写入 ${content.length} 字节`);
    return `文件写入成功: ${filePath}`;
  },
  {
    name: "write_file",
    description:
      "用此工具来写入文件内容。当用户要求写入文件、修改文件、添加内容时，调用此工具。输入文件路径（可以是相对路径或绝对路径）和要写入的文件内容。",
    schema: z.object({
      filePath: z.string().describe("要写入的文件路径，自动创建父级目录"),
      content: z.string().describe("要写入的文件内容"),
    }),
  },
);

export const executeCommandTool = tool(
  async ({ command, cwd }) => {
    const result = await execAsync(command, { cwd });
    console.log(`[工具调用] execute_command("${command}") - 成功执行`);
    return `命令执行成功: ${command}\n${result.stdout}`;
  },
  {
    name: "execute_command",
    description:
      "用此工具来执行命令。当用户要求执行命令、运行程序、执行操作时，调用此工具。输入要执行的命令和当前工作目录。",
    schema: z.object({
      command: z.string().describe("要执行的命令"),
      cwd: z
        .string()
        .optional()
        .default(process.cwd())
        .describe("要执行命令的当前工作目录，默认为当前工作目录"),
    }),
  },
);

export const listDirectoryTool = tool(
  async ({ directoryPath }) => {
    const files = await fs.readdir(directoryPath);
    console.log(`[工具调用] list_directory("${directoryPath}") - 成功列出 ${files.length} 个文件`);
    return `目录内容: ${files.join("\n")}`;
  },
  {
    name: "list_directory",
    description:
      "用此工具来列出目录内容。当用户要求列出目录内容、查看文件列表、查看目录结构时，调用此工具。输入目录路径。",
    schema: z.object({
      directoryPath: z.string().describe("要列出的目录路径"),
    }),
  },
);
