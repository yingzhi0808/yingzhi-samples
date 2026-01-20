function isObject(value) {
  return Object.prototype.toString.call(value) === "[object Object]";
}

function isDate(value) {
  return Object.prototype.toString.call(value) === "[object Date]";
}

function isRegExp(value) {
  return Object.prototype.toString.call(value) === "[object RegExp]";
}

function isFunction(value) {
  return typeof value === "function";
}

function isMap(value) {
  return Object.prototype.toString.call(value) === "[object Map]";
}

function isSet(value) {
  return Object.prototype.toString.call(value) === "[object Set]";
}

function isArrayBuffer(value) {
  return Object.prototype.toString.call(value) === "[object ArrayBuffer]";
}

function isDataView(value) {
  return Object.prototype.toString.call(value) === "[object DataView]";
}

function isTypedArray(value) {
  const typedArrayConstructors = [
    Int8Array,
    Uint8Array,
    Uint8ClampedArray,
    Int16Array,
    Uint16Array,
    Int32Array,
    Uint32Array,
    Float32Array,
    Float64Array,
    BigInt64Array,
    BigUint64Array,
  ];

  return typedArrayConstructors.some(
    (constructor) => value instanceof constructor
  );
}

const cache = new WeakMap();
function cloneObject(value) {
  if (cache.has(value)) {
    return cache.get(value);
  }

  const result = {};
  cache.set(value, result);
  Object.keys(value).forEach((key) => {
    result[key] = cloneDeep(value[key]);
  });
  Object.getOwnPropertySymbols(value).forEach((key) => {
    result[key] = cloneDeep(value[key]);
  });
  return result;
}

function cloneDeep(value) {
  if (isObject(value)) {
    return cloneObject(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => cloneDeep(item));
  }

  if (isFunction(value)) {
    return value;
  }

  if (isDate(value)) {
    return new Date(value);
  }

  if (isRegExp(value)) {
    const result = new RegExp(value);
    result.lastIndex = value.lastIndex;
    return result;
  }

  if (isMap(value)) {
    return new Map(value);
  }

  if (isSet(value)) {
    return new Set(value);
  }

  if (isArrayBuffer(value)) {
    return value.slice();
  }

  if (isTypedArray(value)) {
    return new value.constructor(value);
  }

  if (isDataView(value)) {
    const buffer = value.buffer.slice();
    return new DataView(buffer, value.byteOffset, value.byteLength);
  }

  return value;
}

console.log(cloneDeep({ a: 1 }));
