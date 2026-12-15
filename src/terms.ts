import type { P } from "./course";
export function pieces(nodes: P[], x: number, method: number) {
  const left = Math.min(
    nodes.length - 2,
    Math.max(0, nodes.filter(([u]) => u <= x).length - 1),
  );
  const xs = nodes.map((r) => r[0]),
    coef = nodes.map((r) => r[1]);
  for (let k = 1; k < nodes.length; k++)
    for (let j = nodes.length - 1; j >= k; j--)
      coef[j] = (coef[j] - coef[j - 1]) / (xs[j] - xs[j - k]);
  let total = 0;
  return nodes.map(([a, b], j) => {
    const weight =
      method === 0
        ? xs.reduce((f, u) => (a === u ? f : (f * (x - u)) / (a - u)), 1)
        : method === 1
          ? xs.slice(0, j).reduce((f, u) => f * (x - u), 1)
          : j === left
            ? (xs[left + 1] - x) / (xs[left + 1] - xs[left])
            : j === left + 1
              ? (x - xs[left]) / (xs[left + 1] - xs[left])
              : 0;
    const value = method === 1 ? coef[j] : b;
    const term = value * weight;
    total += term;
    return { value, weight, term, total };
  });
}
