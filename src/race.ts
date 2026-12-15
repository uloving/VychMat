import type { Entry } from "./Shelf";
import { choices, forClassic, forLab } from "./taskMethods";
import { custom } from "./custom";
import { solve } from "./core";
import { methods } from "./content/methods";
import { num } from "./mathInput";

export type Score = {
  id: string;
  name: string;
  value: number[];
  metric?: number;
  iterations?: number;
  work?: string;
  notice?: string;
  bound?: number;
  history?: number[];
};
export const numberText = (x: number) =>
  x === 0
    ? "0"
    : Math.abs(x) < 1e-5 || Math.abs(x) >= 1e9
      ? x.toExponential(5).replace(".", ",")
      : x.toLocaleString("ru", { maximumSignificantDigits: 11 });
export const labels = [
  "Абсолютная погрешность",
  "Невязка |f(x)|",
  "Максимальная невязка",
  "Расхождение с ориентиром",
  "Среднеквадратичное отклонение",
  "Расхождение на конце",
  "Максимальная невязка",
  "Расхождение на конце",
  "Максимальное расхождение",
];
export const hints = [
  "Сравниваем с исходным числом до округления. Чем меньше разница, тем ближе приближение.",
  "Подставляем найденный x в уравнение. Малое значение |f(x)| само по себе не гарантирует малую ошибку по x. Методы могут найти разные корни.",
  "Подставляем вектор в систему и берём наибольший модуль разности между левой и правой частями. Прямые методы не требуют итераций.",
  "Для всех методов ориентир один — формула Симпсона на 4096 отрезках. Это численное приближение. Если исходное число отрезков нечётное, для Симпсона добавляем один.",
  "Сравниваем отклонения от измерений в исходных узлах. Интерполяция проходит через узлы по построению. Это не доказывает точность прогноза между ними.",
  "Сравниваем конечное значение y с методом Рунге — Кутты 4-го порядка на сетке в 8 раз мельче.",
  "В обоих уравнениях вычисляем невязки и берём большую по модулю. При переводе F = G = 0 в итерации используем x − F и y − G. Сходимость не гарантирована.",
  "Сравниваем конечную пару (u, v) с методом Рунге — Кутты 4-го порядка на сетке в 8 раз мельче. Берём расстояние между точками.",
  "В ответе показано значение во внутреннем узле около середины. Расхождение считаем по всей сетке относительно конечных разностей с шагом в 8 раз меньше.",
];
export function compareTask(e: Entry) {
  const rows: Score[] = [],
    skipped: { name: string; reason: string }[] = [];
  const { t, v } = e;
  let reference: number | undefined;
  let tried = false;
  for (const { id, name } of choices(t)) {
    try {
      const method = methods.find((x) => x.id === id);
      const add = (s: Omit<Score, "name" | "id">) => {
        if (
          !s.value.every(Number.isFinite) ||
          (s.metric !== undefined && !Number.isFinite(s.metric))
        )
          throw Error("Получено нечисловое значение.");
        rows.push({ id, name, ...s });
      };
      if (method) {
        if (id === "isolation")
          throw Error(
            "Отделение отмечает интервалы с возможными корнями и не выдаёт единственного ответа.",
          );
        if (id === "newton" && !e.derivative)
          throw Error("Нужна производная f′(x). Введите её в карточке задачи.");
        if (id === "fixed" && !e.phi)
          throw Error(
            "Нужна функция итерации φ(x). Введите её в карточке задачи.",
          );
        const input = forClassic(e, id);
        const r = solve(method.id, input);
        if (r.solution === undefined || r.status === "failed")
          throw Error(r.message);
        const iter = t === 1 || id === "jacobi" || id === "seidel";
        add({
          value: [r.solution].flat(),
          metric: r.residual,
          bound: r.errorBound,
          iterations: iter ? r.steps.length : undefined,
          work: iter ? undefined : "Прямой метод",
          history: iter
            ? r.steps.map((s) => s.residual!).filter(Number.isFinite)
            : undefined,
          notice:
            r.status === "warning" || r.status === "maxIterations"
              ? r.message
              : undefined,
        });
        continue;
      }
      if (t === 2)
        throw Error(
          "Подстановка проверяет готовый вектор, но сама систему не решает.",
        );
      const draft = forLab(e, +id);
      const d = custom(t, +id, draft),
        data = d.rows,
        last = data.at(-1)!;
      const n = draft.n ? num(draft.n) : 0;
      if (t === 0)
        add({ value: [last[1]], metric: last[2], work: "Знаков · " + n });
      if (t === 1 || t === 6) {
        const initialRoot = t === 1 && d.custom?.trace[0].what === "Корень";
        const history = data.map((row) => Math.abs(row.at(-1)!)),
          metric = history.at(-1)!;
        add({
          value: last.slice(1, -1),
          metric,
          iterations: initialRoot ? 0 : last[0],
          history: initialRoot ? [] : t === 6 ? history.slice(1) : history,
          notice: metric > num(v.eps) ? "Допуск не достигнут" : undefined,
        });
      }
      if (t === 3) {
        if (!tried) {
          tried = true;
          try {
            const a = num(v.a),
              b = num(v.b),
              f = d.custom!.fn!,
              h = (b - a) / 4096;
            let sum = f(a) + f(b);
            for (let i = 1; i < 4096; i++)
              sum += (i % 2 ? 4 : 2) * f(a + i * h);
            const ref = (sum * h) / 3;
            if (Number.isFinite(ref)) reference = ref;
          } catch {}
        }
        add({
          value: [last[3]],
          metric:
            reference === undefined ? undefined : Math.abs(last[3] - reference),
          work: "Отрезков · " + n,
        });
      }
      if (t === 4)
        add({
          value: [d.dots[0][1]],
          metric: Math.hypot(...data.map((x) => x[3])) / Math.sqrt(data.length),
          work: "Узлов · " + data.length,
        });
      if (t === 5 || t === 7)
        add({
          value: last.slice(1, t === 5 ? 2 : 3),
          metric: last[3],
          work: "Шагов · " + n,
        });
      if (t === 8)
        add({
          value: [data[Math.floor(n / 2)][1]],
          metric: Math.max(...data.map((x) => x[3])),
          work: "Отрезков · " + n,
        });
    } catch (err) {
      skipped.push({ name, reason: (err as Error).message });
    }
  }
  return { rows, skipped, reference };
}
export function exactValues(text: string, size: number) {
  const result = text.split(";").map((s) => num(s.trim()));
  if (result.length !== size || !result.every(Number.isFinite))
    throw Error("Проверьте размер ответа");
  return result;
}
