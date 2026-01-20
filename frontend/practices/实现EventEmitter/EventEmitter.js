class EventEmitter {
  constructor() {
    // 初始化事件存储容器
    this.events = {};
  }

  /**
   * 注册事件监听器
   * @param {string} eventName - 事件名称
   * @param {Function} listener - 回调函数
   */
  on(eventName, listener) {
    if (!this.events[eventName]) {
      this.events[eventName] = [];
    }
    this.events[eventName].push(listener);
  }

  /**
   * 注册一次性事件监听器，在首次触发时执行后自动移除
   * @param {string} eventName - 事件名称
   * @param {Function} listener - 回调函数
   */
  once(eventName, listener) {
    const onceWrapper = (...args) => {
      this.off(eventName, onceWrapper);
      listener(...args);
    };
    this.on(eventName, onceWrapper);
  }

  /**
   * 移除指定事件的监听器
   * @param {string} eventName - 事件名称
   * @param {Function} [listener] - 要移除的回调函数，默认移除所有与该事件关联的监听器
   */
  off(eventName, listener = undefined) {
    const listeners = this.events[eventName];
    if (listeners) {
      if (listener) {
        listeners.splice(listeners.indexOf(listener), 1);
      } else {
        delete this.events[eventName];
      }
    }
  }

  /**
   * 触发事件并传递参数给监听器
   * @param {string} eventName - 事件名称
   * @param {...any} args - 参数列表
   */
  emit(eventName, ...args) {
    const listeners = this.events[eventName];
    if (listeners) {
      listeners.forEach((listener) => listener(...args));
    }
  }
}

// 使用示例
const emitter = new EventEmitter();

// 注册监听器
emitter.on("greeting", (name) => console.log(`Hello, ${name}!`));

// 触发事件
emitter.emit("greeting", "World"); // 输出: Hello, World!

// 注册一次性监听器
emitter.once("bye", () => console.log("Goodbye!"));
emitter.emit("bye"); // 输出: Goodbye!
emitter.emit("bye"); // 不会有输出，因为该监听器已被移除

// 移除特定监听器
const anotherGreetingListener = (name) => console.log(`Hi, ${name}!`);
emitter.on("greeting", anotherGreetingListener);
emitter.emit("greeting", "User"); // 输出: Hello, User! 和 Hi, User!
emitter.off("greeting", anotherGreetingListener);
emitter.emit("greeting", "User"); // 只输出: Hello, User!
