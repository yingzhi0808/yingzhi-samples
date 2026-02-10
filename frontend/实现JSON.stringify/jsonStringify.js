function toString(value) {
  return Object.prototype.toString.call(value);
}

export function jsonStringify(value) {
  if (
    value !== undefined &&
    value !== null &&
    typeof value.toJSON === "function"
  ) {
    return jsonStringify(value.toJSON());
  }

  if (typeof value === "bigint") {
    throw new TypeError("Do not know how to serialize a BigInt");
  }

  if (
    typeof value === "function" ||
    typeof value === "symbol" ||
    value === undefined
  ) {
    return undefined;
  }

  if (toString(value) === "[object String]") {
    return `"${String(value)}"`;
  }

  if (
    toString(value) === "[object Number]" ||
    toString(value) === "[object Boolean]"
  ) {
    const result = value.valueOf();
    if (Number.isNaN(result) || result === Infinity) {
      return "null";
    }
    return result.toString();
  }

  if (Array.isArray(value)) {
    return `[${value
      .map((item) => {
        const str = jsonStringify(item);
        return str === undefined ? "null" : str;
      })
      .join(",")}]`;
  }

  if (typeof value === "object" && value !== null) {
    let result = "{";
    Object.keys(value).forEach((key) => {
      const str = jsonStringify(value[key]);
      if (str === undefined) {
        return;
      }
      if (result !== "{") {
        result += ",";
      }
      result += `"${key}":${str}`;
    });
    return result + "}";
  }

  return String(value);
}
