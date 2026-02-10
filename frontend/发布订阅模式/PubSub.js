class PubSub {
  constructor() {
    // 初始化一个空对象用于存储各个主题和对应的回调函数数组
    this.topics = {};
  }

  /** 订阅方法，接受主题名和回调函数作为参数 */
  subscribe(topic, callback) {
    // 如果主题不存在，则创建一个新的回调函数数组
    if (!this.topics[topic]) {
      this.topics[topic] = [];
    }

    // 将回调函数添加到该主题的订阅者列表中
    this.topics[topic].push(callback);

    // 返回一个取消订阅的方法
    return () => this.unsubscribe(topic, callback);
  }

  /** 取消订阅方法，接受主题名和要移除的回调函数作为参数 */
  unsubscribe(topic, callback) {
    // 如果主题存在且包含回调函数
    if (this.topics[topic] && this.topics[topic].includes(callback)) {
      // 从主题的订阅者列表中移除该回调函数
      const index = this.topics[topic].indexOf(callback);
      this.topics[topic].splice(index, 1);
    }
  }

  /** 发布消息方法，接受主题名和可选的消息数据作为参数 */
  publish(topic, data) {
    // 如果主题存在并有订阅者
    if (this.topics[topic]) {
      // 遍历并调用所有订阅者的回调函数，并将消息数据传入
      this.topics[topic].forEach((callback) => callback(data));
    }
  }
}

// 使用示例
const pubsub = new PubSub();

// 订阅 'news' 主题
const unsubscribe = pubsub.subscribe("news", (data) => {
  console.log(`Received news: ${data}`);
});

// 发布 'news' 主题的消息
pubsub.publish("news", "New product launched!");

// 取消订阅
unsubscribe();

// 再次发布 'news' 主题的消息，已取消订阅的回调函数不会收到消息
pubsub.publish("news", "Another update!");
