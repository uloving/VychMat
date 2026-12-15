import type { SolverInput } from "../types";
export interface Preset {
  id: string;
  title: string;
  family: "scalar" | "linear";
  source: string;
  note: string;
  input: Partial<SolverInput>;
  chordStart?: number;
  expected?: number | number[];
}
export const presets: Preset[] = [
  ...[
    [-1.4, -1.3, -1.4, -1.3],
    [-0.5, -0.4, -0.5, -0.4],
    [0.3, 0.4, 0.4, 0.3],
  ].map(
    ([a, b, x0, chordStart], j): Preset => ({
      id: "guide-" + ["left", "middle", "right"][j],
      title:
        "Тема 2 · " + ["Первый корень", "Второй корень", "Третий корень"][j],
      family: "scalar",
      source: "Общий пример",
      note: "Уточняем один из трёх корней. Для касательных начинаем с конца, где f и f″ одного знака.",
      input: {
        expression: "x^4-4*x^3-8*x^2+1",
        derivative: "4*x^3-12*x^2-16*x",
        phi:
          j === 0
            ? "-((8*x^2-x^4-1)/4)^(1/3)"
            : (j === 1 ? "-" : "") + "sqrt((x^4-4*x^3+1)/8)",
        a,
        b,
        x0,
        fixedEnd: x0,
        subdivisions: 30,
      },
      chordStart,
      expected: [-1.38839673167663, -0.400378711893311, 0.329520197477606][j],
    }),
  ),

  {
    id: "practice-two-unknowns",
    title: "Два неизвестных",
    family: "linear",
    source: "Пример приложения",
    note: "2x₁ + x₂ = 4; x₁ + 3x₂ = 7. Небольшая система, на которой удобно вручную проверить каждую операцию со строками. Решение (1; 2). Подходит всем шести методам.",
    input: {
      matrix: [
        [2, 1],
        [1, 3],
      ],
      rhs: [4, 7],
      initial: [0, 0],
    },
    expected: [1, 2],
  },
  {
    id: "practice-cubic",
    title: "Кубическое уравнение",
    family: "scalar",
    source: "Пример приложения",
    note: "На [1;2] функция возрастает и меняет знак. Сравните сужение отрезка, касательные и хорды. Для простой итерации выбрано φ(x)=(x+2)^(1/3): она переводит [1;2] в себя и является сжатием на этом отрезке.",
    input: {
      expression: "x^3-x-2",
      derivative: "3*x^2-1",
      phi: "(x+2)^(1/3)",
      a: 1,
      b: 2,
      x0: 2,
      fixedEnd: 2,
    },
    chordStart: 1,
    expected: 1.5213797068045676,
  },

  {
    id: "cards-root",
    title: "Карточки · x² − 2",
    family: "scalar",
    source: "Учебные карточки, страницы 2–10",
    note: "Положительный корень √2. Для хорд закреплён правый конец, подвижный старт — левый.",
    input: {
      expression: "x^2-2",
      derivative: "2*x",
      phi: "(x+2)/(x+1)",
      a: 1,
      b: 2,
      x0: 2,
      fixedEnd: 2,
    },
    chordStart: 1,
    expected: Math.sqrt(2),
  },
  {
    id: "lab2-small",
    title: "ЛР2 · вариант 14 · малый корень",
    family: "scalar",
    source: "Дополнительный отчёт ЛР2, вариант 14",
    note: "Область определения x>0. На [0.1;0.2] функция убывает; φ(x)=exp(x²−2). Для хорд закреплён левый конец. Эталон приблизительный.",
    input: {
      expression: "x^2-log(x)-2",
      derivative: "2*x-1/x",
      phi: "exp(x^2-2)",
      a: 0.1,
      b: 0.2,
      x0: 0.1,
      fixedEnd: 0.1,
    },
    chordStart: 0.2,
    expected: 0.137934825565,
  },
  {
    id: "lab2-large",
    title: "ЛР2 · вариант 14 · большой корень",
    family: "scalar",
    source: "Дополнительный отчёт ЛР2, вариант 14",
    note: "Область определения x>0. На [1.5;1.6] функция возрастает; φ(x)=sqrt(log(x)+2). Число итераций может отличаться от отчёта из-за другого критерия остановки.",
    input: {
      expression: "x^2-log(x)-2",
      derivative: "2*x-1/x",
      phi: "sqrt(log(x)+2)",
      a: 1.5,
      b: 1.6,
      x0: 1.6,
      fixedEnd: 1.6,
    },
    chordStart: 1.5,
    expected: 1.564462259256,
  },
  {
    id: "lecture-exp",
    title: "Лекция · x² − exp(−x)",
    family: "scalar",
    source: "Лекция «ВычМат − 2», страница PDF 26",
    note: "Положительный корень на [0.5;1]. Отображение φ=exp(−x/2) выведено для приложения: оно сохраняет отрезок, |φ′|≤exp(−1/4)/2<1. Положительная ветвь не описывает всё исходное уравнение вне этой области.",
    input: {
      expression: "x^2-exp(-x)",
      derivative: "2*x+exp(-x)",
      phi: "exp(-x/2)",
      a: 0.5,
      b: 1,
      x0: 1,
      fixedEnd: 1,
    },
    chordStart: 0.5,
    expected: 0.7034674224983917,
  },
  {
    id: "lecture-power",
    title: "Лекция · 2ˣ − 5x − 3 · правый корень",
    family: "scalar",
    source: "Лекция «ВычМат − 2», страницы PDF 5–6",
    note: "Ищем правый корень на [4;5]. Отображение φ=log(5x+3)/log(2) выведено для приложения; образ внутри отрезка, |φ′|≤5/(23 log(2))<1. Левый корень требует другого интервала.",
    input: {
      expression: "2^x-5*x-3",
      derivative: "2^x*log(2)-5",
      phi: "log(5*x+3)/log(2)",
      a: 4,
      b: 5,
      x0: 5,
      fixedEnd: 5,
    },
    chordStart: 4,
    expected: 4.738311618743896,
  },
  {
    id: "cards-linear",
    title: "Карточки · система (1; 2; 3)",
    family: "linear",
    source: "Учебные карточки, страницы 12–24",
    note: "Трёхдиагональная матрица со строгим диагональным преобладанием. Подходит для сравнения всех шести методов.",
    input: {
      matrix: [
        [4, 1, 0],
        [1, 4, 1],
        [0, 1, 4],
      ],
      rhs: [6, 12, 14],
      initial: [0, 0, 0],
    },
    expected: [1, 2, 3],
  },
  {
    id: "lecture-dense",
    title: "Лекция · плотная система",
    family: "linear",
    source: "Лекция «ВычМат − 6», страница PDF 1, слайд 32",
    note: "В лекции показана схема единственного деления. Здесь используется Гаусс с выбором главного элемента, поэтому промежуточные строки могут отличаться. Обычная прогонка к плотной матрице неприменима.",
    input: {
      matrix: [
        [2, 1, 4],
        [3, 2, 1],
        [1, 3, 3],
      ],
      rhs: [16, 10, 16],
      initial: [0, 0, 0],
    },
    expected: [1, 2, 3],
  },
  {
    id: "lab3-14-a",
    title: "ЛР3 · вариант 14 · система A",
    family: "linear",
    source: "Дополнительный отчёт ЛР3, вариант 14",
    note: "Плотная система. Проверьте условия итерационных методов отдельно: строгого диагонального преобладания здесь нет. Это не доказывает расходимость.",
    input: {
      matrix: [
        [3.4, 1.3, -3.2],
        [4.1, 4.8, 3.7],
        [-2.4, 3.8, 3.8],
      ],
      rhs: [-14.6, -9.5, 7.9],
      initial: [0, 0, 0],
    },
    expected: [-2.5, -1, 1.5],
  },
  {
    id: "lab3-14-b",
    title: "ЛР3 · вариант 14 · система B",
    family: "linear",
    source: "Дополнительный отчёт ЛР3, вариант 14",
    note: "Трёхдиагональная система со строгим диагональным преобладанием. Применима прогонка; можно сопоставить Якоби и Зейделя.",
    input: {
      matrix: [
        [5.5, -0.6, 0],
        [-0.9, 6.7, -1.3],
        [0, -0.8, 4.3],
      ],
      rhs: [-15.25, 22.25, -12.75],
      initial: [0, 0, 0],
    },
    expected: [-2.5, 2.5, -2.5],
  },
  {
    id: "lab3-15-a",
    title: "ЛР3 · вариант 15 · система A",
    family: "linear",
    source: "Дополнительный отчёт ЛР3, вариант 15",
    note: "Плотная матрица со строгим диагональным преобладанием; прогонка не подходит из-за ненулевых дальних элементов.",
    input: {
      matrix: [
        [9, 1, 1],
        [2, 7, 1],
        [3, -2, 10],
      ],
      rhs: [53, -14, -43],
      initial: [0, 0, 0],
    },
    expected: [7, -3, -7],
  },
  {
    id: "lab3-15-b",
    title: "ЛР3 · вариант 15 · система B",
    family: "linear",
    source: "Дополнительный отчёт ЛР3, вариант 15",
    note: "Трёхдиагональная матрица. Проверьте знаки коэффициентов в формулах прогонки; все расчёты выполняются без промежуточного округления.",
    input: {
      matrix: [
        [6, -4, 0],
        [7, 15, 7],
        [0, -8, 9],
      ],
      rhs: [-22, -79, -2],
      initial: [0, 0, 0],
    },
    expected: [-5, -2, -2],
  },
  {
    id: "cards-sensitive",
    title: "Карточка 25 · чувствительная система",
    family: "linear",
    source: "Учебные карточки, страница 25",
    note: "Попробуйте изменить последнюю правую часть с 2.001 на 2.002 и сравните решения. Малая невязка не устраняет чувствительность исходной задачи.",
    input: {
      matrix: [
        [1, 1],
        [1, 1.001],
      ],
      rhs: [2, 2.001],
      initial: [0, 0],
    },
    expected: [1, 1],
  },
];

