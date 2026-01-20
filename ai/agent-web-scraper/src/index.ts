import { runAgentWithTools } from "./subagent";

const result = await runAgentWithTools({
  query:
    "获取链接：https://www.anthropic.com/engineering 的内容，提取出所有的文章标题和链接，返回一个json数组，json不要包含markdown语言标记，数组中包含文章标题和链接，链接是完整的url",
  maxIterations: 30,
  structuredOutput: true,
});
console.log(result);
