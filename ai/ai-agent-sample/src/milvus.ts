import { MilvusClient } from '@zilliz/milvus2-sdk-node'
import { embeddings } from './models.js'

// Milvus 连接配置
const MILVUS_ADDRESS = process.env.MILVUS_ADDRESS ?? 'localhost:19530'
const COLLECTION_NAME = 'diary_entries'

// 初始化 Milvus 客户端
const client = new MilvusClient({ address: MILVUS_ADDRESS })

/**
 * 日记条目接口
 */
interface DiaryEntry {
  id?: string
  content: string
  date: string
  mood: string
  tags: string[]
  vector?: number[]
  score?: number
}

/**
 * 生成文本的向量嵌入
 * @param text 输入文本
 * @returns 向量数组
 */
async function getEmbedding(text: string): Promise<number[]> {
  const result = await embeddings.embedQuery(text)
  return result
}

/**
 * 新增日记条目
 * @param entry 日记内容，不包含 ID（由 Milvus 自动生成）
 * @returns 返回 Milvus 生成的日记 ID
 */
async function addDiary(
  entry: Omit<DiaryEntry, 'id' | 'score'>
): Promise<string> {
  // 1. 生成向量嵌入
  const vector = await getEmbedding(entry.content)

  // 2. 插入数据到 Milvus
  const result = await client.insert({
    collection_name: COLLECTION_NAME,
    data: [
      {
        content: entry.content,
        date: entry.date,
        mood: entry.mood,
        tags: entry.tags,
        vector: vector,
      },
    ],
  })

  // 3. 刷新确保持久化
  await client.flush({ collection_names: [COLLECTION_NAME] })

  // 4. 返回插入的 ID（Milvus 返回的 IDs 数组第一个元素）
  const ids = result.IDs
  if (Array.isArray(ids)) {
    return String(ids[0] ?? '')
  }
  return ''
}

/**
 * 检索相关日记
 * @param query 查询文本
 * @param limit 返回结果数量
 * @returns 相关日记列表
 */
async function retrieveRelevantDiaries(
  query: string,
  limit = 5
): Promise<DiaryEntry[]> {
  const vector = await getEmbedding(query)

  const results = await client.search({
    collection_name: COLLECTION_NAME,
    data: [vector],
    limit: limit,
    output_fields: ['content', 'date', 'mood', 'tags'],
  })

  return results.results.map((result: any) => ({
    id: String(result.id),
    content: result.content,
    date: result.date,
    mood: result.mood,
    tags: result.tags,
    score: result.score,
  }))
}

/**
 * 回答日记相关问题
 * @param question 用户问题
 * @returns AI 生成的回答
 */
async function answerDiaryQuestion(question: string): Promise<string> {
  const relevantDiaries = await retrieveRelevantDiaries(question, 3)

  const context = relevantDiaries
    .map(
      (diary) =>
        `日期: ${diary.date}\n心情: ${diary.mood}\n标签: ${diary.tags.join(', ')}\n内容: ${diary.content}`
    )
    .join('\n\n---\n\n')

  // 这里应该调用 LLM 生成回答
  // 简化实现，直接返回上下文
  return `基于你的日记记录：\n\n${context}`
}

// 主函数（用于测试）
async function main() {
  try {
    console.log('Milvus 数据管理功能测试')

    // 测试新增日记
    const diaryId = await addDiary({
      content: '今天天气不错，心情很好',
      date: new Date().toISOString(),
      mood: '开心',
      tags: ['天气', '心情'],
    })

    console.log('日记已添加，ID:', diaryId)

    // 测试检索相关日记
    const relevantDiaries = await retrieveRelevantDiaries('我最近心情怎么样？')
    console.log('相关日记:', relevantDiaries)
  } catch (error) {
    console.error('错误:', error)
  }
}

// 仅在直接运行时执行主函数
if (import.meta.url === `file://${process.argv[1]}`) {
  void main()
}

export { addDiary, retrieveRelevantDiaries, answerDiaryQuestion }
