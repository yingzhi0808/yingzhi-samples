import { MemoryVectorStore } from '@langchain/classic/vectorstores/memory'
import { CheerioWebBaseLoader } from '@langchain/community/document_loaders/web/cheerio'
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters'
import 'cheerio'
import { chat, embeddings } from './models.js'

// 配置常量
const TARGET_URL = 'https://juejin.cn/post/7233327509919547452'
const CSS_SELECTOR = '.main-area p'
const CHUNK_SIZE = 500
const CHUNK_OVERLAP = 50
const SEPARATORS = ['。', '！', '？']
const RETRIEVAL_COUNT = 2

const cheerioLoader = new CheerioWebBaseLoader(TARGET_URL, {
  selector: CSS_SELECTOR,
})

const documents = await cheerioLoader.load()

console.assert(documents.length === 1)
console.log(`文档总字符数: ${documents[0].pageContent.length}`)

const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: CHUNK_SIZE,
  chunkOverlap: CHUNK_OVERLAP,
  separators: SEPARATORS,
})

const splitDocuments = await textSplitter.splitDocuments(documents)

console.log(`文档分割完成，共 ${splitDocuments.length} 个分块`)

console.log('正在创建向量存储...')
const vectorStore = await MemoryVectorStore.fromDocuments(splitDocuments, embeddings)
console.log('向量存储创建完成')

const questions = ['父亲的去世对作者的人生态度产生了怎样的根本性逆转？']

// RAG 流程：对每个问题进行检索和回答
for (const question of questions) {
  console.log(`问题: ${question}`)

  const scoredResults = await vectorStore.similaritySearchWithScore(question, RETRIEVAL_COUNT)

  console.log('\n【检索到的文档及相似度评分】')
  scoredResults.forEach(([doc, score], i) => {
    const similarity = (1 - score).toFixed(4)
    console.log(`\n[文档 ${i + 1}] 相似度: ${similarity}`)
    console.log(`内容: ${doc.pageContent}`)
    console.log(`元数据:`, doc.metadata)
  })

  const context = scoredResults
    .map(([doc], i) => `[片段${i + 1}]\n${doc.pageContent}`)
    .join('\n\n')

  const prompt = `你是一个文章辅助阅读助手，根据文章内容来解答：

文章内容：
${context}

问题: ${question}

你的回答:`

  console.log('\n【AI 回答】')
  const response = await chat.invoke(prompt)
  console.log(response.content)
  console.log()
}
