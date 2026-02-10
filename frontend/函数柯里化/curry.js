function curry(func) {
  function curried(...args) {
    if (args.length >= func.length) {
      return func.apply(this, args);
    }

    return (...moreArgs) => curried(...args, ...moreArgs);
  }

  return curried;
}

function add(x, y, z) {
  return x + y + z;
}

const curriedAdd = curry(add);

console.log(curriedAdd(1, 2, 3)); // 输出: 6
