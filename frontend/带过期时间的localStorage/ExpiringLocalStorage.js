// 定义一个带过期时间的LocalStorage类
class ExpiringLocalStorage {
  // 存储键值对，并设置过期时间（单位：毫秒）
  setItem(key, value, expiration) {
    const now = Date.now();
    localStorage.setItem(
      key,
      JSON.stringify({ value, expiration: now + expiration })
    );
  }

  getItem(key) {
    const itemStr = localStorage.getItem(key);
    if (!itemStr) return null;

    const item = JSON.parse(itemStr);
    if (item.expiration > Date.now()) {
      return item.value;
    } else {
      this.removeItem(key);
      return null;
    }
  }

  // 删除指定键值对
  removeItem(key) {
    delete this.cache[key];
    localStorage.removeItem(key);
  }

  // 清空所有数据（这里未考虑过期逻辑，实际应用中可能需要遍历并删除过期项）
  clear() {
    this.cache = {};
    localStorage.clear();
  }
}

// 使用示例
const expiringLS = new ExpiringLocalStorage();
expiringLS.setItem("myKey", "myValue", 3600 * 1000); // 设置1小时后过期
console.log(expiringLS.getItem("myKey"));
