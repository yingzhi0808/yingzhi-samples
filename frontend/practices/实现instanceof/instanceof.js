export default function myInstanceof(obj, Constructor) {
  let proto = Object.getPrototypeOf(obj);

  while (proto) {
    if (proto === Constructor.prototype) {
      return true;
    }
    proto = Object.getPrototypeOf(proto);
  }

  return false;
}
