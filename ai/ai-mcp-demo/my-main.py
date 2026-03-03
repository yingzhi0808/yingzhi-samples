import json
import os
from typing import List, cast

from dotenv import load_dotenv
from openai import OpenAI
from openai.types.chat import (
    ChatCompletionFunctionToolParam,
    ChatCompletionMessageFunctionToolCall,
    ChatCompletionMessageParam,
)

load_dotenv()


def list_files() -> List[str]:
    """
    列出当前目录中的所有文件和文件夹

    返回值:
        List[str]: 包含当前目录中所有文件和文件夹名称的列表
    """
    return os.listdir()


def read_file(file_name: str) -> str:
    """
    读取指定文件的内容

    参数:
        file_name (str): 要读取的文件名

    返回值:
        str: 文件内容（如果成功）或错误信息（如果失败）
    """
    try:
        with open(file_name, "r") as file:
            return file.read()
    except FileNotFoundError:
        return f"Error: {file_name} not found."
    except Exception as e:
        return f"Error: {str(e)}"


def terminate(message: str) -> None:
    """
    终止智能体循环并显示总结消息

    参数:
        message (str): 要显示给用户的终止消息
    """
    print(f"Termination message: {message}")


tools: List[ChatCompletionFunctionToolParam] = [
    {
        "type": "function",  # 工具类型：函数调用
        "function": {
            "name": "list_files",  # 工具名称
            "description": "Returns a list of files in the directory.",  # 工具描述
            "parameters": {
                "type": "object",
                "properties": {},
                "required": [],
            },  # 参数配置（此工具无需参数）
        },
    },
    {
        "type": "function",
        "function": {
            "name": "read_file",
            "description": "Reads the content of a specified file in the directory.",
            "parameters": {
                "type": "object",
                "properties": {
                    "file_name": {"type": "string"}  # 定义参数类型
                },
                "required": ["file_name"],  # 必需参数列表
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "terminate",
            "description": "Terminates the conversation. No further actions or interactions are possible after this. Prints the provided message for the user.",
            "parameters": {
                "type": "object",
                "properties": {
                    "message": {"type": "string"},  # 终止消息参数
                },
                "required": ["message"],  # 消息参数是必需的
            },
        },
    },
]

tool_functions = {
    "list_files": list_files,  # 文件列表工具
    "read_file": read_file,  # 文件读取工具
    "terminate": terminate,  # 终止工具
}


iterations = 0
max_iterations = 10

user_tasks = input("请输入你想要完成的任务: ")

messages: List[ChatCompletionMessageParam] = [
    {
        "role": "system",
        "content": """
You are an AI agent that can perform tasks by using available tools.
If a user asks about files, documents, or content, first list the files before reading them.
When you are done, terminate the conversation by using the "terminate" tool and I will provide the results to the user.
""",
    },
    {
        "role": "user",
        "content": user_tasks,
    },
]


while iterations < max_iterations:
    client = OpenAI(
        base_url=os.environ["OPENAI_BASE_URL"], api_key=os.environ["OPENAI_API_KEY"]
    )
    response = client.chat.completions.create(
        model=os.environ["MODEL_NAME"],  # 指定使用的模型
        messages=messages,
        tools=tools,
        max_tokens=1024,
    )

    if response.choices[0].message.tool_calls:
        tool = response.choices[0].message.tool_calls[0]
        if tool.type != "function":
            print(f"Unsupported tool type: {tool.type}")
            break
        tool = cast(ChatCompletionMessageFunctionToolCall, tool)

        tool_name = tool.function.name
        tool_args = json.loads(tool.function.arguments)  # 将 JSON 字符串解析为字典

        if tool_name == "terminate":
            print(f"Termination message: {tool_args['message']}")
            break
        else:
            tool_func = tool_functions.get(tool_name)
            try:
                result = {"result": tool_func(**tool_args)}
            except Exception as e:
                result = {"result": f"Error executing tool {tool_name}: {str(e)}"}

        print(f"Executing: {tool_name} with args {tool_args}")
        print(f"Result: {result}")

        action = {"tool_name": tool_name, "args": tool_args}

        messages.extend(
            [
                {"role": "assistant", "content": json.dumps(action)},
                {"role": "user", "content": json.dumps(result)},  # 记录执行结果
            ]
        )
    else:
        result = response.choices[0].message.content
        print(f"Model response: {result}")
        break
