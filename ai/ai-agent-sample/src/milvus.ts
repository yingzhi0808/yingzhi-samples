import { MilvusClient } from '@zilliz/milvus2-sdk-node'

import { chat } from './models'
import { embeddings } from './models'

// Milvus 连接配置
const MILVUS_ADDRESS = 'localhost:19530'
const COLLECTION_NAME = 'ai_diary'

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
}

/**
 * 生成文本的向量嵌入
 * @param text 输入文本
 * @returns 向量数组
 */
function getEmbedding(text: string): Promise<number[]> {
  return embeddings.embedQuery(text)
}

/**
 * 新增日记条目
 * @param entry 日记内容，不包含 ID（由 Milvus 自动生成）
 * @returns 返回 Milvus 生成的日记 ID
 */
async function addDiary(entry: Omit<DiaryEntry, 'id'>): Promise<string> {
  const id = crypto.randomUUID()
  const vector = await getEmbedding(entry.content)

  await client.insert({
    collection_name: COLLECTION_NAME,
    data: [
      {
        id,
        content: entry.content,
        date: entry.date,
        mood: entry.mood,
        tags: entry.tags,
        vector,
      },
    ],
  })

  return id
}

/**
 * 修改日记条目（部分更新）
 * @param id 日记 ID
 * @param updates 要更新的字段（可选：content, date, mood, tags）
 */
async function updateDiary(id: string, updates: Partial<Omit<DiaryEntry, 'id'>>) {
  // 如果更新了 content，需要重新生成向量
  if (updates.content !== undefined) {
    updates.vector = await getEmbedding(updates.content)
  }

  // 使用 upsert 更新数据
  await client.upsert({
    collection_name: COLLECTION_NAME,
    partial_update: true,
    data: [{ ...updates, id }],
  })
}

/**
 * 删除日记条目
 * @param id 日记 ID
 */
async function deleteDiary(id: string) {
  await client.delete({
    collection_name: COLLECTION_NAME,
    ids: [id],
  })
}

/**
 * 检索相关日记
 * @param query 查询文本
 * @param limit 返回结果数量
 * @param answerQuestion 是否使用 LLM 回答问题（可选）
 * @returns 如果 answerQuestion 为 false，返回相关日记列表；如果为 true，返回包含回答的结果对象
 */
async function retrieveRelevantDiaries(query: string, limit = 5, answerQuestion?: boolean): Promise<DiaryEntry[] | { diaries: DiaryEntry[]; answer: string }> {
  const vector = await getEmbedding(query)
  const results = await client.search({
    collection_name: COLLECTION_NAME,
    data: [vector],
    limit,
    output_fields: ['id', 'content', 'date', 'mood', 'tags'],
  })

  const diaries = results.results.map(
    (result): DiaryEntry => ({
      id: result.id,
      content: result.content,
      date: result.date,
      mood: result.mood,
      tags: result.tags,
    }),
  )

  // 如果不需要回答问题，直接返回日记列表
  if (!answerQuestion) {
    return diaries
  }

  // 如果需要回答问题，构建上下文并调用 LLM
  const context = diaries
    .map(
      (diary) =>
        `日期: ${diary.date}\n心情: ${diary.mood}\n标签: ${diary.tags.join(', ')}\n内容: ${diary.content}`,
    )
    .join('\n\n---\n\n')

  // 构建提示词
  const prompt = `请根据以下日记内容回答用户的问题。日记内容：

${context}

用户问题：${query}

请基于提供的日记内容回答问题，回答要自然、有温度，体现日记的情感特点。如果日记中没有足够的信息，可以适当地进行合理推测，但要明确说明这是基于日记内容的推断。`

  // 调用 LLM 生成回答
  const response = await chat.invoke(prompt)
  const answer = response.content as string

  return { diaries, answer }
}

/**
 * 回答日记相关问题
 * @param question 用户问题
 * @returns AI 生成的回答
 */
async function answerDiaryQuestion(question: string): Promise<string> {
  const result = await retrieveRelevantDiaries(question, 3, true) as { diaries: DiaryEntry[]; answer: string }

  return result.answer
}

// 主函数（用于测试）
async function main() {
  try {
    console.log('Milvus 数据管理功能测试')

    // 测试检索相关日记
    const relevantDiaries = await retrieveRelevantDiaries('我最近心情怎么样？')
    console.log('相关日记:', relevantDiaries)
  } catch (error) {
    console.error('错误:', error)
  }
}

void main()

export { addDiary, answerDiaryQuestion, deleteDiary, retrieveRelevantDiaries, updateDiary }
