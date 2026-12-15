import { it, expect } from "vitest";
import { compareTask, exactValues } from "../src/race";
import { defaultDraft } from "../src/CustomEditor";
import { classicTask } from "../src/Shelf";
import { defaultInput } from "../src/components/MethodWorkspace";
const task = (t: number, v: Record<string, string> = {}) => ({
  id: "a",
  name: "Задача",
  origin: "0",
  t,
  v: { ...defaultDraft(t, 0), ...v },
});
for (const [t, n] of [2, 3, 5, 5, 5, 3, 1, 2, 2].entries())
  it("Сравнение · " + t, () => {
    const { rows } = compareTask(task(t));
    expect(rows.length).toBeGreaterThanOrEqual(n);
    for (const r of rows) {
      expect(r.value.every(Number.isFinite)).toBe(true);
      expect(r.metric).toBeGreaterThanOrEqual(0);
    }
  });
it("Единый ориентир и чётное разбиение", () => {
  const e = task(3, { f: "x^2", a: "0", b: "3", n: "7" });
  const { rows, reference } = compareTask(e);
  expect(reference).toBeCloseTo(9, 12);
  expect(rows[4].metric).toBeCloseTo(0, 12);
  expect(rows[0].value[0]).toBeLessThan(9);
  expect(rows[1].value[0]).toBeGreaterThan(9);
  expect(e.v.n).toBe("7");
});
it("Прямые методы не имеют числа итераций", () => {
  const { rows } = compareTask({
    ...task(2),
    ...classicTask("gauss", 2, defaultInput),
  });
  expect(rows).toHaveLength(6);
  expect(rows.find((r) => r.id === "gauss")!.iterations).toBeUndefined();
  expect(rows.find((r) => r.id === "seidel")!.iterations).toBeGreaterThan(0);
});
it("Одна неподходящая модель не мешает остальным", () => {
  const { rows, skipped } = compareTask(
    task(4, { xs: "-1 0 1", ys: "1 0 1", at: "0.5" }),
  );
  expect(rows).toHaveLength(4);
  expect(rows[0].value[0]).toBeCloseTo(0.25);
  expect(skipped).toHaveLength(1);
});
it("Введённые функции и история шагов", () => {
  const { rows } = compareTask({
    ...task(1, { n: "100" }),
    derivative: "2*x",
    phi: "(x+2)/(x+1)",
  });
  expect(rows).toHaveLength(5);
  for (const r of rows) {
    expect(r.history?.length).toBe(r.iterations);
    expect(r.value[0]).toBeCloseTo(Math.SQRT2, 5);
  }
});
it("Исчерпание лимита помечено", () => {
  const r = compareTask(task(1, { n: "2" })).rows.find(
    (r) => r.id === "bisection",
  )!;
  expect(r.iterations).toBe(2);
  expect(r.notice).toContain("Лимит");
});
it("Точный ответ допускает выражения и векторы", () => {
  expect(exactValues("sqrt(2); 0,5", 2)).toEqual([Math.SQRT2, 0.5]);
  expect(() => exactValues("1", 2)).toThrow();
});
