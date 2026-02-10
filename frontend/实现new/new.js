export default function myNew(Constructor, ...args) {
  const o = Object.create(Constructor.prototype);
  const result = Constructor.apply(o, args);

  if (
    (typeof result !== "object" && typeof result !== "function") ||
    result === null
  ) {
    return o;
  }
  return result;
}
