/**
 * 数组去重实现集合
 * 本文件展示了多种数组去重的方法，每种方法都有详细的注释和复杂度分析
 */

/**
 * 方案1：使用 Set（推荐）
 * 原理：利用 Set 数据结构的元素唯一性
 * 时间复杂度：O(n)
 * 空间复杂度：O(n)
 */
function uniqueWithSet<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

/**
 * 方案2：使用 Map（适合对象数组或需要保留顺序）
 * 原理：使用 Map 来记录已出现的值
 * 时间复杂度：O(n)
 * 空间复杂度：O(n)
 */
function uniqueWithMap<T>(arr: T[]): T[] {
  const seen = new Map<T, boolean>();
  return arr.filter((item) => {
    if (seen.has(item)) {
      return false;
    }
    seen.set(item, true);
    return true;
  });
}

/**
 * 方案3：双重循环去重（传统方法）
 * 原理：遍历数组，对每个元素检查是否已在结果数组中
 * 时间复杂度：O(n²)
 * 空间复杂度：O(n)
 */
function uniqueWithLoop<T>(arr: T[]): T[] {
  const result: T[] = [];
  for (let i = 0; i < arr.length; i++) {
    let isDuplicate = false;
    for (let j = 0; j < result.length; j++) {
      if (arr[i] === result[j]) {
        isDuplicate = true;
        break;
      }
    }
    if (!isDuplicate) {
      result.push(arr[i]);
    }
  }
  return result;
}

/**
 * 方案4：使用 filter + indexOf
 * 原理：利用 indexOf 返回第一个匹配索引的特性
 * 时间复杂度：O(n²)
 * 空间复杂度：O(n)
 */
function uniqueWithFilter<T>(arr: T[]): T[] {
  return arr.filter((item, index) => arr.indexOf(item) === index);
}

/**
 * 方案5：使用 reduce 去重
 * 原理：使用 reduce 累积唯一元素
 * 时间复杂度：O(n²)（由于 includes 的查找）
 * 空间复杂度：O(n)
 */
function uniqueWithReduce<T>(arr: T[]): T[] {
  return arr.reduce((unique: T[], item) => {
    return unique.includes(item) ? unique : [...unique, item];
  }, []);
}

/**
 * 方案6：使用对象属性去重（适用于基本数据类型）
 * 原理：利用对象属性名的唯一性
 * 注意：不适用于对象、数组等引用类型
 * 时间复杂度：O(n)
 * 空间复杂度：O(n)
 */
function uniqueWithObject(arr: any[]): any[] {
  const obj: { [key: string]: boolean } = {};
  const result: any[] = [];
  for (let i = 0; i < arr.length; i++) {
    const key = typeof arr[i] + arr[i]; // 简单的序列化
    if (!obj[key]) {
      obj[key] = true;
      result.push(arr[i]);
    }
  }
  return result;
}

/**
 * 方案7：排序后去重
 * 原理：先排序，然后比较相邻元素
 * 时间复杂度：O(n log n)（排序复杂度）
 * 空间复杂度：O(n)
 */
function uniqueWithSort<T>(arr: T[]): T[] {
  if (arr.length === 0) return [];
  const sorted = [...arr].sort();
  const result: T[] = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] !== sorted[i - 1]) {
      result.push(sorted[i]);
    }
  }
  return result;
}

/**
 * 方案8：使用 Map 保留第一次出现的索引（保持原始顺序）
 * 原理：记录每个元素第一次出现的索引
 * 时间复杂度：O(n)
 * 空间复杂度：O(n)
 */
function uniqueWithMapOrder<T>(arr: T[]): T[] {
  const seen = new Map<T, number>();
  return arr.filter((item, index) => {
    if (seen.has(item)) {
      return false;
    }
    seen.set(item, index);
    return true;
  });
}

/**
 * 方案9：递归去重（适合小数组）
 * 原理：递归处理数组的第一个元素和剩余元素
 * 时间复杂度：O(n²)
 * 空间复杂度：O(n)（递归栈空间）
 */
function uniqueWithRecursion<T>(arr: T[]): T[] {
  if (arr.length <= 1) return arr;
  const [first, ...rest] = arr;
  const filteredRest = rest.filter((item) => item !== first);
  return [first, ...uniqueWithRecursion(filteredRest)];
}

/**
 * 方案10：使用 WeakMap 去重（专门适用于对象数组）
 * 原理：利用 WeakMap 的弱引用特性，只能存储对象作为键
 * 注意：只适用于对象数组，不适用于基本数据类型
 * 时间复杂度：O(n)
 * 空间复杂度：O(n)
 */
function uniqueWithWeakMap(arr: object[]): object[] {
  const seen = new WeakMap<object, boolean>();
  return arr.filter((item) => {
    if (seen.has(item)) {
      return false;
    }
    seen.set(item, true);
    return true;
  });
}

export {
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
