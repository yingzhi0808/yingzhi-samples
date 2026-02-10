/* 异步任务并发控制 */

export async function asyncPoolAll<T>(
  concurrency: number,
  asyncTasks: (() => Promise<T>)[]
): Promise<T[]> {
  const result: Promise<T>[] = [];
  const executing = new Set<Promise<T>>();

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
export async function* asyncPoolStream<T>(
  concurrency: number,
  asyncTasks: (() => Promise<T>)[]
): AsyncGenerator<T, void, unknown> {
  const executing = new Set<Promise<T>>();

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