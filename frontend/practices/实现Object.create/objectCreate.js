export default function objectCreate(o, properties) {
  function Constructor() {}
  Constructor.prototype = o;

  const result = new Constructor();
  if (properties) {
    Object.defineProperties(result, properties);
  }
  return result;
}
