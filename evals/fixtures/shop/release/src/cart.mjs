import { toNumber, toText } from "./util.mjs";

export function lineTotal(line) {
  return toNumber(line.price) * line.qty;
}

export function cartTotal(lines) {
  let sum = 0;
  for (const line of lines) {
    sum += lineTotal(line);
  }
  return toText(sum);
}
