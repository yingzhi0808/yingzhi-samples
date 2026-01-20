import MyPromise from "./Promise.js";

let p1 = new MyPromise((resolve, reject) => {
  setTimeout(() => {
    resolve("1");
  }, 2000);
});
let p2 = new MyPromise((resolve, reject) => {
  resolve("2");
});

MyPromise.all([p1, p2])
  .then((value) => console.log(value))
  .catch((err) => console.error(err));
