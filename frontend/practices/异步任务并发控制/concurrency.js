/* 异步任务并发控制 */

async function asyncPool(concurrency, asyncTasks) {
  const result = [];
  const executing = new Set();

  for (const task of asyncTasks) {
    const promise = task();
    result.push(promise);
    executing.add(promise);
    promise.finally(() => executing.delete(promise));

    if (executing.size >= concurrency) {
      await Promise.race(executing);
    }
  }

  return Promise.all(result);
}

/**
 * 异步迭代器版本，只要有异步任务完成就返回单个值，而不是等所有异步任务完成后再返回所有值
 */
async function* asyncPool2(concurrency, asyncTasks) {
  const executing = new Set();

  for (const task of asyncTasks) {
    const promise = task();
    executing.add(promise);
    promise.finally(() => executing.delete(promise));

    if (executing.size >= concurrency) {
      yield await Promise.race(executing);
    }
  }

  while (executing.size) {
    yield await Promise.race(executing);
  }
}

(async () => {
  for await (const res of asyncPool2(
    2,

    Array.from({ length: 10 }, (v, i) => i + 1).map(
      (i) => () =>
        fetch(`https://jsonplaceholder.typicode.com/todos/${i}`).then((res) =>
          res.json()
        )
    )
  )) {
    console.log(res);
  }
})();
