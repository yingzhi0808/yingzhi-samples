function throttle(func, wait) {
  let id;

  return function (...args) {
    if (!id) {
      func.apply(this, args);
      id = setTimeout(() => {
        clearTimeout(id);
      }, wait);
    }
  };
}
