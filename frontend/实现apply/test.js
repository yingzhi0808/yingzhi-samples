import "./apply.js";

function foo() {
  console.log(this.a);
}

const o = { a: 1 };

foo.myApply(o);
