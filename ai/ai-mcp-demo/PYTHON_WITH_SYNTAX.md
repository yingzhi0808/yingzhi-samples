# Python `with` 语句详解

> 面向前端开发工程师的 Python 学习笔记

---

## 目录

- [基本概念](#基本概念)
- [为什么需要 with](#为什么需要-with)
- [with 的工作原理](#with-的工作原理)
- [常见使用场景](#常见使用场景)
- [多个资源同时管理](#多个资源同时管理)
- [自定义上下文管理器](#自定义上下文管理器)
- [使用 contextlib 简化](#使用-contextlib-简化)
- [异常处理](#异常处理)
- [JavaScript 对比](#javascript-对比)

---

## 基本概念

`with` 是 Python 的**上下文管理器（Context Manager）**语法，用于自动管理资源的获取和释放。

**基本语法:**
```python
with resource as var:
    # 使用 var
    pass
# 退出缩进块后，资源自动释放
```

**代码中的使用示例 (main.py 第 137-138 行):**
```python
with open(file_name, "r") as file:
    return file.read()
```

---

## 为什么需要 with

### 不用 with 的问题

```python
# 传统写法 - 需要手动关闭文件
file = open("data.txt", "r")
try:
    content = file.read()
finally:
    file.close()  # 必须手动关闭，否则资源泄漏
```

**潜在问题:**
1. 忘记调用 `close()`
2. 异常发生时资源未释放
3. 代码冗长，容易出错

### 使用 with 的好处

```python
# with 写法 - 自动关闭
with open("data.txt", "r") as file:
    content = file.read()
# 退出缩进块后，文件自动关闭（即使发生异常）
```

**优点:**
- 代码更简洁
- 自动处理异常情况
- 保证资源正确释放

---

## with 的工作原理

`with` 语句基于两个魔术方法：

| 方法 | 说明 | 调用时机 |
|------|------|----------|
| `__enter__()` | 进入上下文 | 进入 with 块时 |
| `__exit__()` | 退出上下文 | 退出 with 块时（无论正常或异常） |

### 等价转换

```python
# with 语句
with resource as var:
    # 使用 var
    pass

# 等价于
var = resource.__enter__()
try:
    # 使用 var
    pass
finally:
    resource.__exit__()
```

### 简化版实现

```python
class FileManager:
    def __init__(self, filename, mode):
        self.filename = filename
        self.mode = mode
        self.file = None

    def __enter__(self):
        self.file = open(self.filename, self.mode)
        return self.file  # 返回值赋给 as 后面的变量

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.file.close()
        return False  # 不抑制异常


# 使用
with FileManager("data.txt", "r") as f:
    content = f.read()
```

---

## 常见使用场景

### 1. 文件操作

```python
# 读取文件
with open("file.txt", "r") as f:
    content = f.read()

# 写入文件
with open("file.txt", "w") as f:
    f.write("Hello World")

# 追加内容
with open("file.txt", "a") as f:
    f.write("\nNew line")
```

### 2. 数据库连接

```python
import sqlite3

with sqlite3.connect("database.db") as conn:
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users")
    rows = cursor.fetchall()
# 退出时自动提交或回滚事务
```

### 3. 锁机制

```python
import threading

lock = threading.Lock()

with lock:  # 自动获取锁
    # 临界区代码，线程安全
    shared_resource += 1
# 退出时自动释放锁
```

### 4. 网络请求

```python
import requests

with requests.Session() as session:
    response = session.get("https://api.example.com")
    data = response.json()
# 退出时自动关闭连接池
```

### 5. 计时器

```python
import time

class Timer:
    def __enter__(self):
        self.start = time.time()
        return self

    def __exit__(self, *args):
        self.end = time.time()
        print(f"耗时: {self.end - self.start:.2f} 秒")
        return False


with Timer():
    sum(range(1000000))
# 输出: 耗时: 0.05 秒
```

---

## 多个资源同时管理

### 基本写法

```python
# 同时打开多个文件（复制文件）
with open("source.txt", "r") as src, open("dest.txt", "w") as dst:
    dst.write(src.read())
```

### Python 3.10+ 换行写法

```python
# 使用括号换行，更易读
with (
    open("file1.txt") as f1,
    open("file2.txt") as f2,
    open("file3.txt") as f3,
):
    content = f1.read() + f2.read() + f3.read()
```

---

## 自定义上下文管理器

### 类实现方式

```python
class DatabaseTransaction:
    """数据库事务上下文管理器"""

    def __init__(self, connection):
        self.connection = connection

    def __enter__(self):
        self.cursor = self.connection.cursor()
        return self.cursor

    def __exit__(self, exc_type, exc_val, exc_tb):
        if exc_type is None:
            # 没有异常，提交事务
            self.connection.commit()
        else:
            # 有异常，回滚事务
            self.connection.rollback()
        self.cursor.close()
        return False


# 使用
with DatabaseTransaction(conn) as cursor:
    cursor.execute("INSERT INTO users VALUES (1, 'Alice')")
    cursor.execute("INSERT INTO users VALUES (2, 'Bob')")
# 自动提交或回滚
```

---

## 使用 contextlib 简化

`contextlib` 模块提供了简化上下文管理器的方式。

### @contextmanager 装饰器

```python
from contextlib import contextmanager

@contextmanager
def open_file(name, mode):
    """简化的文件上下文管理器"""
    f = open(name, mode)
    try:
        yield f  # yield 的值赋给 as 后面的变量
    finally:
        f.close()


# 使用
with open_file("data.txt", "r") as f:
    content = f.read()
```

### 计时器示例

```python
from contextlib import contextmanager

@contextmanager
def timer():
    """计时器上下文管理器"""
    import time
    start = time.time()
    yield  # 这里是 with 块代码执行的位置
    end = time.time()
    print(f"耗时: {end - start:.2f} 秒")


# 使用
with timer():
    sum(range(1000000))
# 输出: 耗时: 0.05 秒
```

### 临时改变状态

```python
from contextlib import contextmanager

@contextmanager
def change_dir(path):
    """临时切换目录"""
    import os
    old_dir = os.getcwd()
    os.chdir(path)
    try:
        yield
    finally:
        os.chdir(old_dir)  # 恢复原目录


# 使用
with change_dir("/tmp"):
    # 在 /tmp 目录下操作
    os.system("ls")
# 自动恢复原目录
```

---

## 异常处理

### `__exit__` 方法参数

```python
def __exit__(self, exc_type, exc_val, exc_tb):
    # exc_type: 异常类型 (如 ValueError)
    # exc_val: 异常值/消息
    # exc_tb: 异常堆栈 traceback 对象
    pass
```

### 抑制特定异常

```python
class SuppressValueError:
    """抑制 ValueError 的上下文管理器"""

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        if exc_type is ValueError:
            print(f"捕获并忽略 ValueError: {exc_val}")
            return True  # 返回 True 抑制异常
        return False  # 其他异常继续抛出


# 使用
with SuppressValueError():
    raise ValueError("这个异常会被忽略")
# 输出: 捕获并忽略 ValueError: 这个异常会被忽略
# 程序继续执行，不会崩溃
```

### 使用 contextlib.suppress

```python
from contextlib import suppress

# 简化版：忽略特定异常
with suppress(FileNotFoundError):
    os.remove("可能不存在的文件.txt")
# 文件不存在也不会报错
```

---

## JavaScript 对比

### Python

```python
# Python with 语句
with open("file.txt", "r") as f:
    content = f.read()
# 自动关闭
```

### JavaScript

```javascript
// JavaScript 没有完全等价的语法
const fs = require('fs');

// 方式1: 手动 try-finally
let file;
try {
    file = fs.openSync("file.txt", "r");
    const content = fs.readFileSync(file, 'utf8');
} finally {
    if (file !== undefined) {
        fs.closeSync(file);  // 必须手动关闭
    }
}

// 方式2: 使用回调/流（推荐）
fs.readFile("file.txt", "utf8", (err, data) => {
    // 自动处理
});
```

### JavaScript Stage 3 提案: using

```javascript
// JavaScript 新提案（类似 Python with）
{
    using file = await openFile("file.txt", "r");
    const content = await file.read();
}  // 自动调用 file[Symbol.dispose]()
```

---

## 总结

| 特性 | 说明 |
|------|------|
| **核心作用** | 自动管理资源，确保正确释放 |
| **工作原理** | `__enter__` 进入，`__exit__` 退出 |
| **典型用途** | 文件、数据库、锁、网络连接、事务 |
| **自定义方式** | 类实现或 `@contextmanager` 装饰器 |
| **异常处理** | `__exit__` 返回 `True` 可抑制异常 |

**核心思想:**

> `with` 确保**无论代码块如何退出**（正常结束、异常、return），资源都能被正确清理。

---

## 快速参考

```python
# 文件
with open("file.txt") as f:
    content = f.read()

# 多资源
with open("a.txt") as a, open("b.txt") as b:
    combined = a.read() + b.read()

# 自定义
@contextmanager
def my_context():
    # setup
    yield resource
    # cleanup

# 抑制异常
with suppress(ValueError):
    int("not a number")
```
