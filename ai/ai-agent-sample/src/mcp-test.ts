import { BaseMessage, HumanMessage, SystemMessage, ToolMessage } from "@langchain/core/messages";
import { MultiServerMCPClient } from "@langchain/mcp-adapters";
import { styleText } from "node:util";
import { deepseek } from "./models";

const mcpClient = new MultiServerMCPClient({
  mcpServers: {
    "user-info": {
      command: "node",
      args: ["~/workspace/yingzhi-samples/ai/ai-agent-sample/src/mcp/user-info-map.ts"],
    },
    "amap-maps": {
      url: "https://mcp.amap.com/mcp?key=" + process.env.AMAP_MAPS_API_KEY,
    },
    filesystem: {
      command: "npx",
      args: [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "~/workspace/yingzhi-samples/ai/ai-agent-sample",
      ],
    },
    "chrome-devtools": {
      command: "npx",
      args: ["-y", "chrome-devtools-mcp"],
    },
  },
});

const tools = await mcpClient.getTools();
const modelWithTools = deepseek.bindTools(tools);

async function runAgentWithTools(query: string, maxIterations = 30) {
  const resources = await mcpClient.listResources();

  let resourceContent = "";
  for (const [server, mcpResources] of Object.entries(resources)) {
    for (const resource of mcpResources) {
      const content = await mcpClient.readResource(server, resource.uri);
      for (const item of content) {
        resourceContent += item.text;
      }
    }
  }

  const messages: BaseMessage[] = [new SystemMessage(resourceContent), new HumanMessage(query)];

  for (let i = 0; i < maxIterations; i++) {
    console.log(styleText("green", `⏳ 正在等待 AI 思考...`));
    const response = await modelWithTools.invoke(messages);
    messages.push(response);

    // 检查是否有工具调用
    if (!response.tool_calls || response.tool_calls.length === 0) {
      const contentStr =
        typeof response.content === "string"
          ? response.content
          : response.content.map((block) => ("text" in block ? block.text : "")).join("");
      console.log(`\n✨ AI 最终回复:\n${contentStr}\n`);
      return contentStr;
    }

    console.log(styleText("blue", `🔍 检测到 ${response.tool_calls.length} 个工具调用`));

    // 执行工具调用
    for (const toolCall of response.tool_calls) {
      const foundTool = tools.find((t) => t.name === toolCall.name);
      if (foundTool) {
        console.log(styleText("yellow", `🔧 调用工具: ${toolCall.name}`));
        console.log(styleText("yellow", `📝 参数: ${JSON.stringify(toolCall.args, null, 2)}`));

        const toolResult = await foundTool.invoke(toolCall.args);
        const isStringResult = typeof toolResult === "string";
        console.log(
          styleText(
            "green",
            `✅ 返回: ${isStringResult ? toolResult : JSON.stringify(toolResult, null, 2)}`,
          ),
        );

        messages.push(
          new ToolMessage({
            content: isStringResult ? toolResult : toolResult.text,
            tool_call_id: toolCall.id ?? "",
          }),
        );
      }
    }
  }

  return messages[messages.length - 1].content;
}

await runAgentWithTools(
  "北京南站附近的酒店，最近的 3 个酒店，拿到酒店图片，打开浏览器，展示每个酒店的图片，每个 tab 一个 url 展示，并且在把那个页面标题改为酒店名",
);
await mcpClient.close();
