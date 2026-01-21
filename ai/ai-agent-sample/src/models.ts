import { ChatDeepSeek } from '@langchain/deepseek'
import { OpenAIEmbeddings } from '@langchain/openai'

// 模型配置常量
const DEFAULT_TEMPERATURE = 1
const DEEPSEEK_MODEL_NAME = 'deepseek-chat'
const EMBEDDING_MODEL_NAME = 'text-embedding-v4'
const DASHSCOPE_BASE_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1'

// 环境变量验证
function validateEnv(): void {
  const requiredEnvVars = {
    DEEPSEEK_API_KEY: 'DeepSeek API 密钥',
    DASHSCOPE_API_KEY: 'Dashscope API 密钥',
    VECTOR_DIM: '向量维度',
  } as const

  const missing = Object.keys(requiredEnvVars).filter((key) => !process.env[key])

  if (missing.length > 0) {
    const missingList = missing
      .map((key) => `- ${key} (${requiredEnvVars[key as keyof typeof requiredEnvVars]})`)
      .join('\n')
    throw new Error(`缺少必需的环境变量:\n${missingList}`)
  }
}

validateEnv()

const chatModel = new ChatDeepSeek({
  modelName: DEEPSEEK_MODEL_NAME,
  apiKey: process.env.DEEPSEEK_API_KEY,
  temperature: DEFAULT_TEMPERATURE,
})

const embeddingModel = new OpenAIEmbeddings({
  model: EMBEDDING_MODEL_NAME,
  apiKey: process.env.DASHSCOPE_API_KEY,
  configuration: {
    baseURL: DASHSCOPE_BASE_URL,
  },
  dimensions: Number.parseInt(process.env.VECTOR_DIM, 10),
})

export { chatModel as chat, embeddingModel as embeddings }
