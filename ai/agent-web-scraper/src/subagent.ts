import { MultiServerMCPClient } from "@langchain/mcp-adapters";
import { deepseek } from "./model";
import {
  BaseMessage,
  HumanMessage,
  SystemMessage,
  ToolMessage,
} from "@langchain/core/messages";
import { styleText } from "node:util";

const mcpClient = new MultiServerMCPClient({
  mcpServers: {
    MyMcpServer: {
      command: "uvx",
      args: ["mcp-server-fetch", "--ignore-robots-txt"],
    },
  },
});

const tools = await mcpClient.getTools();
const modelWithTools = deepseek.withStructuredOutput(tools);

async function runAgentWithTools({
  query,
  maxIterations = 30,
  structuredOutput = false,
}: {
  query: string;
  maxIterations?: number;
  structuredOutput?: boolean;
}) {
  const agent = structuredOutput
    ? modelWithTools.bindTools(tools)
    : modelWithTools;
  const res = await mcpClient.listResources();

  let resourceContent = "";
  for (const [serverName, resources] of Object.entries(res)) {
    for (const resource of resources) {
      const content = await mcpClient.readResource(serverName, resource.uri);
      resourceContent += content[0].text;
    }
  }
  const messages: BaseMessage[] = [
    new SystemMessage(resourceContent),
    new HumanMessage(query),
  ];

  for (let i = 0; i < maxIterations; i++) {
    console.log(styleText("green", `⏳ 正在等待 AI 思考...`));
    const response = await modelWithTools.invoke(messages);
    console.log(response);
    messages.push(response);

    // 检查是否有工具调用
    if (!response.tool_calls || response.tool_calls.length === 0) {
      console.log(`\n✨ AI 最终回复:\n${response.content}\n`);
      return response.content;
    }

    console.log(
      styleText("blue", `🔍 检测到 ${response.tool_calls.length} 个工具调用`)
    );
    for (const toolCall of response.tool_calls) {
      console.log(
        styleText(
          "blue",
          `🔍 工具调用: ${toolCall.name}\n参数: ${JSON.stringify(
            toolCall.args,
            null,
            2
          )}`
        )
      );
      const foundTool = tools.find((t) => t.name === toolCall.name);
      if (foundTool) {
        const toolResult = await foundTool.invoke(toolCall.args);
        console.log(
          styleText("cyan", `🔧 工具响应 (${toolCall.name}):\n${toolResult}\n`)
        );
        messages.push(
          new ToolMessage({
            content: toolResult,
            tool_call_id: toolCall.id ?? "",
          })
        );
      }
    }
  }

  await mcpClient.close();

  return messages[messages.length - 1].content;
}

export { runAgentWithTools };
