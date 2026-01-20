# 任务完成时需要运行的命令

## 代码质量检查 (推荐每次提交前运行)
```bash
pnpm run check
```
这个命令会执行：
- 类型检查 (`tsc --noEmit`)
- Linting 和自动修复 (`oxlint --fix --type-aware`)
- 代码格式化 (`oxfmt`)

## 单独检查命令
### 类型检查
```bash
pnpm run check:type
```
验证 TypeScript 类型正确性，不生成输出文件。

### Linting (代码检查)
```bash
pnpm run check:oxlint
```
运行 oxlint 进行代码质量检查，支持类型感知检查和自动修复。

### 代码格式化
```bash
pnpm run check:oxfmt
```
使用 oxfmt 格式化代码，确保代码风格一致。

## 开发环境设置
### 安装依赖
```bash
pnpm install
```

### 运行示例
#### Mini Cursor 示例
```bash
node src/mini-cursor.ts
```

#### MCP 集成示例
```bash
node src/mcp-test.ts
```

## 环境要求
- Node.js (支持 ES 模块)
- pnpm 10.28.1+
- 配置 `.env` 文件包含必要的 API 密钥：
  - `DEEPSEEK_API_KEY`
  - `DEEPSEEK_BASE_URL`
  - `AMAP_MAPS_API_KEY`