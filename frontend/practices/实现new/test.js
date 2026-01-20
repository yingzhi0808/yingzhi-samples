import myNew from "./new.js";

function Person(name) {
  this.name = name;
}

console.log(myNew(Person, "Tom"));
