/**
 * 自定义的 Array.flat() 方法实现
 * 将嵌套数组展平为指定深度的数组
 */

/**
 * 获取数组中元素的类型，包括嵌套数组的情况
 * T 是数组元素类型，D 是展平深度
 */
type FlatArray<T, D extends number> = D extends 0
  ? T
  : T extends readonly (infer U)[]
  ? FlatArray<
      U,
      [
        -1,
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9,
        10,
        11,
        12,
        13,
        14,
        15,
        16,
        17,
        18,
        19,
        20
      ][D]
    >
  : T;

/**
 * 递归展平数组的辅助函数
 * @param arr - 要展平的数组
 * @param depth - 当前递归深度
 * @param maxDepth - 最大展平深度
 * @param result - 结果数组引用
 */
function flattenRecursive<T>(
  arr: readonly T[],
  depth: number,
  maxDepth: number,
  result: T[]
): void {
  // 遍历数组中的每个元素
  for (const item of arr) {
    // 检查当前元素是否为数组且未达到最大深度
    if (Array.isArray(item) && depth < maxDepth) {
      // 递归展平子数组
      flattenRecursive(item, depth + 1, maxDepth, result);
    } else {
      // 如果不是数组或已达到最大深度，直接添加到结果中
      result.push(item);
    }
  }
}

/**
 * Array.flat() 方法的自定义实现（递归版本）
 * 将嵌套数组展平为指定深度的数组
 *
 * @param arr - 要展平的数组
 * @param depth - 展平深度，默认值为 1
 * @returns 展平后的新数组
 *
 * @example
 * ```typescript
 * flat([1, 2, [3, 4]]) // [1, 2, 3, 4]
 * flat([1, 2, [3, 4, [5, 6]]], 2) // [1, 2, 3, 4, 5, 6]
 * flat([1, 2, [3, 4, [5, 6]]], 1) // [1, 2, 3, 4, [5, 6]]
 * ```
 */
export function flat<T, D extends number = 1>(
  arr: readonly T[],
  depth: D = 1 as D
): FlatArray<T, D>[] {
  // 参数验证
  if (!Array.isArray(arr)) {
    throw new TypeError("First argument must be an array");
  }

  if (typeof depth !== "number" || depth < 0 || !Number.isInteger(depth)) {
    throw new RangeError("Depth must be a non-negative integer");
  }

  // 如果深度为0，直接返回原数组的浅拷贝
  if (depth === 0) {
    return [...arr] as FlatArray<T, D>[];
  }

  const result: T[] = [];
  flattenRecursive(arr, 0, depth, result);

  return result as FlatArray<T, D>[];
}

/**
 * 使用reduce递归展平数组的辅助函数
 * @param arr - 要展平的数组
 * @param depth - 当前递归深度
 * @param maxDepth - 最大展平深度
 * @returns 展平后的数组
 */
function flattenWithReduce<T>(
  arr: readonly T[],
  depth: number,
  maxDepth: number
): T[] {
  // 使用reduce遍历数组并累积结果
  return arr.reduce((accumulator: T[], currentItem) => {
    // 检查当前元素是否为数组且未达到最大深度
    if (Array.isArray(currentItem) && depth < maxDepth) {
      // 递归展平子数组，并将结果展开到累积器中
      const flattenedSubArray = flattenWithReduce(
        currentItem,
        depth + 1,
        maxDepth
      );
      return accumulator.concat(flattenedSubArray);
    } else {
      // 如果不是数组或已达到最大深度，直接添加到累积器中
      accumulator.push(currentItem);
      return accumulator;
    }
  }, []); // 初始累积器为空数组
}

/**
 * Array.flat() 方法的自定义实现（reduce版本）
 * 使用Array.prototype.reduce方法将嵌套数组展平为指定深度的数组
 *
 * @param arr - 要展平的数组
 * @param depth - 展平深度，默认值为 1
 * @returns 展平后的新数组
 *
 * @example
 * ```typescript
 * flatWithReduce([1, 2, [3, 4]]) // [1, 2, 3, 4]
 * flatWithReduce([1, 2, [3, 4, [5, 6]]], 2) // [1, 2, 3, 4, 5, 6]
 * flatWithReduce([1, 2, [3, 4, [5, 6]]], 1) // [1, 2, 3, 4, [5, 6]]
 * ```
 */
export function flatWithReduce<T, D extends number = 1>(
  arr: readonly T[],
  depth: D = 1 as D
): FlatArray<T, D>[] {
  if (typeof depth !== "number" || depth < 0 || !Number.isInteger(depth)) {
    throw new RangeError("Depth must be a non-negative integer");
  }

  // 如果深度为0，直接返回原数组的浅拷贝
  if (depth === 0) {
    return [...arr] as FlatArray<T, D>[];
  }

  return flattenWithReduce(arr, 0, depth) as FlatArray<T, D>[];
}
