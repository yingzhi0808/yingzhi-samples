import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import chalk from "chalk";

// OpenAI 工具定义接口
export interface OpenAIFunctionDefinition {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: {
      type: string;
      properties: Record<string, any>;
      required?: string[];
    };
  };
}

// 定义MCP客户端类
export class McpCalculatorClient {
  private client: Client;
  private transport: StdioClientTransport | null = null;
  private isConnected = false;
  private toolsCache: any[] = [];

  constructor() {
    // 创建客户端实例
    this.client = new Client({
      name: "deepseek-mcp-client",
      version: "1.0.0",
    });
  }

  // 连接到MCP服务器
  async connect(): Promise<void> {
    if (this.isConnected) {
      return;
    }

    try {
      console.log(chalk.blue("正在连接MCP服务器..."));

      // 创建标准输入/输出传输
      this.transport = new StdioClientTransport({
        command: "node",
        args: ["dist/mcpServer.js"],
      });

      // 连接客户端到服务器
      await this.client.connect(this.transport);
      this.isConnected = true;
      console.log(chalk.green("MCP服务器连接成功"));

      // 连接成功后获取工具列表
      await this.fetchServerTools();
    } catch (error) {
      console.error(chalk.red("连接MCP服务器失败:"), error);
      throw error;
    }
  }

  // 从服务器获取工具列表
  async fetchServerTools(): Promise<OpenAIFunctionDefinition[]> {
    console.log("正在获取服务器工具列表...");

    try {
      // 获取服务器工具列表
      const response = await this.client.listTools();
      console.log("原始工具列表:", JSON.stringify(response, null, 2));

      // 将响应转换为数组
      const toolsList = response.tools || [];

      console.log(`成功获取 ${toolsList.length} 个工具定义`);

      // 遍历工具列表并输出信息
      toolsList.forEach((tool, index) => {
        console.log(`工具 ${index + 1}:`);
        console.log(`  名称: ${tool.name || "unknown"}`);
        console.log(`  描述: ${tool.description || "unknown"}`);
      });

      // 转换为OpenAI格式并存储在this.toolsCache中
      this.toolsCache = toolsList.map((tool) =>
        this.convertToolToOpenAIFormat(tool)
      );
      console.log(`转换为OpenAI格式后的工具数量: ${this.toolsCache.length}`);

      return this.toolsCache;
    } catch (error) {
      console.error("获取工具列表失败:", error);
      // 返回空数组
      return [];
    }
  }

  // 将MCP工具定义转换为OpenAI兼容格式
  convertToolToOpenAIFormat(toolDef: any): OpenAIFunctionDefinition {
    console.log("转换前的工具定义:", JSON.stringify(toolDef, null, 2));

    // 确保获取工具名称和描述
    const toolName = toolDef.name || "unknown_tool";
    const toolDescription = toolDef.description || "执行工具操作";

    // 处理输入参数
    const inputSchema = toolDef.inputSchema || {};
    const properties = inputSchema.properties || {};
    const required = inputSchema.required || [];

    // 创建OpenAI格式的参数定义
    const openAIParam = {
      type: "object",
      properties: properties,
      required: required,
    };

    // 创建最终的OpenAI工具定义
    const openAITool: OpenAIFunctionDefinition = {
      type: "function",
      function: {
        name: toolName,
        description: toolDescription,
        parameters: openAIParam,
      },
    };

    console.log("转换后的OpenAI工具定义:", JSON.stringify(openAITool, null, 2));
    return openAITool;
  }

  // 获取所有工具的OpenAI格式定义
  async getOpenAIFunctionDefinitions(): Promise<OpenAIFunctionDefinition[]> {
    // 如果工具缓存为空，先获取工具列表
    if (!this.toolsCache || this.toolsCache.length === 0) {
      await this.fetchServerTools();
    }

    // 直接返回缓存中的工具定义
    return this.toolsCache;
  }

  // 调用任意MCP工具
  async callTool(toolName: string, args: Record<string, any>): Promise<any> {
    if (!this.isConnected) {
      await this.connect();
    }

    console.log(chalk.blue(`调用工具: ${toolName}(${JSON.stringify(args)})`));

    try {
      const result = await this.client.callTool({
        name: toolName,
        arguments: args,
      });

      return result;
    } catch (error) {
      console.error(chalk.red(`工具 ${toolName} 调用错误:`), error);
      throw error;
    }
  }

  // 格式化工具结果为可读文本
  formatToolResult(result: any): string {
    if (!result) {
      return "工具调用完成，但未返回结果";
    }

    if (typeof result === "object") {
      if (
        Array.isArray(result.content) &&
        result.content.length > 0 &&
        result.content[0].text
      ) {
        return result.content[0].text;
      } else {
        return `工具调用结果: ${JSON.stringify(result)}`;
      }
    }

    return `工具调用结果: ${result}`;
  }

  // 关闭连接
  async disconnect(): Promise<void> {
    if (this.transport) {
      await this.transport.close();
      this.isConnected = false;
    }
  }
}

// 创建并导出单例实例
export const mcpCalculator = new McpCalculatorClient();
