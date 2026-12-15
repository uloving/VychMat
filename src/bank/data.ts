import type { Entry } from "../Shelf";
import { defaultInput } from "../components/MethodWorkspace";
import { systems } from "./systems";
import { integrals } from "./integrals";
import { compileExpression } from "../core/expression";

export const sizes = [22, 20, 16, 19, 20, 16];
export const names = [
  "Графики, суммы и произведения",
  "Уравнения",
  "Линейные системы",
  "Интегралы",
  "Интерполяция и аппроксимация",
  "Дифференциальные уравнения",
];
const roots = [
  ["x^3-x-2", "3*x^2-1"],
  ["cos(x)-x", "-sin(x)-1"],
  ["x^3+2*x-5", "3*x^2+2"],
  ["exp(-x)-x", "-exp(-x)-1"],
  ["x^3-3*x+1", "3*x^2-3"],
  ["log(x)+x-2", "1/x+1"],
  ["x^3-3*x+1", "3*x^2-3"],
  ["exp(x)-3*x", "exp(x)-3"],
  ["x^4-3*x-1", "4*x^3-3"],
  ["exp(x)-3*x", "exp(x)-3"],
  ["x^3+x-1", "3*x^2+1"],
  ["x*exp(x)-2", "(x+1)*exp(x)"],
  ["x^3-3*x+1", "3*x^2-3"],
  ["x^2-log(x)-2", "2*x-1/x"],
  ["x^5-x-1", "5*x^4-1"],
  ["x^2-log(x)-2", "2*x-1/x"],
  ["x^4-x-1", "4*x^3-1"],
  ["sin(x)-0.5", "cos(x)"],
  ["x^3-2*x-5", "3*x^2-2"],
  ["log(x)+2*x-1", "1/x+2"],
];
export const samples: [string, number, number, number, number[]][] = [
  [
    "Влажность гранулята, % · время в минутах",
    5,
    5,
    27,
    [6.2, 4.58, 3.66, 3.1, 2.74, 2.49, 2.32, 2.18, 2.08],
  ],
  [
    "Прочность, МПа · доля наполнителя в процентах",
    2,
    2,
    9,
    [24.2, 26.8, 29.1, 31, 32.7, 34.1, 35.3, 36, 36.6, 36.9],
  ],
  [
    "Концентрация, мг/л · время в минутах",
    4,
    4,
    22,
    [10.1, 6.24, 4.73, 3.86, 3.29, 2.88, 2.62, 2.4],
  ],
  [
    "Примесь, мг/л · время в минутах",
    3,
    3,
    10,
    [8.8, 6.4, 4.9, 3.9, 3.2, 2.8, 2.5],
  ],
  [
    "Перепад давления, кПа · наработка в часах",
    1,
    1,
    7.5,
    [11.8, 13.1, 14.9, 17, 19.3, 21.9, 24.5, 27.6, 30.8, 34.1, 37.7],
  ],
  [
    "Набухание, % · выдержка в часах",
    1,
    1,
    4.5,
    [2.1, 3.7, 4.9, 5.8, 6.5, 7, 7.4, 7.7, 7.9, 8.1, 8.2, 8.3],
  ],
  [
    "Концентрация на выходе, мг/м³ · время в минутах",
    2,
    2,
    11,
    [18.1, 12.6, 9.7, 7.8, 6.6, 5.8, 5.2, 4.8, 4.5, 4.3],
  ],
  [
    "Вязкость, мПа·с · температура в °C",
    20,
    5,
    37,
    [82.5, 70.3, 60.4, 52.4, 45.9, 40.6, 36.1, 32.5],
  ],
  [
    "Примесь, г/л · номер цикла",
    1,
    1,
    4.5,
    [7.6, 5.3, 3.9, 3.05, 2.55, 2.17, 1.92, 1.73, 1.6],
  ],
  [
    "Массовая доля, % · время в минутах",
    5,
    5,
    32,
    [8.6, 9.3, 10.2, 11.4, 12.8, 14.5, 16.4, 18.7, 21.2, 24],
  ],
];
const ode = [
  [
    ["exp(x+y)", "0", "0.5", "0"],
    ["(sin(x)-y)*cos(x)", "0", "pi", "0"],
    ["v+cos(t)", "0", "pi", "1", "1-u", "-0.5"],
  ],
  [
    ["-2*x*y+x*exp(-x^2)", "0", "2", "1"],
    ["-y+cos(x)", "0", "pi", "1/2"],
    ["-1/v", "0", "2", "1", "1/u", "2"],
  ],
  [
    ["-y*tan(x)+1/cos(x)", "0", "pi/3", "1"],
    ["y/x+x*cos(x)", "1", "3", "sin(1)"],
    ["-2*u/t", "1", "3", "1", "v+(2+t)*u/t", "exp(-1)"],
  ],
  [
    ["-y/x+2*ln(x)+1", "1", "3", "1"],
    ["y+exp(x)/x", "1", "2", "0"],
    ["-5*u-v+exp(t)", "0", "2", "119/900", "u-3*v+exp(2*t)", "211/900"],
  ],
  [
    ["-y/x*ln(y/x)", "1", "2", "exp(2)"],
    ["-x/y", "0", "1", "2"],
    ["-v/t", "1", "3", "2", "-u/t", "0"],
  ],
  [
    ["2*x*y/(1+x^2)+1+x^2", "1", "3", "2"],
    ["y/(x*ln(x))+1/x", "e", "e^2", "1"],
    ["-v+cos(t)", "0", "pi", "1", "-u+sin(t)", "-1"],
  ],
  [
    ["exp(2*x)-exp(x)*y", "0", "2", "0"],
    ["-2*y+exp(3*x)", "0", "1", "6/5"],
    ["(v-1)/v", "0", "2", "-1", "1/(u-t)", "1"],
  ],
  [
    ["2*y/(1+x)+exp(x)*(1+x)^2", "0", "2", "1"],
    ["-1+y/x", "1", "3", "0"],
    ["v-5*cos(t)", "0", "pi", "1", "2*u+v", "4"],
  ],
];
export type Exercise = Entry & { caption: string; hint: string };
export function bankEntries(lab: number, no: number): Exercise[] {
  const i = no - 1,
    answer: Exercise[] = [];
  function add(
    caption: string,
    hint: string,
    t: number,
    origin: string,
    v: Entry["v"],
    extra: Partial<Entry> = {},
  ) {
    const id = "bank-" + lab + "-" + no + "-" + answer.length;
    answer.push({
      id,
      t,
      origin,
      v,
      caption,
      hint,
      name: "ЛР " + lab + " · Вариант " + no + " · " + caption,
      ...extra,
    });
  }
  if (lab === 2) {
    const [f, derivative] = roots[i],
      fn = compileExpression(f);
    const start = f.includes("log") ? 0.01 : -10;
    for (let k = -100; k < 100; k++) {
      const a = Math.max(start, k / 10),
        b = (k + 1) / 10;
      if (a >= b || fn(a) * fn(b) > 0) continue;
      const x0 = Math.abs(fn(a)) > Math.abs(fn(b)) ? a : b;
      add(
        "Корень на [" + a + " … " + b + "]",
        "На листе задан поиск от −10 до 10. Для уточнения выделен отрезок со сменой знака." +
          (start > 0 ? " Логарифм определён только при x > 0." : ""),
        1,
        "bisection",
        { f, a: String(a), b: String(b), n: "100", eps: "0.000001" },
        {
          derivative,
          input: {
            ...defaultInput,
            expression: f,
            derivative,
            a,
            b,
            x0,
            fixedEnd: x0 === a ? b : a,
            phi: "",
          },
        },
      );
    }
  }
  if (lab === 3)
    for (const j of [0, 1]) {
      const line = systems[i * 2 + j],
        matrix = [0, 4, 8].map((k) => line.slice(k, k + 3)),
        rhs = [line[3], line[7], line[11]];
      add(
        "Система " + (j ? "Б" : "А"),
        j
          ? "Прогонка, Якоби и Зейдель. Начните с нулевого вектора, допуск 0,001. Проверьте ответ подстановкой."
          : "Обратная матрица, Крамер и Гаусс. Если решение не единственно или система несовместна, исследуйте ранги.",
        2,
        j ? "thomas" : "gauss",
        {
          matrix: matrix.map((r) => r.join(" ")).join("\n"),
          rhs: rhs.join(" "),
          vector: "0 0 0",
        },
        {
          input: {
            ...defaultInput,
            matrix,
            rhs,
            initial: [0, 0, 0],
            tolerance: 0.001,
          },
        },
      );
    }
  if (lab === 4)
    for (const j of [0, 1]) {
      const [f, a, b, n] = integrals[i * 2 + j];
      add(
        "Интеграл " + (j + 1),
        "Число отрезков по условию — " +
          n +
          ". Сравните приближения на одной сетке.",
        3,
        "0",
        { f, a, b, n: String(n) },
      );
    }
  if (lab === 5) {
    const [name, start, h, at, y] = samples[i % 10];
    add(
      "Измерения",
      name +
        ". Найдите значение при x = " +
        at +
        " и сравните модели по сумме квадратов отклонений.",
      4,
      "2",
      {
        xs: y.map((_, j) => start + j * h).join(" "),
        ys: y.join(" "),
        at: String(at),
      },
    );
  }
  if (lab === 6)
    ode[i % 8].forEach(([f, a, b, y, g, z], j) => {
      const n = j === 2 ? "30" : !j && i % 8 === 0 ? "10" : "20";
      add(
        ["Эйлер и Рунге — Кутта", "Одно уравнение", "Система уравнений"][j],
        [
          "Сравните явный метод Эйлера и РК4 в правой границе отрезка.",
          "Проверьте решение методом РК4. В Mathcad используйте rkfixed.",
          "На листе x, y₁ и y₂ обозначены здесь как t, u и v. Сравните обе компоненты.",
        ][j] +
          " Число шагов — " +
          n +
          ".",
        g ? 7 : 5,
        ["0", "2", "1"][j],
        g ? { f, a, b, y, g, z, n } : { f, a, b, y, n },
      );
    });
  return answer;
}
export function findBank(id: string) {
  const [, lab, no, j] = id.split("-").map(Number);
  if (
    !id.startsWith("bank-") ||
    !sizes[lab - 1] ||
    !Number.isInteger(no) ||
    no < 1 ||
    no > sizes[lab - 1]
  )
    return;
  return bankEntries(lab, no)[j];
}
