export default function compose(...funcs) {
  if (funcs.length === 0) {
    return (arg) => arg;
  }

  if (funcs.length === 1) {
    return funcs[0];
  }

  return funcs.reduce(
    (a, b) =>
      (...args) =>
        a(b(...args))
  );
}

const addOne = (n) => n + 1;
const multiplyByTwo = (n) => n * 2;
const subtractThree = (n) => n - 3;

const composedFunction = compose(subtractThree, multiplyByTwo, addOne);

console.log(composedFunction(5));
