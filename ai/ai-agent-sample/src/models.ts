import { ChatDeepSeek } from '@langchain/deepseek'
import { OpenAIEmbeddings } from '@langchain/openai'

const chat = new ChatDeepSeek({
  modelName: 'deepseek-chat',
  apiKey: process.env.DEEPSEEK_API_KEY,
  temperature: 0,
})

const embeddings = new OpenAIEmbeddings({
  model: 'text-embedding-v4',
  apiKey: process.env.DASHSCOPE_API_KEY,
  configuration: {
    baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  },
  dimensions: 2048,
})

export { chat, embeddings }
