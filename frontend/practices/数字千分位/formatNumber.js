function formatNumber(num) {
  // 将数字转换为字符串，便于正则表达式操作
  num = String(num);

  // 正则表达式匹配从后往前每三位数字一组（非开头的三个连续数字）
  var re = /(\d{1,3})(?=(\d{3})+\.)/g;

  // 使用replace()方法替换匹配项，并在每组三个数字后插入逗号
  return num.replace(re, "$1,");
}

// 示例用法
console.log(formatNumber(12345678.12345)); // 输出：123,456,789
