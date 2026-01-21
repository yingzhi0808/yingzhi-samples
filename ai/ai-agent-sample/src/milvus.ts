import { MetricType, MilvusClient } from '@zilliz/milvus2-sdk-node'

import { chat, embeddings } from './models.js'

// 配置常量
const COLLECTION_NAME = 'ai_diary'
const MILVUS_ADDRESS = 'localhost:19530'
const DEFAULT_RETRIEVAL_COUNT = 2

// 类型定义
interface DiaryEntry {
  id: string
  content: string
  date: string
  mood: string
  tags: string[]
  score?: number
}

// 初始化 Milvus 客户端
const client = new MilvusClient({
  address: MILVUS_ADDRESS,
})

/**
 * 获取文本的向量嵌入
 */
function getEmbedding(text: string): Promise<number[]> {
  return embeddings.embedQuery(text)
}

/**
 * 从 Milvus 中检索相关的日记条目
 */
async function retrieveRelevantDiaries(
  question: string,
  k = DEFAULT_RETRIEVAL_COUNT,
): Promise<DiaryEntry[]> {
  const queryVector = await getEmbedding(question)

  const searchResult = await client.search({
    collection_name: COLLECTION_NAME,
    data: queryVector,
    limit: k,
    metric_type: MetricType.COSINE,
    output_fields: ['id', 'content', 'date', 'mood', 'tags'],
  })

  return searchResult.results.map(
    (result): DiaryEntry => ({
      id: String(result.id),
      content: String(result.content),
      date: String(result.date),
      mood: String(result.mood),
      tags: Array.isArray(result.tags) ? (result.tags as string[]) : [],
      score: result.score,
    }),
  )
}

/**
 * 使用 RAG 回答关于日记的问题
 */
async function answerDiaryQuestion(
  question: string,
  k: number = DEFAULT_RETRIEVAL_COUNT,
): Promise<string> {
  console.log(`问题: ${question}`)

  // 1. 检索相关日记
  console.log('\n【检索相关日记】')
  const retrievedDiaries = await retrieveRelevantDiaries(question, k)

  if (retrievedDiaries.length === 0) {
    console.log('未找到相关日记')
    return '抱歉，我没有找到相关的日记内容。'
  }

  // 2. 打印检索到的日记及相似度
  retrievedDiaries.forEach((diary, i) => {
    const score = typeof diary.score === 'number' ? diary.score.toFixed(4) : 'N/A'
    console.log(`\n[日记 ${i + 1}] 相似度: ${score}`)
    console.log(`日期: ${diary.date}`)
    console.log(`心情: ${diary.mood}`)
    console.log(`标签: ${diary.tags.join(', ')}`)
    console.log(`内容: ${diary.content}`)
  })

  // 3. 构建上下文
  const context = retrievedDiaries
    .map((diary, i) => {
      return `[日记 ${i + 1}]
日期: ${diary.date}
心情: ${diary.mood}
标签: ${diary.tags.join(', ')}
内容: ${diary.content}`
    })
    .join('\n\n')

  // 4. 构建 prompt
  const prompt = `你是一个温暖贴心的 AI 日记助手。基于用户的日记内容回答问题，用亲切自然的语言。

请根据以下日记内容回答问题：
${context}

用户问题: ${question}

回答要求：
1. 如果日记中有相关信息，请结合日记内容给出详细、温暖的回答
2. 可以总结多篇日记的内容，找出共同点或趋势
3. 如果日记中没有相关信息，请温和地告知用户
4. 用第一人称"你"来称呼日记的作者
5. 回答要有同理心，让用户感到被理解和关心

AI 助手的回答:`

  // 5. 调用 LLM 生成回答
  console.log('\n【AI 回答】')
  const response = await chat.invoke(prompt)
  console.log(response.content)
  console.log()

  return response.content as string
}

async function main(): Promise<void> {
  console.log('连接到 Milvus...')
  await client.connectPromise
  console.log('✓ 已连接\n')

  await answerDiaryQuestion('我最近做了什么让我感到快乐的事情？')
}

main().catch((error) => {
  console.error('发生错误:', error)
  process.exit(1)
})
