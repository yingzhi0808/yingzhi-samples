import objectCreate from "./objectCreate.js";

const o = objectCreate(
  { a: 1 },
  {
    p: {
      value: 42,
      writable: true,
      enumerable: true,
      configurable: true,
    },
  }
);
console.log(o);
