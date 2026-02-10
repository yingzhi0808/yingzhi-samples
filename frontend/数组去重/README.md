# 数组去重实现集合

这个目录包含了多种数组去重算法的 TypeScript 实现，每种方法都有详细的注释和复杂度分析。

## 📁 文件说明

- `index.ts` - 包含 10 种不同的数组去重算法实现
- `test.ts` - 完整的测试套件，使用 Node.js 内置的 `node:test` 模块

## 🚀 快速开始

### 运行测试

```bash
# 使用 Node.js 内置测试框架运行测试（推荐）
node --test test.ts

# 或者使用 ts-node（如果需要）
npx ts-node test.ts
```

### 使用示例

```typescript
import { uniqueWithSet, uniqueWithMap } from "./index";

// 使用 Set 去重（推荐）
const result1 = uniqueWithSet([1, 2, 2, 3, 3, 3]); // [1, 2, 3]

// 使用 Map 去重
const result2 = uniqueWithMap([1, 2, 2, 3, 3, 3]); // [1, 2, 3]
```

## 📊 算法对比

| 方法                  | 时间复杂度 | 空间复杂度 | 特点             |
| --------------------- | ---------- | ---------- | ---------------- |
| `uniqueWithSet`       | O(n)       | O(n)       | 最简洁，推荐使用 |
| `uniqueWithMap`       | O(n)       | O(n)       | 保持原始顺序     |
| `uniqueWithLoop`      | O(n²)      | O(n)       | 传统方法，易理解 |
| `uniqueWithFilter`    | O(n²)      | O(n)       | 函数式编程       |
| `uniqueWithReduce`    | O(n²)      | O(n)       | 函数式编程       |
| `uniqueWithObject`    | O(n)       | O(n)       | 适用于基本类型   |
| `uniqueWithSort`      | O(n log n) | O(n)       | 先排序再去重     |
| `uniqueWithMapOrder`  | O(n)       | O(n)       | 记录首次出现顺序 |
| `uniqueWithRecursion` | O(n²)      | O(n)       | 递归实现         |
| `uniqueWithWeakMap`   | O(n)       | O(n)       | 专门处理对象数组 |

## 🧪 测试覆盖

测试套件使用 **Node.js 内置测试框架**，包含以下测试场景：

- ✅ **9 种去重算法** 的完整功能测试（62 个测试用例）
- ✅ **6 种基本类型** 数组去重测试（数字、字符串、混合类型、空数组等）
- ✅ **对象数组去重** 测试（WeakMap 引用比较）
- ✅ **特殊功能测试**（排序顺序保持、原始顺序保持）
- ✅ **性能测试**（大数组处理能力，10,000 元素）
- ✅ **边界情况测试**（undefined、null、NaN 值处理）
- ✅ **类型安全测试**（TypeScript 泛型支持）

**测试统计：** 63 个测试用例，62 个通过，1 个跳过，0 个失败

## 💡 使用建议

1. **日常使用**：推荐 `uniqueWithSet`，代码简洁性能优秀
2. **对象数组**：使用 `uniqueWithWeakMap` 或 `uniqueWithMap`
3. **保持顺序**：使用 `uniqueWithMapOrder`
4. **学习目的**：其他方法展示了不同的算法思想

## 🔧 开发说明

- 使用 TypeScript 编写，包含完整的类型定义
- 所有方法都支持泛型 `<T>`
- 详细的 JSDoc 注释
- 完整的单元测试覆盖
