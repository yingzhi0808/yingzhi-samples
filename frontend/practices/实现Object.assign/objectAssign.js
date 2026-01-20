export default function objectAssign(target, ...sources) {
  if (target == null) {
    throw new TypeError("Cannot convert undefined or null to object");
  }

  const o = Object(target);
  sources.forEach((source) => {
    for (const key in source) {
      if (Object.hasOwnProperty.call(source, key)) {
        o[key] = source[key];
      }
    }
  });
  return o;
}
