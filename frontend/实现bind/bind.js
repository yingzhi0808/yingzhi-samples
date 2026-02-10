Function.prototype.myBind = function (thisArg, ...args1) {
  const fn = this;

  return function newFn(...args2) {
    if (this instanceof newFn) {
      return new fn(...args1, ...args2);
    }

    return fn.call(thisArg, ...args1, ...args2);
  };
};
