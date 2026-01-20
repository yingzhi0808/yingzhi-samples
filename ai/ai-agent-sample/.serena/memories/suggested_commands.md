# 常用开发命令

## 包管理
```bash
# 安装依赖
pnpm install

# 添加依赖
pnpm add <package-name>

# 添加开发依赖
pnpm add -D <package-name>
```

## 代码质量检查
```bash
# 完整检查 (类型检查 + linting + 格式化)
pnpm run check

# 仅类型检查
pnpm run check:type

# 仅 linting (会自动修复)
pnpm run check:oxlint

# 仅格式化
pnpm run check:oxfmt
```

## 运行和测试
```bash
# 运行基础 AI 代理示例
node src/mini-cursor.ts

# 运行 MCP 集成示例
node src/mcp-test.ts

# 运行 MCP 用户信息服务器
node src/mcp/user-info-map.ts
```

## 文件操作 (macOS/Linux)
```bash
# 列出目录内容
ls -la

# 创建目录
mkdir -p <directory-path>

# 复制文件
cp <source> <destination>

# 移动/重命名文件
mv <source> <destination>

# 删除文件
rm <file-path>

# 删除目录
rm -rf <directory-path>
```

## Git 操作
```bash
# 查看状态
git status

# 添加文件到暂存区
git add <file-path>
git add .  # 添加所有文件

# 提交更改
git commit -m "提交信息"

# 推送更改
git push

# 拉取最新更改
git pull

# 创建分支
git checkout -b <branch-name>

# 切换分支
git checkout <branch-name>
```

## 环境和配置
```bash
# 查看 Node.js 版本
node --version

# 查看 pnpm 版本
pnpm --version

# 查看当前工作目录
pwd

# 切换目录
cd <directory-path>

# 编辑环境变量文件
# 需要配置以下变量：
# DEEPSEEK_API_KEY=your_api_key
# DEEPSEEK_BASE_URL=https://api.deepseek.com
# AMAP_MAPS_API_KEY=your_amap_key
```

## 调试和日志
```bash
# 查看最近的提交历史
git log --oneline -10

# 查看文件差异
git diff <file-path>

# 查看暂存区差异
git diff --cached
```