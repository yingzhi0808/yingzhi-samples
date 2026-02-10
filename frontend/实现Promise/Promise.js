const resolvePromise = (promise2, x, resolve, reject) => {
  if (promise2 === x) {
    return reject(
      new TypeError("Chaining cycle detected for promise #<Promise>")
    );
  }

  let called;
  if ((typeof x === "object" && x !== null) || typeof x === "function") {
    try {
      const then = x.then;
      if (typeof then === "function") {
        then.call(
          x,
          (y) => {
            if (called) return;
            called = true;
            resolvePromise(promise2, y, resolve, reject);
          },
          (r) => {
            if (called) return;
            called = true;
            reject(r);
          }
        );
      } else {
        resolve(x);
      }
    } catch (e) {
      if (called) return;
      called = true;
      reject(e);
    }
  } else {
    resolve(x);
  }
};

export default class MyPromise {
  constructor(executor) {
    this.status = "pending";
    this.value = null;
    this.reason = null;
    this.onFulfilledCallbacks = [];
    this.onRejectedCallbacks = [];

    const resolve = (value) => {
      if (this === value) {
        return reject(
          new TypeError("Chaining cycle detected for promise #<Promise>")
        );
      }

      if (this.status === "pending") {
        let called;
        if (
          (typeof value === "object" && value !== null) ||
          typeof value === "function"
        ) {
          try {
            const then = value.then;
            if (typeof then === "function") {
              then.call(
                value,
                (y) => {
                  if (called) return;
                  called = true;
                  resolve(y);
                },
                (r) => {
                  if (called) return;
                  called = true;
                  reject(r);
                }
              );
            } else {
              this.status = "fulfilled";
              this.value = value;
              this.onFulfilledCallbacks.forEach((fn) => fn());
            }
          } catch (e) {
            if (called) return;
            called = true;
            reject(e);
          }
        } else {
          this.status = "fulfilled";
          this.value = value;
          this.onFulfilledCallbacks.forEach((fn) => fn());
        }
      }
    };

    const reject = (reason) => {
      if (this.status === "pending") {
        this.status = "rejected";
        this.reason = reason;
        this.onRejectedCallbacks.forEach((fn) => fn());
      }
    };

    try {
      executor(resolve, reject);
    } catch (error) {
      reject(error);
    }
  }

  then(onFulfilled, onRejected) {
    const promise2 = new MyPromise((resolve, reject) => {
      const handleFulfilled = () => {
        queueMicrotask(() => {
          if (typeof onFulfilled === "function") {
            try {
              const x = onFulfilled(this.value);
              resolvePromise(promise2, x, resolve, reject);
            } catch (error) {
              reject(error);
            }
          } else {
            resolve(this.value);
          }
        });
      };

      const handleRejected = () => {
        queueMicrotask(() => {
          if (typeof onRejected === "function") {
            try {
              const x = onRejected(this.reason);
              resolvePromise(promise2, x, resolve, reject);
            } catch (error) {
              reject(error);
            }
          } else {
            reject(this.reason);
          }
        });
      };

      if (this.status === "fulfilled") {
        handleFulfilled();
      } else if (this.status === "rejected") {
        handleRejected();
      } else if (this.status === "pending") {
        this.onFulfilledCallbacks.push(handleFulfilled);
        this.onRejectedCallbacks.push(handleRejected);
      }
    });

    return promise2;
  }

  catch(onRejected) {
    return this.then(null, onRejected);
  }

  finally(onFinally) {
    return this.then(
      (value) => {
        onFinally();
        return value;
      },
      (reason) => {
        onFinally();
        return reason;
      }
    );
  }

  static resolve(value) {
    if (value instanceof MyPromise) {
      return value;
    }

    return new MyPromise((resolve) => {
      resolve(value);
    });
  }

  static reject(reason) {
    return new MyPromise((resolve, reject) => {
      reject(reason);
    });
  }

  static all(values) {
    return new MyPromise((resolve, reject) => {
      if (values.length === 0) {
        return resolve([]);
      }

      let completed = 0;
      const result = [];

      for (let i = 0; i < values.length; i++) {
        const v = values[i];
        MyPromise.resolve(v).then(
          (value) => {
            result[i] = value;
            completed++;
            if (values.length === completed) {
              resolve(result);
            }
          },
          (reason) => reject(reason)
        );
      }
    });
  }

  static race(values) {
    return new MyPromise((resolve, reject) => {
      for (let i = 0; i < values.length; i++) {
        const v = values[i];
        MyPromise.resolve(v).then(
          (value) => resolve(value),
          (reason) => reject(reason)
        );
      }
    });
  }

  /** 串行执行 */
  static any(values) {
    return new MyPromise((resolve, reject) => {
      if (values.length === 0) {
        return reject(new AggregateError([], "All promises were rejected"));
      }

      let completed = 0;
      const result = [];

      for (let i = 0; i < values.length; i++) {
        const v = values[i];
        MyPromise.resolve(v).then(
          (value) => resolve(value),
          (reason) => {
            result[i] = reason;
            completed++;
            if (completed === values.length) {
              reject(new AggregateError(result, "All promises were rejected"));
            }
          }
        );
      }
    });
  }

  static allSettled(values) {
    return new MyPromise((resolve, reject) => {
      if (values.length === 0) {
        return resolve([]);
      }

      let completed = 0;
      const result = [];

      for (let i = 0; i < values.length; i++) {
        const v = values[i];
        MyPromise.resolve(v).then(
          (value) => {
            result[i] = { status: "fulfilled", value };
            completed++;
            if (completed === values.length) {
              resolve(result);
            }
          },
          (reason) => {
            result[i] = { status: "rejected", reason };
            completed++;
            if (completed === values.length) {
              resolve(result);
            }
          }
        );
      }
    });
  }

  static withResolvers() {
    let resolve, reject;
    const promise = new MyPromise((_resolve, _reject) => {
      resolve = _resolve;
      reject = _reject;
    });
    return { promise, resolve, reject };
  }
}
