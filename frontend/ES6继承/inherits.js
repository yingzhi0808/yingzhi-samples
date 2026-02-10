function Parent(name) {
  this.name = name;
}

function Child(name) {
  Parent.call(this, name);
}

Child.prototype = Object.create(Parent.prototype);
Object.setPrototypeOf(Child.prototype, Parent.prototype);
Child.prototype = new Parent();

Child.prototype.constructor = Child;

Object.setPrototypeOf(Child, Parent);
