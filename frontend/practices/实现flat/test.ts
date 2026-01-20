import { test, describe } from "node:test";
import { strict as assert } from "node:assert";
import { flat, flatWithReduce } from "./index.ts";

/**
 * Array.flat() 方法的测试用例
 * 测试各种场景下的展平功能
 */
describe("Array.flat() 实现测试", () => {
  test("基本展平 - 默认深度1", () => {
    const arr = [1, 2, [3, 4]];
    const result = flat(arr);
    assert.deepEqual(result, [1, 2, 3, 4]);
  });

  test("深度为0 - 不展平", () => {
    const arr = [1, 2, [3, 4]];
    const result = flat(arr, 0);
    assert.deepEqual(result, [1, 2, [3, 4]]);
  });

  test("深度为2 - 多层嵌套", () => {
    const arr = [1, 2, [3, 4, [5, 6]]];
    const result = flat(arr, 2);
    assert.deepEqual(result, [1, 2, 3, 4, 5, 6]);
  });

  test("部分展平 - 深度为1时保留深层嵌套", () => {
    const arr = [1, 2, [3, 4, [5, 6]]];
    const result = flat(arr, 1);
    assert.deepEqual(result, [1, 2, 3, 4, [5, 6]]);
  });

  test("空数组", () => {
    const arr: number[] = [];
    const result = flat(arr);
    assert.deepEqual(result, []);
  });

  test("只有非数组元素的数组", () => {
    const arr = [1, 2, 3, 4];
    const result = flat(arr);
    assert.deepEqual(result, [1, 2, 3, 4]);
  });

  test("包含空数组的数组", () => {
    const arr = [1, 2, [], 3, 4];
    const result = flat(arr);
    assert.deepEqual(result, [1, 2, 3, 4]);
  });

  test("多层空数组 - 深度1时保留空数组", () => {
    const arr = [1, [2, [], 3], 4];
    const result = flat(arr);
    assert.deepEqual(result, [1, 2, [], 3, 4]);
  });

  test("多层空数组 - 深度2时移除空数组", () => {
    const arr = [1, [2, [], 3], 4];
    const result = flat(arr, 2);
    assert.deepEqual(result, [1, 2, 3, 4]);
  });

  test("字符串数组", () => {
    const arr = ["a", "b", ["c", "d"]];
    const result = flat(arr);
    assert.deepEqual(result, ["a", "b", "c", "d"]);
  });

  test("混合类型数组", () => {
    const arr = [1, "hello", [true, null], undefined];
    const result = flat(arr);
    assert.deepEqual(result, [1, "hello", true, null, undefined]);
  });

  test("对象数组", () => {
    const obj1 = { id: 1 };
    const obj2 = { id: 2 };
    const obj3 = { id: 3 };
    const arr = [obj1, [obj2, obj3]];
    const result = flat(arr);
    assert.deepEqual(result, [obj1, obj2, obj3]);
  });

  test("深度为3 - 深层嵌套", () => {
    const arr = [1, [2, [3, [4, 5]]]];
    const result = flat(arr, 3);
    assert.deepEqual(result, [1, 2, 3, 4, 5]);
  });

  test("深度超过实际嵌套层数", () => {
    const arr = [1, [2, 3]];
    const result = flat(arr, 10);
    assert.deepEqual(result, [1, 2, 3]);
  });

  test("大数组性能测试", () => {
    const arr = Array.from({ length: 1000 }, (_, i) => [i, i + 1]);
    const result = flat(arr);
    assert.equal(result.length, 2000);
    assert.equal(result[0], 0);
    assert.equal(result[1], 1);
    assert.equal(result[1998], 999);
    assert.equal(result[1999], 1000);
  });

  test("递归引用数组 - 应该正常工作", () => {
    const arr: any[] = [1, 2];
    arr.push(arr); // 创建循环引用
    const result = flat(arr, 1);
    // 注意：这里会展开一层，循环引用会被展平
    assert.equal(result[0], 1); // 从原始数组
    assert.equal(result[1], 2); // 从原始数组
    assert.equal(result[2], 1); // 从循环引用的数组
    assert.equal(result[3], 2); // 从循环引用的数组
    // 最后一个元素是循环引用的数组本身
    assert(Array.isArray(result[4]));
    assert.equal(result[4], arr);
  });

  // 错误处理测试
  test("非数组参数应该抛出TypeError", () => {
    assert.throws(() => {
      flat("not an array" as any);
    }, TypeError);
  });

  test("负数深度应该抛出RangeError", () => {
    assert.throws(() => {
      flat([1, 2, 3], -1);
    }, RangeError);
  });

  test("非整数深度应该抛出RangeError", () => {
    assert.throws(() => {
      flat([1, 2, 3], 1.5);
    }, RangeError);
  });

  test("与原生Array.flat()行为一致性测试", () => {
    const testCases = [
      [1, 2, [3, 4]],
      [1, [2, [3, [4, 5]]]],
      [1, 2, 3, 4],
      [],
      [1, [], 2],
    ];

    testCases.forEach((arr, index) => {
      const customResult = flat(arr);
      const nativeResult = arr.flat();
      assert.deepEqual(
        customResult,
        nativeResult,
        `测试用例 ${index} 与原生方法不一致`
      );
    });
  });

  test("深度参数与原生Array.flat()一致性测试", () => {
    const arr = [1, [2, [3, [4, 5]]]];

    for (let depth = 0; depth <= 4; depth++) {
      const customResult = flat(arr, depth);
      const nativeResult = arr.flat(depth);
      assert.deepEqual(
        customResult,
        nativeResult,
        `深度 ${depth} 与原生方法不一致`
      );
    }
  });
});

