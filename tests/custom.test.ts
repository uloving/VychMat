import { it, expect } from "vitest";
import { custom } from "../src/custom";
import { fields } from "../src/CustomEditor";
for (const [t, count] of [2, 1, 1, 5, 5, 3, 2, 2, 2].entries())
  for (let m = 0; m < count; m++) {
    it("Своя задача " + t + " / " + m, () => {
      const d = custom(
        t,
        m,
        Object.fromEntries(fields(t, m).map(([k, , v]) => [k, v])),
      );
      expect(d.rows.length).toBeGreaterThan(0);
      expect(d.custom!.trace.length).toBe(d.rows.length);
      expect(d.custom!.trace.every((s) => Number.isFinite(s.value))).toBe(true);
    });
  }
const v = { f: "x^2", a: "0", b: "1", n: "4" };
it("Симпсон для квадрата", () =>
  expect(custom(3, 4, v).result).toContain("0,33333333"));
it("Чётность сетки", () =>
  expect(() => custom(3, 4, { ...v, n: "3" })).toThrow());
it("Корень вне области определения", () =>
  expect(() => custom(3, 0, { ...v, f: "sqrt(-x)" })).toThrow());
it("Совпадающие узлы", () =>
  expect(() => custom(4, 0, { xs: "1 1", ys: "1 2", at: "1" })).toThrow());
