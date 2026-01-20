import "./bind.js";

function add(a, b) {
  return a + b;
}

console.log(add.myBind(null, 1)(2));