/**
 * Array.flat() 方法的reduce版本测试用例
 * 测试reduce实现版本的各种场景下的展平功能
 */
describe("Array.flat() reduce版本实现测试", () => {
  test("基本展平 - 默认深度1", () => {
    const arr = [1, 2, [3, 4]];
    const result = flatWithReduce(arr);
    assert.deepEqual(result, [1, 2, 3, 4]);
  });

  test("深度为0 - 不展平", () => {
    const arr = [1, 2, [3, 4]];
    const result = flatWithReduce(arr, 0);
    assert.deepEqual(result, [1, 2, [3, 4]]);
  });

  test("深度为2 - 多层嵌套", () => {
    const arr = [1, 2, [3, 4, [5, 6]]];
    const result = flatWithReduce(arr, 2);
    assert.deepEqual(result, [1, 2, 3, 4, 5, 6]);
  });

  test("部分展平 - 深度为1时保留深层嵌套", () => {
    const arr = [1, 2, [3, 4, [5, 6]]];
    const result = flatWithReduce(arr, 1);
    assert.deepEqual(result, [1, 2, 3, 4, [5, 6]]);
  });

  test("空数组", () => {
    const arr: number[] = [];
    const result = flatWithReduce(arr);
    assert.deepEqual(result, []);
  });

  test("只有非数组元素的数组", () => {
    const arr = [1, 2, 3, 4];
    const result = flatWithReduce(arr);
    assert.deepEqual(result, [1, 2, 3, 4]);
  });

  test("包含空数组的数组", () => {
    const arr = [1, 2, [], 3, 4];
    const result = flatWithReduce(arr);
    assert.deepEqual(result, [1, 2, 3, 4]);
  });

  test("多层空数组 - 深度1时保留空数组", () => {
    const arr = [1, [2, [], 3], 4];
    const result = flatWithReduce(arr);
    assert.deepEqual(result, [1, 2, [], 3, 4]);
  });

  test("多层空数组 - 深度2时移除空数组", () => {
    const arr = [1, [2, [], 3], 4];
    const result = flatWithReduce(arr, 2);
    assert.deepEqual(result, [1, 2, 3, 4]);
  });

  test("字符串数组", () => {
    const arr = ["a", "b", ["c", "d"]];
    const result = flatWithReduce(arr);
    assert.deepEqual(result, ["a", "b", "c", "d"]);
  });

  test("混合类型数组", () => {
    const arr = [1, "hello", [true, null], undefined];
    const result = flatWithReduce(arr);
    assert.deepEqual(result, [1, "hello", true, null, undefined]);
  });

  test("对象数组", () => {
    const obj1 = { id: 1 };
    const obj2 = { id: 2 };
    const obj3 = { id: 3 };
    const arr = [obj1, [obj2, obj3]];
    const result = flatWithReduce(arr);
    assert.deepEqual(result, [obj1, obj2, obj3]);
  });

  test("深度为3 - 深层嵌套", () => {
    const arr = [1, [2, [3, [4, 5]]]];
    const result = flatWithReduce(arr, 3);
    assert.deepEqual(result, [1, 2, 3, 4, 5]);
  });

  test("深度超过实际嵌套层数", () => {
    const arr = [1, [2, 3]];
    const result = flatWithReduce(arr, 10);
    assert.deepEqual(result, [1, 2, 3]);
  });

  test("大数组性能测试", () => {
    const arr = Array.from({ length: 1000 }, (_, i) => [i, i + 1]);
    const result = flatWithReduce(arr);
    assert.equal(result.length, 2000);
    assert.equal(result[0], 0);
    assert.equal(result[1], 1);
    assert.equal(result[1998], 999);
    assert.equal(result[1999], 1000);
  });

  test("递归引用数组 - 应该正常工作", () => {
    const arr: any[] = [1, 2];
    arr.push(arr); // 创建循环引用
    const result = flatWithReduce(arr, 1);
    // 注意：这里会展开一层，循环引用会被展平
    assert.equal(result[0], 1); // 从原始数组
    assert.equal(result[1], 2); // 从原始数组
    assert.equal(result[2], 1); // 从循环引用的数组
    assert.equal(result[3], 2); // 从循环引用的数组
    // 最后一个元素是循环引用的数组本身
    assert(Array.isArray(result[4]));
    assert.equal(result[4], arr);
  });

  // 错误处理测试
  test("非数组参数应该抛出TypeError", () => {
    assert.throws(() => {
      flatWithReduce("not an array" as any);
    }, TypeError);
  });

  test("负数深度应该抛出RangeError", () => {
    assert.throws(() => {
      flatWithReduce([1, 2, 3], -1);
    }, RangeError);
  });

  test("非整数深度应该抛出RangeError", () => {
    assert.throws(() => {
      flatWithReduce([1, 2, 3], 1.5);
    }, RangeError);
  });

  test("与原生Array.flat()行为一致性测试", () => {
    const testCases = [
      [1, 2, [3, 4]],
      [1, [2, [3, [4, 5]]]],
      [1, 2, 3, 4],
      [],
      [1, [], 2],
    ];

    testCases.forEach((arr, index) => {
      const customResult = flatWithReduce(arr);
      const nativeResult = arr.flat();
      assert.deepEqual(
        customResult,
        nativeResult,
        `测试用例 ${index} 与原生方法不一致`
      );
    });
  });

  test("深度参数与原生Array.flat()一致性测试", () => {
    const arr = [1, [2, [3, [4, 5]]]];

    for (let depth = 0; depth <= 4; depth++) {
      const customResult = flatWithReduce(arr, depth);
      const nativeResult = arr.flat(depth);
      assert.deepEqual(
        customResult,
        nativeResult,
        `深度 ${depth} 与原生方法不一致`
      );
    }
  });

  test("两个实现结果一致性测试", () => {
    const testCases = [
      [1, 2, [3, 4]],
      [1, [2, [3, [4, 5]]]],
      [1, 2, 3, 4],
      [],
      [1, [], 2],
      [1, [2, [], 3], 4],
    ];

    testCases.forEach((arr, index) => {
      for (let depth = 0; depth <= 3; depth++) {
        const recursiveResult = flat(arr, depth);
        const reduceResult = flatWithReduce(arr, depth);
        assert.deepEqual(
          recursiveResult,
          reduceResult,
          `测试用例 ${index} 深度 ${depth} 两个实现结果不一致`
        );
      }
    });
  });
});
