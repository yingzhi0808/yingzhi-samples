/**
 * 简单的、不安全的HTML字符串解析函数，仅用于学习和理解基本原理
 * 对于复杂情况和防止XSS攻击，请使用DOMParser API或其他成熟的库
 * @param {string} html - 需要解析的HTML字符串
 * @return {array} - 包含简单标签信息的对象数组
 */
function simpleParseHTML(html) {
  const tagPattern = /<([a-z]+)(\s+[^>]*?)?>/gi;
  const attrPattern = /\s+([a-z-]+)\s*=\s*(\"|')(.*?)\2/g;

  let result = [];
  let match;
  while ((match = tagPattern.exec(html)) !== null) {
    const tagName = match[1];
    let attributes = {};
    let attrMatch;
    while ((attrMatch = attrPattern.exec(match[0])) !== null) {
      attributes[attrMatch[1]] = attrMatch[3];
    }

    result.push({ tagName, attributes });
  }

  return result;
}

// 使用示例：
const htmlString =
  '<div class="container"><h1 id="title">Hello, World!</h1><p>This is a test.</p></div>';
const parsedHTML = simpleParseHTML(htmlString);
console.log(parsedHTML);

// const str = `<html>
// <body>
//     <div>1</div>
//     <div>test</div>
// </body>
// </html>`;
// const result = parseHTML(str);
// console.log(result);
