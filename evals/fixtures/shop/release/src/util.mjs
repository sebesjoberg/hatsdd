export function toNumber(text) {
  const cleaned = String(text).trim().replace(/[^0-9.,-]/g, "");
  return Number(cleaned.replace(/,/g, ""));
}

export function toText(value) {
  return value.toFixed(2);
}
