// JavaScript 内部 Object.is() 的简化实现版本
function objectIs(value1, value2) {
  // 对于NaN，直接使用Object.is的特性进行比较
  if (Number.isNaN(value1)) {
    return Number.isNaN(value2);
  }

  // 检查是否为+0和-0的情况
  if (value1 === 0 && value2 === 0) {
    // -0 !== +0，因此需要在此处判断
    return 1 / value1 === 1 / value2;
  }

  // 其他情况下，直接使用严格相等比较
  return value1 === value2;
}

// 使用示例：
console.log(objectIs(NaN, NaN)); // true
console.log(objectIs(0, -0)); // false
console.log(objectIs("JavaScript", "JavaScript")); // true
console.log(objectIs({}, {})); // false (因为它们是不同的对象实例)
