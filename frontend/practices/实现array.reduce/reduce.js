Array.prototype.myReduce = function (callBack, initValue) {
  // 参数校验
  if (typeof callBack !== "function") {
    throw new TypeError(`${callBack} is not a function`);
  }

  // 如果数组为空且没有提供初始值，则抛出错误
  if (this.length === 0 && arguments.length < 2) {
    throw new TypeError("Reduce of empty array with no initial value");
  }

  // 初始化累积值
  let accumulator = initValue !== undefined ? initValue : this[0];

  // 遍历数组（从索引1开始，如果未提供初始值则从0开始）
  for (
    let index = initValue === undefined ? 0 : 1;
    index < this.length;
    index++
  ) {
    accumulator = callBack(accumulator, this[index], index, this);
  }

  return accumulator;
};

// 使用示例：
const numbers = [1, 2, 3, 4, 5];
const sum = numbers.myReduce((prev, curr) => prev + curr, 0);
console.log(sum); // 输出：15
