import "./call.js";

function foo() {
  console.log(this.a);
}

const o = { a: 1 };

foo.myCall(1);
