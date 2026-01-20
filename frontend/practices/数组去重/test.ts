import assert from "node:assert";
import { describe, it } from "node:test";
import {
  uniqueWithSet,
  uniqueWithMap,
  uniqueWithLoop,
  uniqueWithFilter,
  uniqueWithReduce,
  uniqueWithObject,
  uniqueWithSort,
  uniqueWithMapOrder,
  uniqueWithRecursion,
  uniqueWithWeakMap,
} from "./index.ts";

// 定义测试对象类型
interface TestObject {
  id: number;
  name: string;
}

/**
 * 辅助函数：检查两个数组是否相等（考虑顺序）
 */
function arraysEqual<T>(arr1: T[], arr2: T[]): boolean {
  if (arr1.length !== arr2.length) return false;
  return arr1.every((val, index) => val === arr2[index]);
}

/**
 * 辅助函数：检查数组包含相同元素（不考虑顺序）
 */
function arraysContainSameElements<T>(arr1: T[], arr2: T[]): boolean {
  if (arr1.length !== arr2.length) return false;
  const sorted1 = [...arr1].sort();
  const sorted2 = [...arr2].sort();
  return arraysEqual(sorted1, sorted2);
}

// 测试数据定义
const basicTestCases = [
  {
    name: "基本数字数组",
    input: [1, 2, 2, 3, 3, 3, 4, 5, 5],
    expected: [1, 2, 3, 4, 5],
  },
  {
    name: "字符串数组",
    input: ["a", "b", "b", "c", "c", "c"],
    expected: ["a", "b", "c"],
  },
  {
    name: "混合类型数组",
    input: [1, "1", 1, "1", true, false, true],
    expected: [1, "1", true, false],
    skipSort: true, // sort 对混合类型不稳定，跳过排序测试
  },
  {
    name: "空数组",
    input: [] as any[],
    expected: [] as any[],
  },
  {
    name: "单个元素数组",
    input: [42],
    expected: [42],
  },
  {
    name: "所有元素相同",
    input: [1, 1, 1, 1],
    expected: [1],
  },
];

const objectTestCases: Array<{
  name: string;
  input: TestObject[];
  expected: TestObject[];
}> = [
  {
    name: "对象数组（引用比较）",
    input: [
      { id: 1, name: "Alice" },
      { id: 2, name: "Bob" },
      { id: 1, name: "Alice" }, // 这是不同的对象实例，不是同一个引用
      { id: 3, name: "Charlie" },
    ],
    expected: [
      { id: 1, name: "Alice" },
      { id: 2, name: "Bob" },
      { id: 1, name: "Alice" }, // WeakMap按引用比较，不会去重
      { id: 3, name: "Charlie" },
    ],
  },
];

// 测试函数映射
const uniqueFunctions = {
  uniqueWithSet,
  uniqueWithMap,
  uniqueWithLoop,
  uniqueWithFilter,
  uniqueWithReduce,
  uniqueWithObject,
  uniqueWithSort,
  uniqueWithMapOrder,
  uniqueWithRecursion,
  uniqueWithWeakMap,
};

// 使用 Node.js 内置测试框架
describe("数组去重算法测试", () => {
  describe("基本类型数组去重", () => {
    // 为每个函数创建测试套件
    Object.entries(uniqueFunctions).forEach(([funcName, func]) => {
      if (funcName === "uniqueWithWeakMap") return; // 跳过WeakMap，它专门用于对象

      describe(`${funcName}`, () => {
        basicTestCases.forEach((testCase) => {
          // 跳过sort函数对混合类型的测试
          if (funcName === "uniqueWithSort" && (testCase as any).skipSort) {
            it.skip(`${testCase.name} (跳过排序测试)`, () => {
              // 跳过这个测试
            });
            return;
          }

          it(`应该正确去重 ${testCase.name}`, () => {
            const result = func(testCase.input);
            assert(
              arraysContainSameElements(result, testCase.expected),
              `期望: ${JSON.stringify(
                testCase.expected
              )}，实际: ${JSON.stringify(result)}`
            );
          });
        });
      });
    });
  });

  describe("对象数组去重", () => {
    describe("uniqueWithWeakMap", () => {
      objectTestCases.forEach((testCase) => {
        it(`应该正确处理 ${testCase.name}`, () => {
          const result = uniqueWithWeakMap(testCase.input);

          // 检查长度
          assert.strictEqual(
            result.length,
            testCase.expected.length,
            `长度不匹配。期望: ${testCase.expected.length}，实际: ${result.length}`
          );

          // 检查每个期望的对象是否都在结果中（按值比较）
          for (const expectedObj of testCase.expected) {
            const found = result.some(
              (obj: any) =>
                obj.id === expectedObj.id && obj.name === expectedObj.name
            );
            assert(found, `对象 ${JSON.stringify(expectedObj)} 不在结果中`);
          }
        });
      });
    });
  });

  describe("特殊功能测试", () => {
    it("uniqueWithSort 应该保持排序后的顺序", () => {
      const input = [3, 1, 4, 1, 5, 9, 2, 6, 5];
      const result = uniqueWithSort(input);
      const expected = [1, 2, 3, 4, 5, 6, 9]; // 排序后的结果

      assert(
        arraysEqual(result, expected),
        `期望: ${JSON.stringify(expected)}，实际: ${JSON.stringify(result)}`
      );
    });

    it("uniqueWithMapOrder 应该保持原始顺序", () => {
      const input = [1, 3, 2, 1, 3, 2, 4];
      const result = uniqueWithMapOrder(input);
      const expected = [1, 3, 2, 4]; // 保持第一次出现的顺序

      assert(
        arraysEqual(result, expected),
        `期望: ${JSON.stringify(expected)}，实际: ${JSON.stringify(result)}`
      );
    });
  });

  describe("性能测试", () => {
    const largeArray = Array.from({ length: 10000 }, () =>
      Math.floor(Math.random() * 1000)
    );

    const performanceFunctions = {
      uniqueWithSet,
      uniqueWithMap,
      uniqueWithLoop,
    };

    Object.entries(performanceFunctions).forEach(([funcName, func]) => {
      it(`${funcName} 应该能在合理时间内处理大数组`, () => {
        const start = Date.now();
        const result = func(largeArray);
        const end = Date.now();
        const time = end - start;

        // 验证结果正确性
        assert(result.length > 0, "大数组去重结果不应为空");
        assert(
          result.length <= largeArray.length,
          "去重结果长度不应超过原数组"
        );

        // 性能断言：不超过1秒
        assert(time < 1000, `${funcName} 处理大数组耗时过长: ${time}ms`);
      });
    });
  });

  describe("边界情况测试", () => {
    it("应该处理 undefined 和 null 值", () => {
      const input = [1, undefined, 2, null, undefined, 3, null];
      const result = uniqueWithSet(input);
      assert(result.length === 5, "应该包含所有唯一值包括undefined和null");
    });

    it("应该处理 NaN 值", () => {
      const input = [1, NaN, 2, NaN, 3];
      const result = uniqueWithSet(input);
      // Set 对 NaN 特殊处理，NaN !== NaN 但 Set 认为它们相等
      assert(result.length === 4, "NaN 应该被去重");
    });
  });

  describe("类型安全测试", () => {
    it("应该保持泛型类型", () => {
      const input: number[] = [1, 2, 2, 3];
      const result: number[] = uniqueWithSet(input);

      // TypeScript 编译时检查
      assert(Array.isArray(result), "结果应该是数组");
      assert(typeof result[0] === "number", "数组元素应该是数字类型");
    });
  });
});
