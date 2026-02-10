# Milvus 数据管理 API 设计

## 设计日期

2026-01-21

## 概述

为 AI 日记助手添加三个核心数据管理函数，实现日记的增删改功能。

## 设计决策

| 决策项      | 选择                           |
| ----------- | ------------------------------ |
| 使用场景    | 可编程 API                     |
| ID 生成策略 | 自动生成（由 Milvus 自动生成） |
| 修改策略    | 部分更新（只更新提供的字段）   |
| 删除行为    | 严格删除（ID 不存在时报错）    |

## API 设计

### 1. 新增日记

```typescript
/**
 * 新增日记条目
 * @param entry 日记内容，不包含 ID（由 Milvus 自动生成）
 * @returns 返回 Milvus 生成的日记 ID
 */
async function addDiary(entry: Omit<DiaryEntry, 'id' | 'score'>): Promise<string>
```

**实现要点：**

- 自动生成 content 的向量嵌入
- 调用 `client.insert()` 插入数据
- 调用 `client.flush()` 确保数据持久化
- 返回 Milvus 生成的 ID

**使用示例：**

```typescript
await addDiary({
  content: '今天天气真好，去公园散步了',
  date: '2026-01-21',
  mood: '开心',
  tags: ['生活', '运动'],
})
```

### 2. 修改日记

```typescript
/**
 * 修改日记条目（部分更新）
 * @param id 日记 ID
 * @param updates 要更新的字段（可选：content, date, mood, tags）
 * @returns 是否更新成功
 */
async function updateDiary(
  id: string,
  updates: Partial<Pick<DiaryEntry, 'content' | 'date' | 'mood' | 'tags'>>,
): Promise<boolean>
```

**实现要点：**

- 先查询现有日记，验证 ID 是否存在
- 如果更新 `content`，需要重新生成向量嵌入
- 使用 `client.upsert()` 直接更新数据
- 如果 ID 不存在，抛出错误

**使用示例：**

```typescript
// 只修改心情
await updateDiary('123456', { mood: '平静' })

// 修改内容和标签
await updateDiary('123456', {
  content: '修改后的内容',
  tags: ['生活', '反思'],
})
```

### 3. 删除日记

```typescript
/**
 * 删除日记条目
 * @param id 日记 ID
 * @returns 是否删除成功
 * @throws 如果 ID 不存在则抛出错误
 */
async function deleteDiary(id: string): Promise<boolean>
```

**实现要点：**

- 使用 `client.delete({ ids: [id] })` 删除数据
- 检查返回的 `delete_cnt`，如果为 0 说明 ID 不存在，抛出错误

**使用示例：**

```typescript
await deleteDiary('123456')
```

## Milvus SDK 参考

| 操作 | SDK 方法                        | 说明                        |
| ---- | ------------------------------- | --------------------------- |
| 插入 | `client.insert()`               | 插入新数据，自动生成 ID     |
| 更新 | `client.upsert()`               | ID 存在则更新，不存在则插入 |
| 删除 | `client.delete({ ids: [...] })` | 按 ID 删除数据              |

## 类型定义

```typescript
interface DiaryEntry {
  id: string
  content: string
  date: string
  mood: string
  tags: string[]
  score?: number
}
```
