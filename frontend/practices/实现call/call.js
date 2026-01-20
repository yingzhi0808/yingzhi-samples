Function.prototype.myCall = function (thisArg, ...args) {
  let context;
  if (thisArg == null) {
    context = globalThis;
  } else {
    context = Object(thisArg);
  }

  const _fn = Symbol();
  context[_fn] = this;

  const result = context[_fn](...args);
  delete context[_fn];
  return result;
};
