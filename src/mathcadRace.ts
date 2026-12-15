import { worksheet, type Expr } from "./StepFile";
import { plotTemplates } from "./plotTemplates";
import { fields } from "./CustomEditor";
import { custom, letters, type Trace } from "./custom";
import { forClassic, forLab } from "./taskMethods";
import { solve, compileExpression } from "./core";
import { parse, num, evaluate, type Tree } from "./mathInput";
import type { MethodId } from "./types";
import type { Entry } from "./Shelf";
import {
  type compareTask,
  hints,
  labels,
  numberText as fmt,
  type Score,
} from "./race";
type Results = ReturnType<typeof compareTask>;
const ids = (n: number) => Array.from({ length: n }, (_, i) => i);
const plain = (n: number) => Number(n.toPrecision(15));
export async function makeRaceSheet(
  e: Entry,
  { rows, skipped, reference }: Results,
  component: number,
  exact?: number[],
) {
  const {
    doc,
    regions,
    region,
    finish,
    math,
    el,
    atom,
    op,
    add,
    mul,
    sub,
    div,
    reserve,
    page,
  } = await worksheet();
  const ns = regions.namespaceURI;
  const bins = doc.getElementsByTagNameNS("*", "binaryContent")[0];
  const { t, v } = e;
  // The Mathcad parser uses region order and vertical alignment for evaluation.
  // Keep the result to the right of, and just below, its definition.
  const metric = exact ? "Абсолютная погрешность" : labels[t];
  const errors = rows.map((r) =>
    exact
      ? Math.max(...r.value.map((x, j) => Math.abs(x - exact[j])))
      : r.metric,
  );
  const part =
    rows[0].value.length === 1
      ? "Ответ"
      : t === 7
        ? ["u", "v"][component]
        : t === 6
          ? ["x", "y"][component]
          : "x" + (component + 1);
  function text(s: string, heading = false) {
    for (const line of s.split("\n")) {
      const height =
        (heading ? 31 : 20) *
          Math.max(1, Math.ceil(line.length / (heading ? 43 : 68))) +
        6;
      const a = region(height),
        p = a.getElementsByTagNameNS("*", "p")[0];
      p.setAttribute("style", heading ? "Heading 2" : "Normal");
      p.textContent = line.replace(/ +/g, " ");
    }
  }
  function formula(name: string, value: Expr, h = 36) {
    math(name, value, h);
    const a = regions.lastElementChild!;
    a.setAttribute("align-y", String(Number(a.getAttribute("top")) + h / 2));
  }
  const matrix = (a: Expr[][]) => {
    const box = el(
      "matrix",
      ...a[0].flatMap((_, j) => a.map((r) => atom(r[j]))),
    );
    box.setAttribute("rows", String(a.length));
    box.setAttribute("cols", String(a[0].length));
    return box;
  };
  const at = (name: string, ...ix: Expr[]) =>
    el(
      "apply",
      el("indexer"),
      atom(name),
      ix.length === 1 ? atom(ix[0]) : el("sequence", ...ix.map(atom)),
    );
  const vector = (a: Expr[]) => matrix(a.map((x) => [x]));
  function table(name: string, data: Expr[][]) {
    formula(name, matrix(data), data.length * 20 + 26);
  }
  function alongside(value: Expr, left: number, h: number) {
    const current = regions.lastElementChild!;
    const duplicate = current.cloneNode(true) as Element;
    const id = regions.children.length + 1;
    duplicate.setAttribute("region-id", String(id));
    duplicate.setAttribute("z-order", String(id));
    duplicate.setAttribute("left", String(left));
    duplicate.setAttribute("align-x", String(left));
    duplicate.setAttribute("width", String(510 - left));
    duplicate.setAttribute("height", String(h));
    duplicate.setAttribute(
      "top",
      String(Number(current.getAttribute("top")) + 10),
    );
    duplicate.setAttribute(
      "align-y",
      String(Number(current.getAttribute("align-y")) + 8),
    );
    duplicate.firstElementChild!.replaceChildren(el("eval", atom(value)));
    regions.append(duplicate);
  }
  function block(name: string, heads: string[], data: number[][]) {
    if (!data.length) return;
    for (let j = 0; j < data[0].length; j += 5) {
      const title = heads.slice(j, j + 5).join("   ·   ");
      for (let i = 0; i < data.length; i += 20) {
        const a = data
          .slice(i, i + 20)
          .map((r) => r.slice(j, j + 5).map(plain));
        reserve(100 + 20 * a.length);
        text(
          title +
            (data.length > 20
              ? "   /   строки " + (i + 1) + "–" + (i + a.length)
              : ""),
        );
        table(name + (j ? "c" + j : "") + (i ? "r" + i : ""), a);
      }
    }
  }
  function plot(n: number) {
    const a = region(270),
      box = doc.createElementNS(ns, "plot"),
      item = doc.createElementNS(ns, "item");
    const id = String(bins.children.length + 1);
    item.setAttribute("item-id", id);
    item.setAttribute("content-encoding", "gzip");
    item.textContent = plotTemplates[n];
    bins.append(item);
    box.setAttribute("disable-calc", "false");
    box.setAttribute("item-idref", id);
    a.setAttribute("align-y", a.getAttribute("top")!);
    a.setAttribute("height", "225");
    a.replaceChildren(box);
  }
  function expression(tree: Tree, env: Record<string, Expr>): Expr {
    const k = tree.op;
    if (!tree.args.length)
      return env[k] ?? (k === "pi" ? Math.PI : k === "e" ? Math.E : Number(k));
    const args = tree.args.map((a) => expression(a, env));
    if (k === "neg") return sub(0, args[0]);
    const ops: Record<string, string> = {
      "+": "plus",
      "-": "minus",
      "*": "mult",
      "/": "div",
      "^": "pow",
      abs: "absval",
      log: "ln",
    };
    return op(ops[k] ?? k, ...args);
  }
  function detail(tr: Trace) {
    const env: Record<string, Expr> = {};
    text(
      tr.what +
        " · " +
        tr.names.map((s, i) => letters[i] + " — " + s).join(" · "),
    );
    tr.inputs.forEach((v, j) => {
      env[letters[j]] = letters[j];
      formula(letters[j], v, 29);
    });
    formula("Q", expression(tr.formula, env), 68);
    formula("", "Q");
  }
  text("Сравнение методов", true);
  text(e.name);
  text("Исходные данные", true);
  if (t === 2) {
    const input = forClassic(e, "gauss");
    text("Коэффициенты системы и правая часть A · x = b.");
    table("A", input.matrix);
    table(
      "B",
      input.rhs.map((x) => [x]),
    );
    if (e.input)
      text(
        "Начальный вектор · " +
          input.initial.map(fmt).join(" ; ") +
          "     Допуск · " +
          fmt(input.tolerance),
      );
  } else {
    for (const [key, label] of fields(t, Number(e.origin) || 0)) {
      text(
        (t === 1 && key === "n" ? "Предел итераций" : label.split(" · ")[0]) +
          "   " +
          (key === "n" && e.input ? e.input.maxIterations : v[key]),
      );
    }
    if (t === 1) {
      if (e.derivative) text("Производная f′(x) = " + e.derivative);
      if (e.phi) text("Итерационная функция φ(x) = " + e.phi);
    }
  }
  if (exact) text("Точный ответ · " + exact.map(fmt).join(" ; "));
  if (reference !== undefined) text("Численный ориентир · " + fmt(reference));
  text("Как читать лист", true);
  text(
    "За сводкой и графиками идут шаги каждого метода. Mathcad вычисляет формулы по данным таблиц. Для изменения исходной задачи повторите экспорт в приложении.",
  );
  text(
    exact
      ? "Погрешность считаем по введённому ответу. Для вектора используем наибольшее отклонение по компонентам."
      : hints[t],
  );
  page();
  text("Итоги по методам", true);
  rows.forEach((r, i) => {
    reserve(100);
    text(
      i +
        1 +
        ". " +
        r.name +
        "   ·   " +
        (r.iterations === undefined ? r.work : "Итераций " + r.iterations),
    );
    text(
      "Ответ   " +
        r.value.map(fmt).join(" ; ") +
        (errors[i] !== undefined
          ? "      " + metric + "   " + fmt(errors[i]!)
          : ""),
    );
    if (r.notice) text("Внимание · " + r.notice);
  });
  if (skipped.length) {
    text("Вне сравнения", true);
    skipped.forEach((x) => text(x.name + " · " + x.reason));
  }
  function overview(
    title: string,
    values: (number | undefined)[],
    caption: string,
  ) {
    const list = ids(values.length).filter((i) => values[i] !== undefined);
    if (!list.length) return;
    page();
    text(title, true);
    text(caption);
    text("X1 — номер метода в сводке. Y1 — соответствующее значение.");
    table(
      "X1",
      list.map((i) => [i + 1]),
    );
    table(
      "Y1",
      list.map((i) => [values[i]!]),
    );
    plot(0);
  }
  const points = rows.map((r) => r.value[component]);
  const base = points[0],
    spread = Math.max(...points) - Math.min(...points);
  if (spread > 0 && spread < Math.abs(base) * 0.0001) {
    const scale = Math.floor(Math.log10(spread));
    overview(
      "Различие ответов · " + part,
      points.map((x) => (x - base) / 10 ** scale),
      "Начало шкалы — ответ метода 1 (" +
        fmt(base) +
        "). Показана разность с ним в единицах 10^(" +
        scale +
        ").",
    );
  } else
    overview(
      part + " · сравнение",
      points,
      "Сверьте значения со сводкой выше.",
    );

  overview(metric, errors, "Чем ниже точка, тем меньше отклонение.");
  overview(
    "Итерации",
    rows.map((r) => r.iterations),
    "Прямые методы не требуют итераций. Стоимость одного шага различается.",
  );
  const hist = rows.filter((r) => r.history?.length);
  if (hist.length) {
    page();
    text("Сходимость по шагам", true);
    text(
      "X — номер шага. Y = log₁₀ невязки. Например, −6 означает 0,000001. Нулевые значения и значения меньше 10⁻¹⁶ показаны на уровне −16.",
    );
    const stacks = (names: string[]): Expr =>
      names.length === 1
        ? names[0]
        : op(
            "stack",
            stacks(names.slice(0, Math.floor(names.length / 2))),
            stacks(names.slice(Math.floor(names.length / 2))),
          );
    hist.forEach((r, i) => {
      const k = i + 1,
        series = r.history!,
        count = Math.ceil(series.length / 20);
      text("Y" + k + " · " + r.name);
      const names: string[] = [];
      for (let j = 0; j < count; j++) {
        const name = count === 1 ? "D" + k : "D" + k + "s" + (j + 1);
        names.push(name);
        table(
          name,
          series
            .slice(j * 20, j * 20 + 20)
            .map((a, l) => [
              j * 20 + l + 1,
              plain(Math.log10(Math.max(a, 1e-16))),
            ]),
        );
      }
      if (count > 1) {
        let list = names,
          round = 1;
        while (list.length > 1) {
          const next: string[] = [];
          for (let j = 0; j < list.length; j += 4) {
            const name = "W" + k + "p" + round + "s" + (j + 1);
            formula(name, stacks(list.slice(j, j + 4)), 46);
            next.push(name);
          }
          list = next;
          round++;
        }
        formula("D" + k, list[0]);
      }
      for (const axis of [0, 1])
        formula(
          (axis ? "Y" : "X") + k,
          op("submatrix", "D" + k, 0, series.length - 1, axis, axis),
        );
    });
    reserve(380 + hist.length * 34);
    text("Невязка на каждой итерации", true);
    hist.forEach((r, i) => text("Y" + (i + 1) + " · " + r.name));
    plot(hist.length);
  }

  function repeat(traces: Trace[]) {
    if (!traces.length) return;
    const tr = traces[0];
    text("Расчёт по строкам", true);
    text(
      "Столбцы P · " +
        tr.names.join(" · ") +
        ". В Q вычисляем действие для каждой строки P. Первая строка имеет индекс 0.",
    );
    const env = Object.fromEntries(
      tr.inputs.map((_, j) => [letters[j], letters[j]]),
    );
    const fn = el(
      "function",
      atom("stepQ"),
      el("boundVars", ...tr.inputs.map((_, j) => atom(letters[j]))),
    );
    formula("placeholder", expression(tr.formula, env), 82);
    const define = regions.lastElementChild!.getElementsByTagNameNS(
      "*",
      "define",
    )[0];
    define.replaceChild(fn, define.firstElementChild!);
    for (let start = 0; start < traces.length; start += 10) {
      const chunk = traces.slice(start, start + 10);
      if (chunk.some((q) => q.inputs.length !== tr.inputs.length)) continue;
      reserve(135 + chunk.length * 45);
      text(
        "Действия " +
          (start + 1) +
          "–" +
          (start + chunk.length) +
          " · " +
          tr.what,
      );
      table(
        "P",
        chunk.map((q) => q.inputs),
      );
      const checks = chunk.map((q, i) =>
        op("stepQ", ...q.inputs.map((_, j) => at("P", i, j))),
      );
      formula("Q", vector(checks), chunk.length * 24 + 26);
      alongside("Q", 290, chunk.length * 19 + 24);
      if (t === 3) {
        formula(
          "area",
          add(start ? "area" : 0, mul(chunk.length, op("mean", "Q"))),
          42,
        );
        formula("", "area");
      }
    }
  }
  function direct(r: Score) {
    const id = r.id as MethodId,
      u = forClassic(e, id),
      res = solve(id, u);
    if (t === 1) {
      const f = compileExpression(u.expression);
      text(
        "Точность · " +
          fmt(u.tolerance) +
          (id === "bisection" ? "" : "    Старт · " + fmt(u.x0)),
      );
      const traces: Trace[] = [];
      if (id === "bisection") {
        text(
          "Середину отрезка подставляем в функцию. Оставляем половину, на концах которой знаки различаются.",
        );
        block(
          "T",
          ["Шаг", "a", "b", "Середина", "f в середине"],
          res.steps.map((s) => [s.index, s.a!, s.b!, s.x!, s.fx!]),
        );
      } else {
        text(
          id === "fixed"
            ? "Следующее приближение получаем подстановкой предыдущего в φ."
            : id === "newton"
              ? "Из текущего x вычитаем отношение функции к её производной."
              : "Одна точка хорды остаётся на месте. Пересечение хорды с осью даёт новое x.",
        );
        block(
          "T",
          ["Шаг", "До", "После", "Невязка"],
          res.steps.map((s) => [s.index, s.previous!, s.x!, s.residual!]),
        );
      }
      for (const s of res.steps) {
        const x = s.previous ?? s.a!;
        const [inputs, names, formula]: [number[], string[], Tree] =
          id === "bisection"
            ? [
                [s.a!, s.b!],
                ["Левый конец", "Правый конец"],
                parse("(a+b)/2", letters),
              ]
            : id === "newton"
              ? [
                  [x, f(x), Number(s.values["Производная"])],
                  ["Точка", "f(x)", "Производная"],
                  parse("a-b/c", letters),
                ]
              : id === "chord"
                ? [
                    [x, f(x), u.fixedEnd, f(u.fixedEnd)],
                    ["Точка", "f(x)", "Конец", "f конца"],
                    parse("a-b*(c-a)/(d-b)", letters),
                  ]
                : [[x], ["Точка"], parse(u.phi, "x")];
        if (id === "fixed") {
          const replace = (tree: Tree): Tree => ({
            op: tree.op === "x" ? "a" : tree.op,
            args: tree.args.map(replace),
          });
          traces.push({
            inputs,
            names,
            formula: replace(formula),
            what: "Следующее x",
            value: s.x!,
          });
        } else
          traces.push({
            inputs,
            names,
            formula,
            what: "Следующее x",
            value: s.x!,
          });
      }
      if (!traces.length) text("Начальная точка уже является корнем.");
      else if (traces.length <= 500) repeat(traces);
      else {
        text("Проверка начального и последнего шага");
        detail(traces[0]);
        detail(traces.at(-1)!);
      }
      return;
    }
    const n = u.matrix.length;
    if (id === "jacobi" || id === "seidel") {
      text(
        id === "jacobi"
          ? "Все компоненты берём из предыдущей строки."
          : "Новые компоненты сразу используем в той же строке.",
      );
      block(
        "T",
        ["Шаг", ...ids(n).map((j) => "x" + (j + 1)), "Невязка"],
        [
          [
            0,
            ...u.initial,
            Math.max(
              ...u.matrix.map((a, i) =>
                Math.abs(
                  a.reduce((s, x, j) => s + x * u.initial[j], 0) - u.rhs[i],
                ),
              ),
            ),
          ],
          ...res.steps.map((s) => [s.index, ...s.vector!, s.residual!]),
        ],
      );
      text("Разбор первой итерации", true);
      table(
        "V",
        u.initial.map((x) => [x]),
      );
      u.matrix.forEach((a, i) => {
        let rhs: Expr = at("B", i);
        a.forEach((x, j) => {
          if (j !== i && x !== 0) {
            rhs = sub(
              rhs,
              mul(
                at("A", i, j),
                id === "seidel" && j < i ? "q" + (j + 1) : at("V", j),
              ),
            );
            if (j % 2 === 1) {
              formula("tmp", rhs, 44);
              rhs = "tmp";
            }
          }
        });
        formula("q" + (i + 1), div(rhs, at("A", i, i)), 58);
        formula("", "q" + (i + 1));
      });
      if (res.steps.length <= 100) {
        text("Повторение расчёта в матричной форме", true);
        text(
          "L содержит " +
            (id === "jacobi" ? "диагональ" : "нижнюю часть с диагональю") +
            " матрицы A. Решая систему с L, обновляем все компоненты вектора V. Каждая строка — одна итерация.",
        );
        table(
          "L",
          u.matrix.map((a, i) =>
            a.map((x, j) => (j === i || (id === "seidel" && j < i) ? x : 0)),
          ),
        );
        formula("R", sub("A", "L"));
        for (const step of res.steps)
          formula("V", op("lsolve", "L", sub("B", mul("R", "V"))));
        formula("", "V", n * 20 + 35);
      }
    } else {
      for (const s of res.steps) {
        reserve(115);
        text(s.index + ". " + s.title);
        text(s.explanation);
        if (s.matrix?.length) {
          const a = s.matrix.map((row, i) =>
            s.rhs ? [...row, s.rhs[i]] : row,
          );
          block(
            "M",
            a[0].map((_, i) =>
              s.rhs && i === a[0].length - 1 ? "b" : "Столбец " + (i + 1),
            ),
            a,
          );
        } else if (s.vector?.length)
          table(
            "V",
            s.vector.map((x) => [x]),
          );
      }
    }
    if (id === "inverse") {
      text("Умножаем обратную матрицу на правую часть.");
      formula("", mul(op("pow", "A", -1), "B"), n * 20 + 52);
    }
    if (id === "cramer") {
      text(
        "Делим определитель каждой матрицы с заменённым столбцом на определитель A.",
      );
      const det = (x: Expr) => el("apply", el("determinant"), atom(x));
      u.matrix.forEach((_, j) => {
        formula(
          "K",
          matrix(
            u.matrix.map((a, i) => a.map((x, l) => (l === j ? u.rhs[i] : x))),
          ),
          20 * n + 25,
        );
        formula("", div(det("K"), det("A")), 60);
      });
    }
    text("Проверка подстановкой", true);
    table(
      "V",
      r.value.map((x) => [x]),
    );
    formula("", sub(mul("A", "V"), "B"), n * 20 + 45);
  }
  for (const [i, r] of rows.entries()) {
    page();
    text(i + 1 + ". " + r.name, true);
    if (/^\d+$/.test(r.id)) {
      const m = +r.id,
        d = custom(t, m, forLab(e, m)),
        meta = d.custom!;
      text(d.task);
      text(d.idea);
      block("T", d.head, d.rows);
      if (t === 3) {
        text(
          (m === 4 ? "Одна дуга охватывает два отрезка. " : "") +
            "Последний столбец T — накопленный интеграл. В Mathcad area прибавляет число фигур в блоке, умноженное на средний вклад.",
        );
      }
      if (t === 6 && d.rows.length > 1) {
        const draft = forLab(e, m);
        if (!m) {
          text("Шаг Ньютона", true);
          text(
            "Из двух уравнений получаем систему J · Δ = −F. Столбцы J содержат производные по x и y. Их приближаем центральными разностями.",
          );
          const functions = [parse(draft.f, "xy"), parse(draft.g, "xy")];
          const jac = d.rows.slice(0, -1).map(([, x, y]) => {
            const h = 1e-6 * Math.max(1, Math.abs(x)),
              k = 1e-6 * Math.max(1, Math.abs(y));
            return functions.flatMap((fn) => [
              (evaluate(fn, { x: x + h, y }) - evaluate(fn, { x: x - h, y })) /
                (2 * h),
              (evaluate(fn, { x, y: y + k }) - evaluate(fn, { x, y: y - k })) /
                (2 * k),
            ]);
          });
          block("Jac", ["Fx", "Fy", "Gx", "Gy"], jac);
          text(
            "Первая поправка. Прибавьте обе компоненты к начальной точке и сравните с таблицей T.",
          );
          table("J", [jac[0].slice(0, 2), jac[0].slice(2)]);
          table(
            "R",
            meta.trace[0].inputs.map((x) => [-x]),
          );
          formula("", op("lsolve", "J", "R"), 72);
        } else {
          text(
            "Подставляем текущие x и y одновременно. В таблице — обе правые части для перехода к следующей строке.",
          );
          block(
            "Next",
            ["Шаг", "Новое x", "Новое y"],
            d.rows.slice(1).map((a) => a.slice(0, 3)),
          );
        }
      }
      if (t === 7) {
        text(
          "Сначала разбираем изменение u, затем v. Все приращения одной стадии берутся из одной и той же пары значений.",
        );
      }
      if (t === 4 && m >= 3) {
        text(
          "Сравниваем модель и измерения в узлах. Для прямой используем исходные пары, для степенной модели — их логарифмы.",
        );
        table(
          "Ux",
          d.rows.map((a) => [m === 3 ? a[0] : Math.log(a[0])]),
        );
        table(
          "Uy",
          d.rows.map((a) => [m === 3 ? a[1] : Math.log(a[1])]),
        );
        formula("slopeQ", op("slope", "Ux", "Uy"));
        formula("offsetQ", op("intercept", "Ux", "Uy"));
        formula(
          "",
          m === 3
            ? add("offsetQ", mul("slopeQ", num(v.at)))
            : mul(op("exp", "offsetQ"), op("pow", num(v.at), "slopeQ")),
          53,
        );
      }
      if (t === 8) {
        const n = num(v.n),
          h = (num(v.b) - num(v.a)) / n;
        const p = parse(v.p, "x"),
          f = parse(v.f, "x");
        const coeff = (i: number) => {
          const x = d.rows[i][0];
          return [evaluate(p, { x }), evaluate(f, { x })];
        };
        if (m) {
          text(
            "Пристрелка. Запускаем две пробные траектории с наклонами 0 и 1. По значениям на правом краю восстанавливаем нужный наклон.",
          );
          const path = (s: number) => {
            const y = [num(v.u)];
            for (let j = 0; j < n; j++) {
              const [a, b] = coeff(j);
              y.push(y[j] + h * s);
              s += h * (a * y[j] + b);
            }
            return y;
          };
          const a = path(0),
            b = path(1);
          block(
            "Trial",
            ["x", "Проба 0", "Проба 1"],
            d.rows.map(([x], j) => [x, a[j], b[j]]),
          );
          detail({
            what: "Начальный наклон",
            names: ["Правый край", "Проба 0", "Проба 1"],
            inputs: [num(v.w), a[n], b[n]],
            formula: parse("(a-b)/(c-b)", letters),
            value: 0,
          });
        } else {
          text(
            "Прямой ход прогонки. Затем читаем строки снизу вверх и находим y по формуле yᵢ = Pᵢ · yᵢ₊₁ + Qᵢ.",
          );
          const c = [[0, 0, num(v.u)]];
          for (let j = 1; j < n; j++) {
            const [a, b] = coeff(j),
              p = 1 / (2 + h * h * a - c[j - 1][1]);
            c.push([j, p, (c[j - 1][2] - h * h * b) * p]);
          }
          block("Sweep", ["Узел", "P", "Q"], c);
          detail({
            what: "Шаг обратного хода",
            names: ["P", "Следующее y", "Q"],
            inputs: [c[n - 1][1], num(v.w), c[n - 1][2]],
            formula: parse("a*b+c", letters),
            value: 0,
          });
        }
        text("Сравниваем значения в каждом узле с решением на мелкой сетке.");
      }
      const steps = meta.trace.slice(t === 5 || t === 7 ? 1 : 0);
      repeat(steps);
      if (t === 7) {
        const h = (num(v.b) - num(v.a)) / num(v.n),
          g = parse(v.g, "tuv");
        const other = steps.map((tr, j) => {
          const [time, u, w] = d.rows[j];
          const ks: number[] = [];
          for (let q = 0; q < tr.inputs.length - 1; q++) {
            const factor = q === 0 ? 0 : q === 3 ? 1 : 0.5;
            ks.push(
              h *
                evaluate(g, {
                  t: time + factor * h,
                  u: u + factor * tr.inputs[q],
                  v: w + (q ? factor * ks[q - 1] : 0),
                }),
            );
          }
          return {
            ...tr,
            inputs: [w, ...ks],
            what: "Новое v",
            value: d.rows[j + 1][2],
          };
        });
        repeat(other);
      }
    } else direct(r);
    reserve(130);
    text("Результат · " + r.value.map(fmt).join(" ; "));
    if (errors[i] !== undefined) text(metric + " · " + fmt(errors[i]!));
    if (r.notice) text(r.notice);
  }
  return finish();
}
export async function exportMathcad(
  e: Entry,
  data: Results,
  component: number,
  exact?: number[],
) {
  const xml = await makeRaceSheet(e, data, component, exact);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([xml], { type: "application/octet-stream" }),
  );
  a.download = "Сравнение — " + e.name.replace(/[\\/:*?"<>|]/g, "-") + ".xmcd";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
