import { ChatDeepSeek } from "@langchain/deepseek";

const deepseek = new ChatDeepSeek({
  modelName: "deepseek-chat",
  apiKey: process.env.DEEPSEEK_API_KEY,
  temperature: 0,
  configuration: {
    baseURL: process.env.DEEPSEEK_BASE_URL,
  },
});

export { deepseek };
