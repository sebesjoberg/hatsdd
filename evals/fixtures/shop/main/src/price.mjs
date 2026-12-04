export function parsePrice(text) {
  const cleaned = String(text).trim().replace(/[^0-9.,-]/g, "");
  return Number(cleaned.replace(/,/g, ""));
}

export function formatPrice(value) {
  return value.toFixed(2);
}
