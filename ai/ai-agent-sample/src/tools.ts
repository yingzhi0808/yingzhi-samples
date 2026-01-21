import { tool } from '@langchain/core/tools'
import { exec } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { z } from 'zod'

const execAsync = promisify(exec)

export const readFileTool = tool(
  async ({ filePath }) => {
    const content = await fs.readFile(filePath, 'utf-8')
    return `✓ 文件读取成功\n路径: ${filePath}\n内容:\n${content}`
  },
  {
    name: 'read_file',
    description: '读取文件内容。当用户要求读取文件、查看代码、分析文件内容时使用。',
    schema: z.object({
      filePath: z.string().describe('要读取的文件路径（相对路径或绝对路径）'),
    }),
  },
)

export const writeFileTool = tool(
  async ({ filePath, content }) => {
    const dirPath = path.dirname(filePath)
    await fs.mkdir(dirPath, { recursive: true })
    await fs.writeFile(filePath, content)
    return `✓ 文件写入成功\n路径: ${filePath}`
  },
  {
    name: 'write_file',
    description: '写入文件内容。当用户要求写入文件、修改文件、添加内容时使用。',
    schema: z.object({
      filePath: z.string().describe('要写入的文件路径（自动创建父级目录）'),
      content: z.string().describe('要写入的文件内容'),
    }),
  },
)

export const executeCommandTool = tool(
  async ({ command, cwd }) => {
    const result = await execAsync(command, { cwd })
    const output = result.stdout || result.stderr
    return `✓ 命令执行成功\n命令: ${command}\n工作目录: ${cwd}\n输出:\n${output}`
  },
  {
    name: 'execute_command',
    description: '执行系统命令。当用户要求执行命令、运行程序、执行操作时使用。',
    schema: z.object({
      command: z.string().describe('要执行的命令'),
      cwd: z
        .string()
        .optional()
        .default(process.cwd())
        .describe('执行命令的工作目录（默认为当前工作目录）'),
    }),
  },
)

export const listDirectoryTool = tool(
  async ({ directoryPath }) => {
    const files = await fs.readdir(directoryPath)
    return `✓ 目录列出成功\n路径: ${directoryPath}\n内容:\n${files.join('\n')}`
  },
  {
    name: 'list_directory',
    description: '列出目录内容。当用户要求列出目录内容、查看文件列表、查看目录结构时使用。',
    schema: z.object({
      directoryPath: z.string().describe('要列出的目录路径'),
    }),
  },
)
