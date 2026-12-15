export const topics = [
  ["Погрешности", "Округление", "Усечение"],
  ["Корни уравнений", "Метод секущих"],
  ["Линейные системы", "Общий вариант"],
  [
    "Интегрирование",
    "Левые прямоугольники",
    "Правые прямоугольники",
    "Средние прямоугольники",
    "Трапеции",
    "Симпсон",
  ],
  [
    "Интерполяция и аппроксимация",
    "Лагранж",
    "Ньютон",
    "Линейная интерполяция",
    "Прямая",
    "Степенная функция",
  ],
  ["Задача Коши", "Эйлер", "Эйлер с пересчётом", "Рунге — Кутта 4"],
  ["Нелинейные системы", "Ньютон", "Простая итерация"],
  ["Системы ОДУ", "Эйлер", "Рунге — Кутта 4"],
  ["Краевая задача", "Конечные разности", "Пристрелка"],
];
export type P = number[];
const seq = (n: number, f: (i: number) => number) =>
  Array.from({ length: n }, (_, i) => f(i));
export const fmt = (v: number) =>
  v === 0
    ? "0"
    : Math.abs(v) < 0.0001
      ? v.toExponential(3).replace(".", ",")
      : v.toLocaleString("ru", { maximumFractionDigits: 8 });
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export function solve(t: number, m: number, n: number, data?: number[]) {
  let task = "",
    idea = "",
    label = "Число шагов",
    max = 20,
    min = 2,
    step = 1,
    axis = "x",
    legend = ["Ориентир", "Расчёт"],
    ref: P[] = [],
    line: P[] = [],
    dots: P[] = [],
    areas: P[][] = [],
    head = ["x", "y", "Расчёт"],
    rows: P[] = [],
    result = "",
    hint = "";
  const curve = (a: number, b: number, f: (x: number) => number) =>
    seq(161, (i) => a + ((b - a) * i) / 160).map((x) => [x, f(x)]);
  if (t === 0) {
    task = "Как точно можно записать √2?";
    idea =
      "Абсолютная ошибка — расстояние от приближения до √2. Делим это расстояние на √2 и получаем относительную ошибку.";
    label = "Знаков после запятой";
    min = 0;
    max = 8;
    axis = "знаки";
    legend = ["", "Абсолютная ошибка"];
    head = ["Знаки", "Приближение", "|Δ|", "Ошибка, %"];
    for (let i = 0; i <= n; i++) {
      let x = (m ? Math.floor : Math.round)(Math.SQRT2 * 10 ** i) / 10 ** i,
        e = Math.abs(x - Math.SQRT2);
      rows.push([i, x, e, (e / Math.SQRT2) * 100]);
      line.push([i, e]);
    }
    result = "√2 ≈ " + fmt(rows[n][1]) + "   ·   |Δ| = " + fmt(rows[n][2]);
    hint =
      "Выберите два знака, затем три. При усечении последняя сохранённая цифра никогда не увеличивается.";
  } else if (t === 1) {
    task = "x² − 2 = 0   ·   старт с 1 и 2";
    idea =
      "Соединяем две последние точки прямой. Её пересечение с осью x даёт следующее приближение. Оба конца секущей меняются.";
    min = 1;
    max = 6;
    label = "Номер секущей";
    let a = 1,
      b = 2,
      f = (x: number) => x * x - 2;
    ref = curve(0.95, 2.05, f);
    legend = ["x² − 2", "Секущая"];
    head = ["Шаг", "x", "f(x)"];
    for (let i = 1; i <= n; i++) {
      let c = b - (f(b) * (b - a)) / (f(b) - f(a));
      let pad = Math.max(0.000001, Math.abs(a - b) * 0.35),
        left = Math.min(a, b, c) - pad,
        right = Math.max(a, b, c) + pad;
      ref = curve(left, right, f);
      line = curve(left, right, (x) => f(a) + (x - a) * (b + a));
      dots = [
        [a, f(a)],
        [b, f(b)],
        [c, 0],
      ];
      rows.push([i, c, f(c)]);
      a = b;
      b = c;
    }
    result = "x ≈ " + fmt(b);
    hint =
      "Масштаб растёт при сближении точек. В таблице следите за f(x). Если значения функции на концах совпадают, делить на их разность нельзя.";
  } else if (t === 2) {
    task = "2x + 3y − z = 10,   2x + y + z = −2,   3x + y + z = 10";
    idea =
      "Вычитаем вторую строку из третьей и сразу получаем x = 12. Сумма первых двух строк даёт 4x + 4y = 8. Осталось восстановить z.";
    label = "Пробное значение z";
    min = -20;
    max = 0;
    axis = "строка";
    head = ["Строка", "Правая часть", "После подстановки", "Разность"];
    legend = ["Задано", "Получилось"];
    rows = [10, -2, 10].map((b, i) => [
      i + 1,
      b,
      [-6 - n, 14 + n, 26 + n][i],
      [-16 - n, 16 + n, 16 + n][i],
    ]);
    ref = rows.map((r) => r.slice(0, 2));
    line = rows.map((r) => [r[0], r[2]]);
    result = "x = 12,  y = −10,  z = " + n;
    hint =
      n === -16
        ? "Все три равенства выполнены."
        : "Двигайте z, пока все три разности не станут нулевыми.";
  } else if (t === 3) {
    task = "∫₁⁴ (2x + 2) / √(1 + x²) dx";
    label = "Число отрезков";
    max = 40;
    step = 2;
    idea = [
      "Берём высоту слева. Функция убывает, поэтому площадь завышена.",
      "Берём высоту справа. Прямоугольники помещаются под графиком.",
      "Берём высоту в середине каждого отрезка.",
      "Соединяем соседние точки прямой и берём среднее двух высот.",
      "Через три точки проводим параболу. Одна дуга заменяет два отрезка, веса высот равны 1, 4, 1.",
    ][m];
    let h = 3 / n,
      f = (x: number) => (2 * x + 2) / Math.hypot(1, x),
      F = (x: number) => 2 * (Math.hypot(1, x) + Math.asinh(x)),
      s = 0;
    ref = curve(1, 4, f);
    legend = ["f(x)", "Граница фигуры"];
    head = ["От", "До", "Площадь", "Сумма"];
    for (let i = 0; i < n; i += m === 4 ? 2 : 1) {
      let a = 1 + i * h,
        b = a + (m === 4 ? 2 : 1) * h,
        u = f(a),
        v = f(b),
        w = f((a + b) / 2),
        z = [u, v, w, (u + v) / 2, (u + 4 * w + v) / 6][m],
        piece = seq(17, (j) => j / 16).map((q) => [
          a + (b - a) * q,
          m === 4
            ? u * (1 - q) * (1 - 2 * q) +
              4 * w * q * (1 - q) +
              v * q * (2 * q - 1)
            : m === 3
              ? u + (v - u) * q
              : z,
        ]);
      areas.push([[a, 0], ...piece, [b, 0]]);
      line.push(...piece);
      s += z * (b - a);
      rows.push([a, b, z * (b - a), s]);
    }
    result =
      "Площадь ≈ " + fmt(s) + "   ·   |Δ| = " + fmt(Math.abs(s - F(4) + F(1)));
    hint =
      "По первообразной получаем 7,84446205. Удвойте число отрезков и сравните ошибки.";
  } else if (t === 4) {
    let X = seq(10, (i) => 5 * (i + 1)),
      Y = data ?? [
        20.15, 28.45, 35.86, 41.49, 47.09, 51.41, 56.17, 59.97, 64.08, 67.38,
      ],
      k = m < 3 ? 4 : 10;
    task =
      m < 3
        ? "Найдите значение между четырьмя измерениями"
        : "Какая кривая описывает десять измерений?";
    label = "Точка x";
    min = 5;
    max = k * 5;
    step = 0.5;
    dots = X.slice(0, k).map((x, i) => [x, Y[i]]);
    legend = ["Измерения", "Модель"];
    let c = Y.slice();
    for (let j = 1; j < k; j++)
      for (let i = k - 1; i >= j; i--)
        c[i] = (c[i] - c[i - 1]) / (X[i] - X[i - j]);
    let tr = (x: number) => (m === 4 ? Math.log(x) : x),
      A = X.map(tr),
      B = Y.map(tr),
      b =
        (10 * sum(A.map((x, i) => x * B[i])) - sum(A) * sum(B)) /
        (10 * sum(A.map((x) => x * x)) - sum(A) ** 2),
      a = (sum(B) - b * sum(A)) / 10;
    function f(x: number) {
      if (m === 0)
        return sum(
          dots.map(([u, v]) =>
            dots.reduce((p, [z]) => (z === u ? p : (p * (x - z)) / (u - z)), v),
          ),
        );
      if (m === 1) {
        let p = c[k - 1];
        for (let j = k - 2; j >= 0; j--) p = p * (x - X[j]) + c[j];
        return p;
      }
      if (m === 2) {
        let i = Math.min(2, Math.floor(x / 5) - 1);
        return Y[i] + ((x - X[i]) * (Y[i + 1] - Y[i])) / 5;
      }
      return m === 3 ? a + b * x : Math.exp(a) * x ** b;
    }
    idea = [
      "Каждый базисный полином равен единице в своём узле и нулю в остальных. Складываем их с весами yᵢ.",
      "Добавляем узлы через разделённые разности. Коэффициенты по порядку равны " +
        c.slice(0, k).map(fmt).join(" · "),
      "Соединяем соседей отрезком. Доля пути от левого узла задаёт долю изменения высоты.",
      "Минимизируем сумму квадратов вертикальных отклонений. y ≈ " +
        fmt(a) +
        (b < 0 ? " − " : " + ") +
        fmt(Math.abs(b)) +
        "x",
      "Строим прямую для ln y и ln x. Минимизируем квадраты ошибок в логарифмах. y ≈ " +
        fmt(Math.exp(a)) +
        " · x^" +
        fmt(b),
    ][m];
    line = curve(5, k * 5, f);
    rows = dots.map(([x, y]) => [x, y, f(x), y - f(x)]);
    head = ["x", "Данные", "Модель", "Разность"];
    ref = dots;
    dots = [[n, f(n)]];
    result = "y(" + fmt(n) + ") ≈ " + fmt(f(n));
    hint =
      m < 3
        ? "Сравните Лагранжа и Ньютона в одной точке. Формы разные, полином один."
        : "В таблице видна ошибка для каждого измерения. Оранжевые отрезки соединяют измерения с прогнозами.";
  } else if (t === 5) {
    task = "y′ = 0,9x + cos(y),   y(0,7) = 1,8";
    min = 11;
    step = 11;
    max = 55;
    idea = [
      "К значению y прибавляем шаг, умноженный на наклон в начале отрезка.",
      "Сначала делаем прогноз Эйлера, затем усредняем начальный наклон и наклон в конце прогноза.",
      "Считаем четыре наклона, два из них в середине шага. Их веса равны 1, 2, 2, 1.",
    ][m];
    function run(N: number, M: number) {
      let y = 1.8,
        h = 1.1 / N,
        f = (x: number, v: number) => 0.9 * x + Math.cos(v),
        p = [[0.7, y]];
      for (let i = 0; i < N; i++) {
        let x = 0.7 + h * i,
          a = f(x, y),
          b = f(x + h / 2, y + (h * a) / 2),
          c = f(x + h / 2, y + (h * b) / 2),
          d = f(x + h, y + h * c);
        y +=
          h *
          [a, (a + f(x + h, y + h * a)) / 2, (a + 2 * b + 2 * c + d) / 6][M];
        p.push([x + h, y]);
      }
      return p;
    }
    line = run(n, m);
    ref = run(n * 16, 2);
    legend = ["РК4 · мелкий шаг", "Ваш метод"];
    rows = line.map(([x, y], i) => [
      x,
      y,
      ref[16 * i][1],
      Math.abs(y - ref[16 * i][1]),
    ]);
    head = ["x", "y", "Ориентир", "Расхождение"];
    result = "h = " + fmt(1.1 / n) + "   ·   y(1,8) ≈ " + fmt(line[n][1]);
    hint =
      "При 11 шагах h = 0,1. При 22 шагах h = 0,05. Ориентир тоже вычислен приближённо.";
  } else if (t === 6) {
    task = "x² + y² = 1,   y = x²   ·   x > 0";
    idea = m
      ? "По старому y берём x = √(1 − y²), а y заменяем средним между y и x² со старым x."
      : "Решаем линейную систему для поправок. Строки Якобиана равны (2x, 2y) и (−2x, 1).";
    min = 1;
    max = 8;
    let x = 0.5,
      y = 0.3;
    ref = curve(0, 1, (u) => Math.sqrt(1 - u * u));
    line = curve(0, 1, (u) => u * u);
    legend = ["Окружность", "Парабола"];
    head = ["Шаг", "x", "y", "Макс. невязка"];
    for (let i = 0; i <= n; i++) {
      let a = x * x + y * y - 1,
        b = y - x * x;
      dots.push([x, y]);
      rows.push([i, x, y, Math.max(Math.abs(a), Math.abs(b))]);
      let dy = -(a + b) / (1 + 2 * y);
      [x, y] = m
        ? [Math.sqrt(1 - y * y), (y + x * x) / 2]
        : [x + (dy + b) / (2 * x), y + dy];
    }
    result = "(x, y) ≈ (" + dots[n].map(fmt).join(" ; ") + ")";
    hint = "Оранжевые точки показывают приближения к пересечению кривых.";
  } else if (t === 7) {
    task = "u′ = v,   v′ = −u,   u(0) = 1,   v(0) = 0";
    idea = m
      ? "Для обеих переменных используем четыре согласованных стадии одного шага."
      : "За шаг прибавляем hv к u и вычитаем hu из v. Обе правые части берём в начале шага.";
    min = 8;
    max = 80;
    step = 4;
    let u = 1,
      v = 0,
      h = (2 * Math.PI) / n;
    axis = "u";
    legend = ["Точная орбита", "Траектория"];
    head = ["t", "u", "v", "Радиус"];
    for (let i = 0; i <= n; i++) {
      line.push([u, v]);
      rows.push([h * i, u, v, Math.hypot(u, v)]);
      let a = m ? 1 - (h * h) / 2 + h ** 4 / 24 : 1,
        b = m ? h - h ** 3 / 6 : h;
      [u, v] = [a * u + b * v, a * v - b * u];
    }
    ref = seq(201, (i) => (i * Math.PI) / 100).map((t) => [
      Math.cos(t),
      -Math.sin(t),
    ]);
    result = "Радиус после оборота ≈ " + fmt(rows[n][3]);
    hint =
      "В точном решении радиус равен 1. Спираль показывает накопление ошибки.";
  } else {
    task = "y″ = −sin x,   y(0) = y(π) = 0";
    idea = m
      ? "Подбираем начальный наклон. Для этой линейной задачи поправка равна −y(π)/π. Интегрируем методом Эйлера."
      : "Заменяем y″ второй разностью. Решаем систему −yᵢ₋₁ + 2yᵢ − yᵢ₊₁ = h² sin(xᵢ) прогонкой.";
    let h = Math.PI / n,
      p = [0],
      q = [0],
      y = [0],
      v = 0;
    max = 50;
    for (let i = 1; i < n; i++) {
      p[i] = 1 / (2 - p[i - 1]);
      q[i] = (h * h * Math.sin(i * h) + q[i - 1]) * p[i];
    }
    if (m) {
      for (let i = 0; i < n; i++) {
        y.push(y[i] + h * v);
        v -= h * Math.sin(i * h);
      }
      y = y.map((z, i) => z - (i * y[n]) / n);
    } else {
      y[n] = 0;
      for (let i = n - 1; i > 0; i--) y[i] = p[i] * y[i + 1] + q[i];
    }
    ref = curve(0, Math.PI, Math.sin);
    line = y.map((z, i) => [i * h, z]);
    rows = line.map(([x, z]) => [x, z, Math.sin(x), Math.abs(z - Math.sin(x))]);
    head = ["x", "y", "sin x", "|Δ|"];
    legend = ["sin x", "Расчёт"];
    result =
      "Наибольшая ошибка в узлах ≈ " + fmt(Math.max(...rows.map((r) => r[3])));
    hint =
      "Оба конца закреплены. Увеличьте число отрезков и проверьте, как меняется ошибка внутри.";
  }
  return {
    custom: undefined as import("./custom").Meta | undefined,
    task,
    idea,
    label,
    max,
    min,
    step,
    axis,
    legend,
    ref,
    line,
    dots,
    areas,
    head,
    rows,
    result,
    hint,
  };
}
