import { solve, fmt, type P } from "./course";
import { pieces } from "./terms";
import { parse, render, evaluate, num, tex, type Tree } from "./mathInput";
export type Draft = Record<string, string>;
export type Trace = {
  inputs: number[];
  names: string[];
  formula: Tree;
  value: number;
  what: string;
};
export type Meta = {
  latex: string;
  source: string;
  trace: Trace[];
  explain: string[];
  samples: number[];
  refs: P[];
  fn?: (x: number) => number;
  segments?: P[][][];
  eq: string[];
  values: Draft;
};
const range = (n: number) => Array.from({ length: n }, (_, k) => k);
const safe = (v: number) => {
  if (!Number.isFinite(v) || Math.abs(v) > 1e100)
    throw Error(
      "Получено слишком большое значение. Проверьте функцию и параметры.",
    );
  return v;
};
const fail = (s: string): never => {
  throw Error(s);
};
const vec = (s: string) =>
  s
    .trim()
    .split(/[;\s]+/)
    .map((x) => safe(num(x)));
export const letters = "abcdfghjklmnopqrsuvwxyz";
export function custom(t: number, m: number, v: Draft, focus = -1) {
  const meta: Meta = {
    latex: "",
    source: "",
    trace: [],
    explain: [],
    samples: [],
    refs: [],
    eq: [],
    values: v,
  };
  const d = solve(t, m, [3, 2, -14, 10, 12.5, 11, 3, 16, 6][t]);
  d.custom = meta;
  d.rows = [];
  d.dots = [];
  d.areas = [];
  d.line = [];
  d.ref = [];
  d.hint = "";
  d.result = "";
  const val = (k: string) => safe(num(v[k]));
  const n = v.n ? val("n") : 0;
  if (
    v.n !== undefined &&
    (!Number.isInteger(n) ||
      n < (t === 0 ? 0 : t === 8 ? 2 : 1) ||
      n > (t === 0 ? 12 : t === 1 || t === 6 ? 100 : 500))
  )
    fail("Проверьте число шагов. Нужно целое число в указанном диапазоне.");
  const mesh = (a: number, b: number, count: number) => {
    if (!(b > a) || a + (b - a) / count === a)
      fail(
        "Правая граница должна быть больше левой. Проверьте масштаб отрезка.",
      );
    return range(count + 1).map((j) =>
      j === count ? b : a + ((b - a) * j) / count,
    );
  };
  const fn = (key: string, vars: string) => {
    const a = parse(v[key], vars);
    return (...xs: number[]) => {
      const env: Record<string, number> = {};
      vars.split("").forEach((s, j) => (env[s] = xs[j]));
      return safe(evaluate(a, env));
    };
  };
  const step = (
    what: string,
    names: string,
    inputs: P,
    expr: string,
    why: string,
  ) => {
    const formula = parse(expr, letters),
      env: Record<string, number> = {};
    inputs.forEach((v, j) => (env[letters[j]] = safe(v)));
    const value = safe(evaluate(formula, env));
    meta.trace.push({ inputs, formula, value, names: names.split("|"), what });
    meta.explain.push(why);
  };
  const show = (a: number) => tex(String(a), "");
  if (t === 0) {
    const a = val("number");
    if (!a) fail("Для относительной ошибки нужно ненулевое число.");
    meta.latex = "a=" + tex(v.number, "") + "\\approx " + show(a);
    d.task = "Число " + v.number;
    d.idea = m
      ? "Отбрасываем знаки справа, двигаясь к нулю."
      : "Округляем до ближайшего разряда. При равенстве округляем от нуля.";
    for (let j = 0; j <= n; j++) {
      const z =
          (Math.sign(a) *
            (m ? Math.trunc : Math.round)(Math.abs(a) * 10 ** j)) /
          10 ** j,
        e = Math.abs(a - z);
      d.rows.push([j, z, e, (e / Math.abs(a)) * 100]);
      d.line.push([j, e]);
      step(
        "Абсолютная ошибка",
        "Исходное число|Приближение",
        [a, z],
        "abs(a-b)",
        "Разность по модулю равна " +
          fmt(e) +
          ". Делим её на модуль исходного числа для относительной ошибки.",
      );
    }
    d.result =
      "Приближение " + fmt(d.rows[n][1]) + " · ошибка " + fmt(d.rows[n][2]);
  } else if (t === 1) {
    const f = fn("f", "x");
    let a = val("a"),
      b = val("b");
    const eps = val("eps");
    if (eps <= 0 || a === b)
      fail("Укажите разные стартовые точки и положительный допуск.");
    d.task = v.f + " = 0";
    meta.latex = tex(v.f) + "=0";
    for (let j = 0; j < n; j++) {
      let l = f(a),
        r = f(b);
      if (l === 0) {
        [a, b] = [b, a];
        [l, r] = [r, l];
      }
      if (r === 0) {
        d.rows.push([j + 1, b, r]);
        step(
          "Корень",
          "Точка",
          [b],
          "a",
          "Стартовая точка уже является корнем.",
        );
        d.dots = [
          [a, l],
          [b, r],
          [b, 0],
        ];
        d.ref = mesh(Math.min(a, b), Math.max(a, b), 120).map((x) => [x, f(x)]);
        d.line = [
          [a, l],
          [b, r],
        ];
        break;
      }
      if (l === r) {
        if (!j)
          fail("Равные значения функции. Выберите другие стартовые точки.");
        break;
      }
      const c = safe(b - (r * (b - a)) / (r - l)),
        z = f(c);
      d.rows.push([j + 1, c, z]);
      step(
        "Новый x",
        "Предыдущий x|Текущий x|f первой точки|f второй точки",
        [a, b, l, r],
        "b-d*(b-a)/(d-c)",
        "Пересечение секущей с осью даёт x ≈ " +
          fmt(c) +
          ". Подстановка даёт f(x) ≈ " +
          fmt(z) +
          ".",
      );
      if (focus < 0 || focus === j) {
        d.dots = [
          [a, l],
          [b, r],
          [c, 0],
        ];
        d.ref = mesh(Math.min(a, b, c), Math.max(a, b, c), 150).map((x) => [
          x,
          f(x),
        ]);
        d.line = [
          [a, l],
          [b, r],
          [c, 0],
        ].sort((p, q) => p[0] - q[0]);
      }
      if (Math.abs(z) <= eps || b === c) break;
      a = b;
      b = c;
    }
    const last = d.rows.at(-1)!;
    d.result =
      "x ≈ " +
      fmt(last[1]) +
      " · " +
      (Math.abs(last[2]) <= eps
        ? "Допуск по |f(x)| достигнут"
        : "Допуск по |f(x)| не достигнут");
  } else if (t === 2) {
    const A = v.matrix.trim().split(/\n/).map(vec),
      rhs = vec(v.rhs),
      q = vec(v.vector);
    if (
      !A.length ||
      A.length > 12 ||
      A.some((r) => r.length !== q.length) ||
      rhs.length !== A.length ||
      q.length > 12
    )
      fail(
        "Проверьте размеры A, b и x. Каждой строке нужен один элемент b, каждому столбцу — один элемент x. Максимум 12 × 12.",
      );
    d.task = "Проверка A·x = b";
    meta.latex = "A\\,x=b,\\qquad x=(" + q.map(show).join(";\\,") + ")^T";
    d.idea =
      "Умножаем каждую строку матрицы на вектор и сравниваем с соответствующим числом справа.";
    A.forEach((row, j) => {
      const products = row.map((a, k) => a * q[k]),
        z = products.reduce((a, b) => a + b, 0);
      meta.eq.push(
        row.map((a, k) => "(" + fmt(a) + ")·(" + fmt(q[k]) + ")").join(" + "),
      );
      d.rows.push([j + 1, rhs[j], z, z - rhs[j]]);
      step(
        "Разность",
        products
          .map((_, k) => "Член " + (k + 1))
          .concat("Справа")
          .join("|"),
        [...products, rhs[j]],
        products.map((_, k) => letters[k]).join("+") +
          "-" +
          letters[products.length],
        meta.eq[j] + " = " + fmt(z) + ". Вычитаем " + fmt(rhs[j]) + ".",
      );
    });
    d.line = d.rows.map((r) => [r[0], r[2]]);
    d.ref = d.rows.map((r) => r.slice(0, 2));
    d.result =
      "Максимальная невязка " +
      fmt(Math.max(...d.rows.map((r) => Math.abs(r[3]))));
  } else if (t === 3) {
    if (m === 4 && n % 2) fail("Для Симпсона укажите чётное число отрезков.");
    const a = val("a"),
      b = val("b"),
      f = fn("f", "x"),
      xs = mesh(a, b, n);
    meta.fn = f;
    meta.latex =
      "\\int\\limits_{" +
      tex(v.a, "") +
      "}^{" +
      tex(v.b, "") +
      "} " +
      tex(v.f) +
      "\\,\\mathrm{d}x";
    d.task = "Интеграл от " + v.a + " до " + v.b + " · " + v.f;
    d.idea =
      [
        "Высоту берём на левом краю.",
        "Высоту берём на правом краю.",
        "Используем высоту в середине.",
        "Берём среднее двух крайних высот.",
        "Через три точки проводим параболу. Одна дуга охватывает два отрезка.",
      ][m] + " Ниже оси x вклад отрицательный.";
    d.ref = mesh(a, b, Math.max(300, n * 2)).map((x) => [x, f(x)]);
    let total = 0,
      ref = 0;
    for (let j = 0; j < n; j += m === 4 ? 2 : 1) {
      const x = xs[j],
        y = xs[j + (m === 4 ? 2 : 1)],
        h = y - x,
        l = f(x),
        r = f(y),
        c = f((x + y) / 2),
        z = [l, r, c, (l + r) / 2, (l + 4 * c + r) / 6][m];
      const arc = range(17)
        .map((k) => k / 16)
        .map((p) => [
          x + h * p,
          m === 4
            ? l * (1 - p) * (1 - 2 * p) +
              4 * c * p * (1 - p) +
              r * p * (2 * p - 1)
            : m === 3
              ? l + (r - l) * p
              : z,
        ]);
      d.line.push(...arc);
      d.areas.push([[x, 0], ...arc, [y, 0]]);
      let s = 0;
      for (let k = 0; k < 64; k++) s += (f(x + ((k + 0.5) * h) / 64) * h) / 64;
      meta.samples.push(s);
      ref += s;
      total += h * z;
      d.rows.push([x, y, h * z, total]);
      step(
        "Вклад фигуры",
        "Ширина|Слева|В центре|Справа",
        [h, l, c, r],
        ["a*b", "a*d", "a*c", "a*(b+d)/2", "a*(b+4*c+d)/6"][m],
        "Ширина " +
          fmt(h) +
          " × расчётная высота " +
          fmt(z) +
          " ≈ " +
          fmt(h * z) +
          ". Накопленная сумма " +
          fmt(total) +
          ".",
      );
    }
    d.result =
      "Интеграл ≈ " +
      fmt(total) +
      " · расхождение " +
      fmt(Math.abs(total - ref));
    d.hint =
      "Ориентир — средние прямоугольники с 64 частями на фигуру. Проверьте непрерывность функции на всём отрезке.";
  } else if (t === 4) {
    const X = vec(v.xs),
      Y = vec(v.ys),
      at = val("at");
    if (
      X.length < 2 ||
      X.length > 30 ||
      X.length !== Y.length ||
      X.some((a, i) => i > 0 && a <= X[i - 1])
    )
      fail("Введите от 2 до 30 пар. Значения x должны строго возрастать.");
    if (m < 3 && (at < X[0] || at > X.at(-1)!))
      fail("Для интерполяции выберите точку внутри диапазона x.");
    if (m === 4 && [...X, ...Y, at].some((x) => x <= 0))
      fail("Для степенной модели нужны положительные значения x и y.");
    d.ref = X.map((a, j) => [a, Y[j]]);
    const tr = (x: number) => (m === 4 ? Math.log(x) : x),
      A = X.map(tr),
      B = Y.map(tr),
      avg = (x: number[]) => x.reduce((s, a) => s + a, 0) / x.length;
    const b =
        avg(A.map((x, j) => (x - avg(A)) * (B[j] - avg(B)))) /
        avg(A.map((x) => (x - avg(A)) ** 2)),
      a = avg(B) - b * avg(A);
    const f = (x: number) =>
      m < 3
        ? pieces(d.ref, x, m).at(-1)!.total
        : m === 3
          ? a + b * x
          : Math.exp(a) * x ** b;
    d.task = "По " + X.length + " точкам · x = " + v.at;
    meta.latex =
      m < 3
        ? "P(" + show(at) + ")\\approx " + show(f(at))
        : m === 3
          ? "y\\approx " +
            show(a) +
            (b < 0 ? "-" : "+") +
            show(Math.abs(b)) +
            "x"
          : "y\\approx " + show(Math.exp(a)) + "x^{" + show(b) + "}";
    d.idea = [
      "Вычисляем вес каждого узла и складываем взвешенные измерения.",
      "Добавляем слагаемые с коэффициентами разделённых разностей.",
      "Соединяем соседние измерения прямой.",
      "Выбираем прямую с минимальной суммой квадратов отклонений.",
      "Применяем линейную регрессию к логарифмам координат.",
    ][m];
    d.line = mesh(Math.min(X[0], at), Math.max(X.at(-1)!, at), 320)
      .concat(X)
      .sort((a, b) => a - b)
      .map((x) => [x, f(x)]);
    d.dots = [[at, f(at)]];
    const parts = pieces(d.ref, at, m);
    d.rows = X.map((x, i) => {
      const z = f(x),
        p = parts[i];
      if (m < 3)
        step(
          "Сумма сейчас",
          "Уже набрали|Коэффициент|Множитель",
          [i ? parts[i - 1].total : 0, p.value, p.weight],
          "a+b*c",
          "Вклад узла " + fmt(p.term) + ".",
        );
      else
        step(
          "Отклонение",
          "Измерение|Прогноз",
          [Y[i], z],
          "a-b",
          "Сравниваем измерение и модель.",
        );
      return [x, Y[i], z, Y[i] - z];
    });
    d.result = "y(" + fmt(at) + ") ≈ " + fmt(f(at));
  } else if (t === 5 || t === 7) {
    const a = val("a"),
      b = val("b"),
      single = t === 5,
      vars = single ? "xy" : "tuv",
      f = fn("f", vars),
      g = single ? () => 0 : fn("g", vars);
    mesh(a, b, n);
    d.task = single ? "y′ = " + v.f : "u′ = " + v.f + " ; v′ = " + v.g;
    meta.latex = single
      ? "y'=" + tex(v.f, vars) + ",\\quad y(" + show(a) + ")=" + show(val("y"))
      : "\\begin{cases}u'=" +
        tex(v.f, vars) +
        "\\\\v'=" +
        tex(v.g, vars) +
        "\\end{cases}";
    d.hint =
      "Ориентир — метод Рунге — Кутты с шагом в 8 раз меньше. Это тоже приближённый расчёт.";
    const run = (N: number, M: number) => {
      const h = (b - a) / N;
      let y = val("y"),
        z = single ? 0 : val("z");
      const out = [[a, y, z]];
      for (let j = 0; j < N; j++) {
        const x = a + j * h;
        const slope = (dt: number, u: number, w: number) => [
          h * f(x + dt, u, w),
          h * g(x + dt, u, w),
        ];
        const k = slope(0, y, z);
        let inc = k,
          stages = [k];
        if (M === 1) {
          const l = slope(h, y + k[0], z + k[1]);
          inc = k.map((u, j) => (u + l[j]) / 2);
          stages.push(l);
        }
        if (M === 2) {
          const l = slope(h / 2, y + k[0] / 2, z + k[1] / 2),
            p = slope(h / 2, y + l[0] / 2, z + l[1] / 2),
            q = slope(h, y + p[0], z + p[1]);
          inc = k.map((u, j) => (u + 2 * l[j] + 2 * p[j] + q[j]) / 6);
          stages.push(l, p, q);
        }
        if (N === n)
          step(
            single ? "Новое y" : "Новое u",
            ["Старт", ...stages.map((_, i) => "k" + (i + 1))].join("|"),
            [y, ...stages.map((k) => k[0])],
            ["a+b", "a+(b+c)/2", "a+(b+2*c+2*d+f)/6"][M],
            "Шаг " +
              fmt(h) +
              ". " +
              (single
                ? "Изменение y равно " + fmt(inc[0])
                : "Приращения u и v равны " +
                  fmt(inc[0]) +
                  " и " +
                  fmt(inc[1])) +
              ".",
          );
        y = safe(y + inc[0]);
        z = safe(z + inc[1]);
        out.push([a + (j + 1) * h, y, z]);
      }
      return out;
    };
    step(
      "Старт",
      "Начальное значение",
      [val("y")],
      "a",
      "Начальное условие задано в задаче.",
    );
    const out = run(n, single ? m : m * 2),
      ref = run(n * 8, 2),
      project = ([x, y, z]: P) => (single ? [x, y] : [y, z]);
    d.line = out.map(project);
    d.ref = ref.map(project);
    d.legend = ["Рунге — Кутта · мелкая сетка", "Ваш метод"];
    d.head = single
      ? ["x", "y", "Ориентир", "Расхождение"]
      : ["t", "u", "v", "Расхождение"];
    d.rows = out.map(([x, y, z], i) => {
      const [, u, w] = ref[i * 8];
      meta.refs.push([u, w]);
      return [x, y, single ? u : z, Math.hypot(y - u, z - w)];
    });
    d.result =
      "h = " +
      fmt((b - a) / n) +
      " · " +
      (single ? "y" : "u") +
      "(" +
      fmt(b) +
      ") ≈ " +
      fmt(out[n][1]) +
      (single ? "" : " · v ≈ " + fmt(out[n][2]));
    if (!single)
      d.idea = m
        ? "Считаем четыре пары приращений. В обеих координатах используем веса 1, 2, 2, 1."
        : "Обе производные вычисляем в начале шага. К каждой координате прибавляем её производную, умноженную на h.";
  } else if (t === 6) {
    const f = fn("f", "xy"),
      g = fn("g", "xy");
    const F = (x: number, y: number) => (m ? f(x, y) - x : f(x, y)),
      G = (x: number, y: number) => (m ? g(x, y) - y : g(x, y));
    let x = val("x"),
      y = val("y");
    d.task = m
      ? "x = " + v.f + " ; y = " + v.g
      : v.f + " = 0 ; " + v.g + " = 0";
    meta.latex =
      "\\begin{cases}" +
      (m ? "x=" : "") +
      tex(v.f, "xy") +
      (m ? "" : "=0") +
      "\\\\" +
      (m ? "y=" : "") +
      tex(v.g, "xy") +
      (m ? "" : "=0") +
      "\\end{cases}";
    const eps = val("eps");
    if (eps <= 0) fail("Допуск должен быть положительным.");
    for (let j = 0; j <= n; j++) {
      const a = F(x, y),
        b = G(x, y),
        res = Math.max(Math.abs(a), Math.abs(b));
      d.dots.push([x, y]);
      d.rows.push([j, x, y, res]);
      step(
        "Макс. невязка",
        "Первое равенство|Второе равенство",
        [a, b],
        "(abs(a)+abs(b)+abs(abs(a)-abs(b)))/2",
        "Расхождения по уравнениям равны " +
          fmt(a) +
          " и " +
          fmt(b) +
          ". Выбираем больший модуль.",
      );
      if (j === n || res <= eps) break;
      if (m) {
        [x, y] = [f(x, y), g(x, y)];
        continue;
      }
      const h = 1e-6 * Math.max(1, Math.abs(x)),
        k = 1e-6 * Math.max(1, Math.abs(y));
      const A = (F(x + h, y) - F(x - h, y)) / (2 * h),
        B = (F(x, y + k) - F(x, y - k)) / (2 * k),
        C = (G(x + h, y) - G(x - h, y)) / (2 * h),
        D = (G(x, y + k) - G(x, y - k)) / (2 * k),
        det = A * D - B * C;
      if (!det)
        fail(
          "Вырожденная матрица производных. Попробуйте другую начальную точку.",
        );
      x += (-a * D + b * B) / det;
      y += (-b * A + a * C) / det;
    }
    d.legend = ["Первое равенство", "Второе равенство"];
    d.idea = m
      ? "Обе правые части вычисляем в старой точке. Полученная пара становится новой точкой."
      : "Оцениваем производные симметричными разностями и решаем линейную систему для поправки.";
    const span =
      Math.max(0.5, ...d.dots.map(([a, b]) => Math.hypot(a - x, b - y))) * 1.3;
    const grid = range(55).map((i) => -span + (2 * span * i) / 54);
    meta.segments = [F, G].map((eq) => {
      const values = grid.map((a) =>
          grid.map((b) => {
            try {
              return eq(x + a, y + b);
            } catch {
              return NaN;
            }
          }),
        ),
        lines: P[][] = [];
      for (let a = 0; a < 54; a++)
        for (let b = 0; b < 54; b++) {
          let pts: P[] = [];
          const corners = [
            [a, b],
            [a + 1, b],
            [a + 1, b + 1],
            [a, b + 1],
          ];
          corners.forEach(([h, k], j) => {
            const [l, o] = corners[(j + 1) % 4],
              A = values[h][k],
              B = values[l][o];
            if (Number.isFinite(A + B) && A >= 0 !== B >= 0) {
              const q = A / (A - B);
              pts.push([
                x + grid[h] + q * (grid[l] - grid[h]),
                y + grid[k] + q * (grid[o] - grid[k]),
              ]);
            }
          });
          if (pts.length >= 2) lines.push(pts.slice(0, 2));
          if (pts.length === 4) lines.push(pts.slice(2));
        }
      return lines;
    });
    d.ref = [
      [x - span, y - span],
      [x + span, y + span],
    ];
    d.line = [];
    d.result =
      "(x, y) ≈ (" +
      fmt(x) +
      " ; " +
      fmt(y) +
      ") · " +
      (d.rows.at(-1)![3] <= eps ? "Допуск достигнут" : "Допуск не достигнут");
    d.hint =
      "Линии равенств построены по сетке. Вне области определения и на мелких участках возможны пропуски.";
  } else {
    const a = val("a"),
      b = val("b"),
      u = val("u"),
      w = val("w"),
      f = fn("f", "x"),
      p = fn("p", "x");
    d.task = "y″ = (" + v.p + ")·y + " + v.f;
    meta.latex =
      "y''=\\left(" +
      tex(v.p) +
      "\\right)y+\\left(" +
      tex(v.f) +
      "\\right),\\quad y(" +
      show(a) +
      ")=" +
      show(u) +
      ",\\; y(" +
      show(b) +
      ")=" +
      show(w);
    function run(N: number, shoot: boolean) {
      const grid = mesh(a, b, N),
        h = (b - a) / N;
      if (shoot) {
        function path(s: number) {
          const Y = [u];
          for (let j = 0; j < N; j++) {
            Y.push(Y[j] + s * h);
            s += h * (p(grid[j]) * Y[j] + f(grid[j]));
          }
          return Y;
        }
        const l = path(0),
          r = path(1),
          s = (w - l[N]) / (r[N] - l[N]);
        if (!Number.isFinite(s))
          fail("Не удалось подобрать наклон. Измените шаг или коэффициент.");
        return path(s);
      }
      let P = [0],
        Q = [u],
        Y = Array(N + 1).fill(0);
      Y[N] = w;
      for (let j = 1; j < N; j++) {
        P[j] = 1 / (2 + h * h * p(grid[j]) - P[j - 1]);
        Q[j] = (Q[j - 1] - h * h * f(grid[j])) * P[j];
      }
      for (let j = N - 1; j >= 0; j--) Y[j] = P[j] * Y[j + 1] + Q[j];
      return Y;
    }
    const Y = run(n, !!m),
      R = run(n * 8, false);
    d.ref = mesh(a, b, n * 8).map((x, i) => [x, R[i]]);
    d.line = mesh(a, b, n).map((x, i) => [x, Y[i]]);
    d.legend = ["Мелкая сетка", "Расчёт"];
    d.head = ["x", "y", "Ориентир", "Расхождение"];
    d.rows = d.line.map(([x, y], j) => {
      step(
        "Расхождение",
        "Расчёт|Ориентир",
        [y, R[j * 8]],
        "abs(a-b)",
        "Сравниваем с решением на сетке в восемь раз мельче.",
      );
      return [x, y, R[j * 8], Math.abs(y - R[j * 8])];
    });
    d.idea = m
      ? "Пробуем наклоны 0 и 1, по ним находим начальный наклон для правой границы. Шаги выполняем методом Эйлера."
      : "Заменяем вторую производную второй разностью и решаем систему методом прогонки.";
    d.result =
      "Максимальное расхождение с мелкой сеткой " +
      fmt(Math.max(...d.rows.map((r) => r[3])));
  }
  [d.rows, d.line, d.ref, d.dots, ...d.areas].forEach((arr) =>
    arr.forEach((p) => p.forEach(safe)),
  );
  meta.source = Object.entries(v)
    .map(([k, a]) => k + " = " + a)
    .join(" · ");
  return d;
}
