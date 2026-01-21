import { BaseMessage, HumanMessage, SystemMessage, ToolMessage } from '@langchain/core/messages'
import { MultiServerMCPClient } from '@langchain/mcp-adapters'
import { styleText } from 'node:util'

import { chat } from './models.js'

// 配置常量
const PROJECT_ROOT = '/Users/yingzhi/workspace/yingzhi-samples/ai/ai-agent-sample'
const USER_INFO_MCP_PATH = `${PROJECT_ROOT}/src/mcp/user-info-mcp.ts`
const MAX_ITERATIONS = 30

const mcpClient = new MultiServerMCPClient({
  mcpServers: {
    'user-info': {
      command: 'npx',
      args: ['tsx', USER_INFO_MCP_PATH],
    },
    'amap-maps': {
      url: 'https://mcp.amap.com/mcp?key=' + process.env.AMAP_MAPS_API_KEY,
    },
    filesystem: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-filesystem', PROJECT_ROOT],
    },
    'chrome-devtools': {
      command: 'npx',
      args: ['-y', 'chrome-devtools-mcp'],
    },
  },
})

const tools = await mcpClient.getTools()
const modelWithTools = chat.bindTools(tools)

async function runAgentWithTools(query: string, maxIterations = MAX_ITERATIONS): Promise<string> {
  const resources = await mcpClient.listResources()

  let resourceContent = ''
  for (const [server, mcpResources] of Object.entries(resources)) {
    for (const resource of mcpResources) {
      const content = await mcpClient.readResource(server, resource.uri)
      for (const item of content) {
        resourceContent += item.text
      }
    }
  }

  const messages: BaseMessage[] = [new SystemMessage(resourceContent), new HumanMessage(query)]

  for (let i = 0; i < maxIterations; i++) {
    console.log(styleText('green', `⏳ 正在等待 AI 思考...`))

    const response = await modelWithTools.invoke(messages)
    messages.push(response)

    if (!response.tool_calls || response.tool_calls.length === 0) {
      const contentStr =
        typeof response.content === 'string'
          ? response.content
          : response.content.map((block) => ('text' in block ? block.text : '')).join('')
      console.log(`\n✨ AI 最终回复:\n${contentStr}\n`)
      return contentStr
    }

    console.log(styleText('blue', `🔍 检测到 ${response.tool_calls.length} 个工具调用`))

    for (const toolCall of response.tool_calls) {
      const foundTool = tools.find((t) => t.name === toolCall.name)
      if (foundTool) {
        console.log(styleText('yellow', `🔧 调用工具: ${toolCall.name}`))
        console.log(styleText('yellow', `📝 参数: ${JSON.stringify(toolCall.args, null, 2)}`))

        try {
          const toolResult = await foundTool.invoke(toolCall.args)
          const toolResultText =
            typeof toolResult === 'string' ? toolResult : JSON.stringify(toolResult)

          console.log(styleText('green', `✅ 返回: ${toolResultText}`))

          messages.push(
            new ToolMessage({
              content: toolResultText,
              tool_call_id: toolCall.id!,
            }),
          )
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error)
          console.log(styleText('red', `❌ 工具执行失败: ${errorMessage}`))

          messages.push(
            new ToolMessage({
              content: `错误: ${errorMessage}`,
              tool_call_id: toolCall.id!,
            }),
          )
        }
      }
    }
  }

  throw new Error(`Agent 无法在 ${maxIterations} 次迭代内完成任务。`)
}

try {
  await runAgentWithTools('查询用户001的信息')
} catch (error) {
  console.error('Agent 执行失败:', error)
  process.exit(1)
} finally {
  await mcpClient.close()
}
