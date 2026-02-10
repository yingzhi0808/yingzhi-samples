import assert from "node:assert";
import { jsonStringify } from "./jsonStringify.js";

const items = [
  1,
  "a",
  NaN,
  Infinity,
  true,
  Symbol("a"),
  undefined,
  null,
  new Number(1),
  new String("a"),
  new Boolean(true),
  function foo() {},
  /abc/,
  new Date(),
];
const objectItems = items.map((item) => ({ a: item }));

[...items, ...objectItems, items].forEach((value) => {
  assert.equal(jsonStringify(value), JSON.stringify(value));
});

assert.throws(() => jsonStringify(1n), TypeError);
