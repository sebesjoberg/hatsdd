import { parsePrice, formatPrice } from "./price.mjs";

export function lineTotal(line) {
  return parsePrice(line.price) * line.qty;
}

export function cartTotal(lines) {
  let sum = 0;
  for (const line of lines) {
    sum += lineTotal(line);
  }
  return formatPrice(sum);
}

export function cartSummary(lines) {
  const count = lines.reduce((n, line) => n + line.qty, 0);
  return `${count} items, total ${cartTotal(lines)}`;
}
