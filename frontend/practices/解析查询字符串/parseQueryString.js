function parseQueryString(queryString) {
  const queryParams = {};

  if (!queryString) {
    return queryParams;
  }

  const pairs = queryString.split("&");

  for (const pair of pairs) {
    let [key, value] = pair.split("=");

    // 解码URI编码过的键和值（将 '+' 替换为 ' '，并使用 decodeURIComponent 函数解码）
    key = decodeURIComponent(key.replace(/\+/g, "%20"));
    value = decodeURIComponent(value.replace(/\+/g, "%20"));

    // 将解析出的键值对添加到对象中，如果键已存在则覆盖原值（默认行为）
    queryParams[key] = value;
  }

  return queryParams;
}

// 示例用法
console.log(parseQueryString("param1=value1&param2=value2&param3=value3"));
