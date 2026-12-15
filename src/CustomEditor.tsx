import { useState } from "react";
import { Formula } from "./components/Formula";
import type { Draft } from "./custom";
import { tex } from "./mathInput";
type Field = [string, string, string];
export function fields(t: number, m: number): Field[] {
  const bounds: Field[] = [
    ["a", "Левая граница", "0"],
    ["b", "Правая граница", "1"],
  ];
  const steps: Field = ["n", "Число шагов · 1–500", "10"];
  const starts: Field[] = [
    ["x", "Начальное x", "0.5"],
    ["y", "Начальное y", "0.3"],
    ["eps", "Допуск", "0.000001"],
    ["n", "Максимум итераций · 1–100", "12"],
  ];
  switch (t) {
    case 0:
      return [
        ["number", "Число или выражение", "sqrt(2)"],
        ["n", "Знаков после запятой · 0–12", "4"],
      ];
    case 1:
      return [
        ["f", "Функция f(x)", "x^2-2"],
        ["a", "Первая точка", "1"],
        ["b", "Вторая точка", "2"],
        ...starts.slice(2),
      ];
    case 2:
      return [
        [
          "matrix",
          "Матрица A · каждое уравнение с новой строки",
          "2 3 -1\n2 1 1\n3 1 1",
        ],
        ["rhs", "Правая часть b", "10 -2 10"],
        ["vector", "Проверяемый вектор", "12 -10 -14"],
      ];
    case 3:
      return [
        ["f", "Подынтегральная функция f(x)", "(2*x+2)/sqrt(1+x^2)"],
        ["a", "Нижний предел", "1"],
        ["b", "Верхний предел", "4"],
        ["n", "Отрезков · 1–500" + (m === 4 ? " · чётное число" : ""), "10"],
      ];
    case 4:
      return [
        [
          "xs",
          "Узлы x по возрастанию",
          m < 3 ? "5 10 15 20" : "5 10 15 20 25 30 35 40 45 50",
        ],
        [
          "ys",
          "Значения y в том же порядке",
          m < 3
            ? "20.15 28.45 35.86 41.49"
            : "20.15 28.45 35.86 41.49 47.09 51.41 56.17 59.97 64.08 67.38",
        ],
        ["at", "Где найти значение y?", "12.5"],
      ];
    case 5:
      return [
        ["f", "Правая часть y′ = f(x, y)", "0.9*x+cos(y)"],
        ["a", "Начальное x", "0.7"],
        ["b", "Конечное x", "1.8"],
        ["y", "Начальное y", "1.8"],
        ["n", steps[1], "11"],
      ];
    case 6:
      return [
        m
          ? ["f", "Новое x = φ(x, y)", "sqrt(1-y^2)"]
          : ["f", "Левая часть F(x, y) = 0", "x^2+y^2-1"],
        m
          ? ["g", "Новое y = ψ(x, y)", "(y+x^2)/2"]
          : ["g", "Левая часть G(x, y) = 0", "y-x^2"],
        ...starts,
      ];
    case 7:
      return [
        ["f", "Правая часть u′(t, u, v)", "v"],
        ["g", "Правая часть v′(t, u, v)", "-u"],
        ["a", "Начальное t", "0"],
        ["b", "Конечное t", "2*pi"],
        ["y", "Начальное u", "1"],
        ["z", "Начальное v", "0"],
        ["n", steps[1], "16"],
      ];
    default:
      return [
        ["p", "Коэффициент p(x) при y", "0"],
        ["f", "Свободный член f(x)", "-sin(x)"],
        bounds[0],
        ["b", "Правая граница", "pi"],
        ["u", "Значение y слева", "0"],
        ["w", "Значение y справа", "0"],
        ["n", "Число отрезков · 2–500", "10"],
      ];
  }
}
export function defaultDraft(t: number, m: number) {
  return Object.fromEntries(fields(t, m).map(([k, , v]) => [k, v])) as Draft;
}
export function notation(t: number, v: Draft) {
  const a = (k: string) => tex(v[k], "");
  switch (t) {
    case 0:
      return "a=" + a("number");
    case 1:
      return tex(v.f) + "=0";
    case 3:
      return (
        "\\int\\limits_{" +
        a("a") +
        "}^{" +
        a("b") +
        "} " +
        tex(v.f) +
        "\\,\\mathrm{d}x"
      );
    case 5:
      return "y'=" + tex(v.f, "xy") + ",\\quad y(" + a("a") + ")=" + a("y");
    case 7:
      return (
        "\\begin{cases}u'=" +
        tex(v.f, "tuv") +
        "\\\\ v'=" +
        tex(v.g, "tuv") +
        "\\end{cases}"
      );
    case 8:
      return (
        "y''=\\left(" + tex(v.p) + "\\right)y+\\left(" + tex(v.f) + "\\right)"
      );
    default:
      return "";
  }
}
export function TaskMath({
  t,
  latex,
  task,
}: {
  t: number;
  latex?: string;
  task: string;
}) {
  const formula =
    latex ??
    [
      "a=\\sqrt{2}",
      "x^2-2=0",
      "\\begin{cases}2x+3y-z=10\\\\2x+y+z=-2\\\\3x+y+z=10\\end{cases}",
      "\\int\\limits_{1}^{4}\\frac{2x+2}{\\sqrt{1+x^2}}\\,\\mathrm{d}x",
      "",
      "y'=0{,}9x+\\cos y,\\qquad y(0{,}7)=1{,}8",
      "\\begin{cases}x^2+y^2=1\\\\ y=x^2\\end{cases}\\qquad x>0",
      "\\begin{cases}u'=v\\\\ v'=-u\\end{cases}\\quad u(0)=1,\\;v(0)=0",
      "y''=-\\sin x,\\qquad y(0)=y(\\pi)=0",
    ][t];
  return (
    <>
      {(!formula || (!latex && t === 0)) && <h2>{task}</h2>}
      {formula && (
        <div className="taskmath" aria-label={task}>
          <Formula block tex={formula} />
        </div>
      )}
    </>
  );
}
export function CustomEditor({
  t,
  m,
  initial,
  apply,
  cancel,
}: {
  t: number;
  m: number;
  initial?: Draft;
  apply: (v: Draft) => void;
  cancel: () => void;
}) {
  const [v, set] = useState(initial ?? defaultDraft(t, m)),
    [error, err] = useState("");
  let preview = "";
  try {
    preview = notation(t, v);
  } catch {}
  return (
    <form
      className="panel own"
      onSubmit={(e) => {
        e.preventDefault();
        try {
          apply(v);
        } catch (e) {
          err((e as Error).message);
        }
      }}
    >
      <h2>Своя задача</h2>
      <p>
        {t === 2 || t === 4
          ? "Разделяйте числа пробелами или точкой с запятой. Дробные числа можно писать через запятую."
          : (t === 8
              ? "Решаем y″ = p(x)·y + f(x) с заданными значениями на концах. "
              : "") +
            "Умножение записывайте через *. Для степени используйте ^, для корня — sqrt(...). Доступны sin, cos, tan, exp, ln, abs, pi и e."}
      </p>
      <div className="ownfields">
        {fields(t, m).map(([k, label]) => {
          const props = {
            name: k,
            value: v[k] ?? "",
            required: true,
            maxLength: ["matrix", "xs", "ys", "vector", "rhs"].includes(k)
              ? 2400
              : 240,
            onChange: (
              e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
            ) => {
              err("");
              set({ ...v, [k]: e.target.value });
            },
          };
          return (
            <label
              className={
                ["matrix", "xs", "ys", "f", "g"].includes(k) ? "wide" : ""
              }
              key={k}
            >
              {label}
              {k === "matrix" ? (
                <textarea {...props} rows={4} />
              ) : (
                <input {...props} />
              )}
            </label>
          );
        })}
      </div>
      {preview && (
        <div className="taskmath">
          <Formula block tex={preview} />
        </div>
      )}
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      <div className="choices">
        <button className="btn btn-primary" type="submit">
          Применить задачу
        </button>
        <button type="button" className="btn" onClick={cancel}>
          Отмена
        </button>
      </div>
    </form>
  );
}
