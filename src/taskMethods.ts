import { topics } from "./course";
import { methods } from "./content/methods";
import type { Entry } from "./Shelf";
import { defaultInput } from "./components/MethodWorkspace";
import { compileExpression } from "./core/expression";
import { clean, num } from "./mathInput";
import type { Draft } from "./custom";
export function choices(t: number) {
  const classic = methods
    .filter((m) =>
      t === 1 ? m.family === "scalar" : t === 2 && m.family === "linear",
    )
    .map((m) => ({ id: String(m.id), name: m.title }));
  return classic.concat(
    topics[t].slice(1).map((name, i) => ({
      id: String(i),
      name:
        t === 2
          ? "Проверка подстановкой"
          : t === 4 && i >= 3
            ? "МНК · " + name
            : name,
    })),
  );
}
const vector = (s: string) =>
  s
    .trim()
    .split(/[;\s]+/)
    .map(num);
export function forClassic(e: Entry, id: string) {
  const v = e.v;
  if (e.t === 2) {
    const matrix = v.matrix.trim().split(/\n/).map(vector);
    if (
      matrix.length < 2 ||
      matrix.length > 8 ||
      matrix.some((row) => row.length !== matrix.length)
    )
      throw Error("Для решения нужна квадратная матрица от 2 × 2 до 8 × 8.");
    if (
      id === "thomas" &&
      matrix.some((r, i) => r.some((x, j) => Math.abs(i - j) > 1 && x !== 0))
    )
      throw Error(
        "Для прогонки нужна трёхдиагональная матрица. Попробуйте метод Гаусса.",
      );
    return (
      e.input ?? {
        ...defaultInput,
        matrix,
        rhs: vector(v.rhs),
        initial: matrix.map(() => 0),
      }
    );
  }
  const expression =
    e.input?.expression ?? clean(v.f).replace(/\bln\b/g, "log");
  compileExpression(expression);
  const a = Math.min(num(v.a), num(v.b)),
    b = Math.max(num(v.a), num(v.b));
  if (a === b && ["bisection", "isolation", "chord"].includes(id))
    throw Error(
      "Сначала задайте границы отрезка в редакторе исходного метода.",
    );
  const base = e.input ?? {
    ...defaultInput,
    a,
    b,
    tolerance: num(v.eps),
    maxIterations: num(v.n),
    x0: b,
  };
  if (id === "newton" || id === "fixed")
    compileExpression((id === "newton" ? e.derivative : e.phi) ?? "");
  return {
    ...base,
    ...(id === "isolation" && /^bank-2-\d+-\d+$/.test(e.id)
      ? { a: expression.includes("log(") ? 0.01 : -10, b: 10, subdivisions: 200 }
      : {}),
    expression,
    derivative: e.derivative ?? "",
    phi: e.phi ?? "",
    ...(id !== e.origin && id === "chord" ? { x0: a, fixedEnd: b } : {}),
    ...(id !== e.origin && id === "newton" ? { x0: b } : {}),
  };
}
export function forLab(e: Entry, m: number): Draft {
  const v = { ...e.v };
  if (e.t === 6 && String(m) !== e.origin) {
    v.f = m ? "x-(" + v.f + ")" : "(" + v.f + ")-x";
    v.g = m ? "y-(" + v.g + ")" : "(" + v.g + ")-y";
  }
  if (e.t === 3 && m === 4 && num(v.n) % 2) v.n = String(num(v.n) + 1);
  return v;
}
