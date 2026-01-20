import chalk from "chalk";
import "dotenv/config";
import process from "node:process";
import * as readline from "node:readline/promises";
import OpenAI from "openai";
import {
  ChatCompletionAssistantMessageParam,
  ChatCompletionMessageParam,
  ChatCompletionToolMessageParam,
} from "openai/resources/chat/completions";
import { mcpCalculator, OpenAIFunctionDefinition } from "./mcpClient.js";

// 创建 OpenAI 客户端实例
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
});

// 固定的配置参数
const DEFAULT_MODEL = "deepseek-v3-241226";
const DEFAULT_TEMPERATURE = 0.7;
const SYSTEM_MESSAGE =
  "你是一位智能AI助手，由DeepSeek提供支持。你擅长回答各种问题并提供有用的信息。";

// 定义消息类型别名
type OurChatMessage = ChatCompletionMessageParam;
type ConversationHistory = Array<OurChatMessage>;

// 创建readline接口用于交互
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// 生成聊天完成
async function generateCompletion(
  messages: ConversationHistory,
  tools: OpenAIFunctionDefinition[]
): Promise<string | undefined> {
  try {
    console.log(chalk.blue("正在生成回答..."));

    const completion = await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages: messages,
      temperature: DEFAULT_TEMPERATURE,
      tools: tools,
      tool_choice: "auto",
    });

    const responseMessage = completion.choices[0].message;

    // 处理工具调用
    if (responseMessage.tool_calls && responseMessage.tool_calls.length > 0) {
      // 添加模型的工具调用请求到消息历史
      messages.push({
        role: "assistant",
        content: responseMessage.content || "",
        tool_calls: responseMessage.tool_calls,
      } as ChatCompletionAssistantMessageParam);

      // 处理每个工具调用
      for (const toolCall of responseMessage.tool_calls) {
        const toolName = toolCall.function.name;
        const args = JSON.parse(toolCall.function.arguments);

        try {
          console.log(chalk.yellow(`正在处理工具调用: ${toolName}`));

          // 调用MCP工具
          const result = await mcpCalculator.callTool(toolName, args);

          // 格式化工具结果
          const toolResponseText = mcpCalculator.formatToolResult(result);

          // 添加工具响应到消息历史
          messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: toolResponseText,
          } as ChatCompletionToolMessageParam);

          console.log(chalk.green(`\n===== 工具 ${toolName} 调用结果 =====`));
          console.log(toolResponseText);
          console.log(chalk.green("=======================\n"));
        } catch (toolError: unknown) {
          console.error(chalk.red(`工具 ${toolName} 调用错误:`), toolError);
          const errorMessage =
            toolError instanceof Error ? toolError.message : "未知错误";

          // 添加错误响应到消息历史
          messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: `错误: ${errorMessage}`,
          } as ChatCompletionToolMessageParam);
        }
      }

      // 所有工具调用处理完毕后，请求模型提供最终响应
      const finalCompletion = await openai.chat.completions.create({
        model: DEFAULT_MODEL,
        messages: messages,
        temperature: DEFAULT_TEMPERATURE,
      });

      const finalResponse = finalCompletion.choices[0].message.content || "";

      console.log(chalk.green("\n===== DeepSeek最终回答 ====="));
      console.log(finalResponse);
      console.log(chalk.green("=======================\n"));

      // 添加最终回答到消息历史
      messages.push({
        role: "assistant",
        content: finalResponse,
      });

      return finalResponse;
    }

    const response = responseMessage.content || "";

    console.log(chalk.green("\n===== DeepSeek回答 ====="));
    console.log(response);
    console.log(chalk.green("=======================\n"));

    return response;
  } catch (error: unknown) {
    console.error(chalk.red("生成过程中发生错误:"));
    if (error instanceof Error) {
      console.error(chalk.red(error.message));
    } else if (typeof error === "object" && error !== null) {
      const err = error as any;
      if (err.response) {
        console.error(chalk.red(`状态码: ${err.response.status}`));
        console.error(
          chalk.red(`错误信息: ${JSON.stringify(err.response.data)}`)
        );
      } else {
        console.error(chalk.red("未知错误"));
      }
    }
    process.exit(1);
  }
}

// 交互模式
async function startChat(): Promise<void> {
  console.log(chalk.yellow("=== DeepSeek聊天 ==="));
  console.log(chalk.yellow('输入您的问题, 输入"exit"或按Ctrl+C退出'));
  console.log(chalk.yellow("您可以使用自然语言请求工具帮助，例如:"));
  console.log(chalk.yellow('- "计算5加3"'));
  console.log(chalk.yellow('- "17乘以24等于多少?"'));
  console.log(chalk.yellow('- "如果我有80元，花掉25%，还剩多少?"'));

  // 从MCP服务器获取工具定义
  console.log(chalk.blue("正在获取可用工具..."));
  const tools = await mcpCalculator.getOpenAIFunctionDefinitions();
  console.log(chalk.green(`已获取 ${tools.length} 个可用工具:`));
  tools.forEach((tool) => {
    console.log(
      chalk.cyan(`- ${tool.function.name}: ${tool.function.description}`)
    );
  });

  const messages: ConversationHistory = [
    {
      role: "system",
      content: SYSTEM_MESSAGE,
    },
  ];

  while (true) {
    const input = await rl.question(chalk.cyan("> "));

    if (input.toLowerCase() === "exit") {
      rl.close();
      return;
    }

    messages.push({ role: "user", content: input });

    const response = await generateCompletion(messages, tools);

    if (
      response &&
      !messages.some((m) => m.role === "assistant" && m.content === response)
    ) {
      messages.push({ role: "assistant", content: response });
    }
  }
}

// 主函数
async function main(): Promise<void> {
  // 检查必需的环境变量
  if (!process.env.OPENAI_API_KEY) {
    console.error(chalk.red("错误: 未设置OPENAI_API_KEY环境变量"));
    console.error(
      chalk.yellow("请创建.env文件并设置OPENAI_API_KEY=您的API密钥")
    );
    process.exit(1);
  }

  if (!process.env.OPENAI_BASE_URL) {
    console.error(chalk.red("错误: 未设置OPENAI_BASE_URL环境变量"));
    console.error(chalk.yellow("请在.env文件中设置OPENAI_BASE_URL=API基础URL"));
    process.exit(1);
  }

  try {
    // 连接到MCP服务器
    await mcpCalculator.connect();

    // 启动聊天
    await startChat();
  } finally {
    // 关闭MCP连接
    await mcpCalculator.disconnect();
    rl.close();
  }
}

// 运行主函数
main().catch((error: unknown) => {
  console.error(
    chalk.red(
      `发生错误: ${error instanceof Error ? error.message : "未知错误"}`
    )
  );
  process.exit(1);
});