/** Human readable labels describe the task; provenance belongs in «О примере». */
export function expressionLabel(expression: string): string {
  return expression
    .replace(/\blog\b/g, "ln")
    .replace(/\bsqrt\(([^()]*)\)/g, "√($1)")
    .replace(/\^([0-9]+)(?![\d.])/g, (_, n: string) =>
      [...n].map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)]).join(""),
    )
    .replace(/\^x\b/g, "ˣ")
    .replace(/\*/g, "·")
    .replace(/\s*([+-])\s*/g, " $1 ")
    .replace(/-/g, "−")
    .trim();
}
export function presetLabel(p: Preset): string {
  if (p.id.startsWith("guide-"))
    return "x⁴ − 4x³ − 8x² + 1 = 0 · [" + p.input.a + " ; " + p.input.b + "]";
  if (p.family === "scalar") {
    const equation = expressionLabel(p.input.expression ?? "") + " = 0";
    const same =
      presets.filter(
        (q) =>
          q.family === "scalar" && q.input.expression === p.input.expression,
      ).length > 1;
    return (
      equation +
      (same
        ? ` · [${String(p.input.a).replace(".", ",")}; ${String(p.input.b).replace(".", ",")}]`
        : "")
    );
  }
  const row = p.input.matrix?.[0] ?? [];
  const subs = ["₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈"];
  const equation = row
    .map((v, j) =>
      v === 0
        ? ""
        : `${j > 0 && v > 0 ? "+ " : ""}${v === -1 ? "−" : v === 1 ? "" : String(v).replace("-", "−").replace(".", ",")}x${subs[j] ?? j + 1}`,
    )
    .filter(Boolean)
    .join(" ");
  return `${p.input.matrix?.length ?? 0}×${p.input.matrix?.length ?? 0} · ${equation} = ${String(p.input.rhs?.[0] ?? "").replace(".", ",")}; …`;
}
export function presetMatches(p: Preset, input: SolverInput): boolean {
  if (p.family === "linear")
    return (
      JSON.stringify(p.input.matrix) === JSON.stringify(input.matrix) &&
      JSON.stringify(p.input.rhs) === JSON.stringify(input.rhs)
    );
  const normalized = (s: string | undefined) => (s ?? "").replace(/\s/g, "");
  if (
    !(["expression", "derivative", "phi"] as const).every(
      (k) => normalized(p.input[k]) === normalized(input[k]),
    )
  )
    return false;
  const siblings = presets.filter(
    (q) => q.family === "scalar" && q.input.expression === p.input.expression,
  );
  return (
    siblings.length < 2 || (p.input.a === input.a && p.input.b === input.b)
  );
}

/** Presentation parser mirrors only the safe expression grammar; never executes JS. */
export function expressionTex(expression: string): string {
  const tokens =
    expression.match(
      /(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z]+|[^\s]/g,
    ) ?? [];
  let at = 0,
    depth = 0;
  type Display = { tex: string; precedence: number };
  const group = (n: Display, p: number) =>
    n.precedence < p ? `\\left(${n.tex}\\right)` : n.tex;
  function primary(): Display {
    if (++depth > 64) throw new Error("Глубокое выражение");
    const t = tokens[at++];
    let tex: string;
    if (t === "(") {
      const n = sum();
      if (tokens[at++] !== ")") throw new Error("Скобки");
      depth--;
      return { tex: `\\left(${n.tex}\\right)`, precedence: 5 };
    }
    if (["sin", "cos", "tan", "exp", "log", "sqrt", "abs"].includes(t)) {
      if (tokens[at++] !== "(") throw new Error("Скобки");
      const n = sum();
      if (tokens[at++] !== ")") throw new Error("Скобки");
      tex =
        t === "sqrt"
          ? `\\sqrt{${n.tex}}`
          : t === "abs"
            ? `\\left|${n.tex}\\right|`
            : t === "exp"
              ? `e^{${n.tex}}`
              : `\\${t === "log" ? "ln" : t}\\left(${n.tex}\\right)`;
    } else if (t === "pi") tex = "\\pi";
    else if (t === "x" || t === "e" || /^\d|^\.\d/.test(t ?? "")) tex = t;
    else throw new Error("Символ");
    depth--;
    return { tex, precedence: 5 };
  }
  function power(): Display {
    const a = primary();
    if (tokens[at] === "^") {
      at++;
      const b = unary();
      return { tex: `${group(a, 4)}^{${b.tex}}`, precedence: 4 };
    }
    return a;
  }
  function unary(): Display {
    if (tokens[at] === "+" || tokens[at] === "-") {
      if (++depth > 64) throw new Error("Глубокое выражение");
      const sign = tokens[at++],
        a = unary();
      depth--;
      return { tex: sign + group(a, 3), precedence: 3 };
    }
    return power();
  }
  function product(): Display {
    let a = unary();
    while (tokens[at] === "*" || tokens[at] === "/") {
      const op = tokens[at++],
        b = unary();
      a =
        op === "/"
          ? { tex: `\\frac{${a.tex}}{${b.tex}}`, precedence: 5 }
          : { tex: `${group(a, 2)}\\cdot ${group(b, 2)}`, precedence: 2 };
    }
    return a;
  }
  function sum(): Display {
    let a = product();
    while (tokens[at] === "+" || tokens[at] === "-") {
      const op = tokens[at++],
        b = product();
      a = {
        tex: `${a.tex}${op}${group(b, op === "-" ? 2 : 1)}`,
        precedence: 1,
      };
    }
    return a;
  }
  try {
    if (expression.length > 1000) throw new Error("Длина");
    const n = sum();
    if (at !== tokens.length) throw new Error("Остаток");
    return n.tex;
  } catch {
    return "\\text{Выражение задано в редакторе}";
  }
}
