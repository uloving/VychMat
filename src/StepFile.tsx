import { letters } from "./custom";
import type { Tree } from "./mathInput";
import type { SolverInput, SolverResult } from "./types";
import { compileExpression } from "./core/expression";
type Classic = {
  input: SolverInput;
  result: SolverResult;
  i: number;
  title: string;
};
import { useState } from "react";
import { fmt, topics } from "./course";
import type { Study } from "./StudyPlot";
export type Expr = string | number | Element;
export function address({ t, m, i, d }: Study) {
  if (d.custom)
    return {
      row: 5 + i,
      cell: 5,
      where: "E" + (5 + i),
      tip:
        d.custom.trace[i].what +
        ". В столбце E находится формула этого действия. Её исходные значения расположены справа, условие — на втором листе.",
    };

  const row = [5, 5, 6, 6, 6, 6, 5, 5, 5][t] + i;
  return {
    row,
    cell: [2, 4, 4, 7, 3, 2, 4, 4, 4][t],
    where:
      t === 4
        ? m < 2
          ? "B16"
          : m === 2
            ? "B12"
            : "C16"
        : ["B", "D", "D", "G", "C", "B", "D", "D", "D"][t] + row,
    tip: [
      "В A указано число знаков, в B — приближение, а в C — его абсолютная ошибка.",
      "В B и C стоят две предыдущие точки. D даёт пересечение секущей с осью.",
      "Меняйте z в F4. Все три разности должны стать нулевыми.",
      "В G стоит площадь фигуры. В H к ней прибавлена сумма предыдущих площадей.",
      m < 3
        ? "Столбец B содержит узлы. Для другого x измените B10 и посмотрите ответ под таблицей."
        : "В C вычислен прогноз, в D — разность между измерением и прогнозом. Измените B16 для нового прогноза.",
      i
        ? "Посмотрите G в строке выше. Результат шага становится следующим значением y."
        : "Это начальное значение. Первая вычисленная точка находится в B7.",
      "В B и C стоят координаты, в D — большая из двух невязок по модулю.",
      "Радиус в D равен корню из суммы квадратов двух координат.",
      "В D вычислена абсолютная разность между значением на сетке и точным решением.",
    ][t],
  };
}
export async function worksheet() {
  const response = await fetch("./examples/Tema-1.xmcd");
  if (!response.ok) throw Error("Не найден шаблон");
  const doc = new DOMParser().parseFromString(
    await response.text(),
    "application/xml",
  );
  const regions = doc.getElementsByTagNameNS("*", "regions")[0],
    template = regions.children[0].cloneNode(true) as Element;
  regions.replaceChildren();
  const mathNS = "http://schemas.mathsoft.com/math30";
  function el(tag: string, ...args: Element[]) {
    const node = doc.createElementNS(mathNS, "ml:" + tag);
    node.append(...args);
    return node;
  }
  function atom(a: Expr): Element {
    if (typeof a === "object") return a.cloneNode(true) as Element;
    if (typeof a === "number" && !Number.isFinite(a))
      throw Error("Недопустимое число");
    if (typeof a === "number" && a < 0) return el("apply", el("neg"), atom(-a));
    const n = el(typeof a === "number" ? "real" : "id");
    n.textContent = typeof a === "number" ? String(+a.toPrecision(15)) : a;
    return n;
  }
  function op(tag: string, ...args: Expr[]) {
    const ops = ["plus", "minus", "mult", "div", "pow", "absval", "sqrt"];
    const expr = args.map(atom).map((child) => {
      if (
        !["plus", "minus", "mult", "div", "pow"].includes(tag) ||
        child.localName !== "apply"
      )
        return child;
      const inner = child.firstElementChild?.localName;
      if (["neg", "plus", "minus", "pow", "mult", "div"].includes(inner ?? ""))
        return el("parens", child);
      return child;
    });
    return ops.includes(tag)
      ? el("apply", el(tag), ...expr)
      : el(
          "apply",
          atom(tag),
          ...(expr.length > 1 ? [el("sequence", ...expr)] : expr),
        );
  }
  const add = (a: Expr, b: Expr) => op("plus", a, b),
    sub = (a: Expr, b: Expr) => op("minus", a, b),
    mul = (a: Expr, b: Expr) => op("mult", a, b),
    div = (a: Expr, b: Expr) => op("div", a, b),
    sq = (a: Expr) => op("pow", a, 2);
  let top = 20;
  function reserve(height: number) {
    if ((top % 720) + height > 698) top = 720 * Math.ceil(top / 720) + 20;
  }
  function page() {
    if (top % 720 > 20) top = 720 * Math.ceil(top / 720) + 20;
  }
  function region(height: number) {
    if ((top % 720) + height > 698) top = 720 * Math.ceil(top / 720) + 20;
    const a = template.cloneNode(true) as Element;
    for (const [k, v] of Object.entries({
      "region-id": regions.children.length + 1,
      "z-order": regions.children.length + 1,
      top,
      "align-y": top + 12,
      height,
    }))
      a.setAttribute(k, String(v));
    regions.append(a);
    top += height + 9;
    return a;
  }
  function note(text: string) {
    const p = region(25).getElementsByTagNameNS("*", "p")[0];
    p.textContent = text;
    p.setAttribute(
      "style",
      regions.children.length === 1 ? "Heading 2" : "Normal",
    );
  }
  function math(name: string, value: Expr, h = 31) {
    const a = region(h),
      box = doc.createElementNS(regions.namespaceURI, "math");
    box.setAttribute("optimize", "false");
    box.setAttribute("disable-calc", "false");
    box.append(
      name ? el("define", atom(name), atom(value)) : el("eval", atom(value)),
    );
    a.replaceChildren(box);
  }
  const finish = () =>
    '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n' +
    new XMLSerializer().serializeToString(doc.documentElement);
  return {
    math,
    op,
    el,
    atom,
    region,
    doc,
    regions,
    finish,
    note,
    reserve,
    page,
    add,
    sub,
    mul,
    div,
    sq,
  };
}
export async function makeStep(props: Study | Classic) {
  const { math, op, el, atom, finish, note, add, sub, mul, div, sq } =
    await worksheet();
  const { i } = props;
  if ("d" in props && props.d.custom) {
    const tr = props.d.custom.trace[i];
    note(topics[props.t][props.m + 1] + " · строка " + (i + 1));
    note("Своя задача. Проверка шага из Excel, ячейка E" + (5 + i) + ".");
    note(props.d.task.slice(0, 65));
    tr.names.forEach((name, k) => {
      note(letters[k] + " — " + name);
      math(letters[k], tr.inputs[k]);
    });
    const names: Record<string, string> = {
      "+": "plus",
      "-": "minus",
      "*": "mult",
      "/": "div",
      abs: "absval",
    };
    function build(t: Tree): Expr {
      if (!t.args.length)
        return Number.isFinite(Number(t.op)) ? Number(t.op) : t.op;
      return op(names[t.op] ?? t.op, ...t.args.map(build));
    }
    note(tr.what + " ≈ " + fmt(tr.value));
    math("ans", build(tr.formula), 60);
    math("", "ans");
  } else if ("result" in props) {
    const { result, input, title } = props;
    const id = result.method,
      st = result.steps[i];
    note(title + " · шаг " + (i + 1));
    if (["jacobi", "seidel"].includes(id)) {
      note(
        "Воспроизведите одну итерацию. Начальные значения взяты из предыдущей строки.",
      );
      const old = i ? result.steps[i - 1].vector! : input.initial;
      note("Буква p обозначает старые значения, буква q обозначает новые.");
      old.forEach((v, j) => math("p" + (j + 1), v));
      input.matrix.forEach((r, j) => {
        let a: Expr = input.rhs[j];
        for (let k = 0; k < r.length; k++)
          if (k !== j && r[k] !== 0) {
            const term = mul(
              r[k],
              (id === "seidel" && k < j ? "q" : "p") + (k + 1),
            );
            a = sub(a, term);
            if (k % 3 === 2) {
              let name = "s" + (j + 1) + "x" + (k + 1);
              math(name, a, 36);
              a = name;
            }
          }
        math("q" + (j + 1), div(a, r[j]), 51);
        math("", "q" + (j + 1));
      });
      note("Сверьте новые значения с выделенной строкой Excel.");
    } else if (["inverse", "cramer", "gauss", "thomas"].includes(id)) {
      note(
        "Проверка всей системы через lsolve. Матрица A и столбец b взяты из задачи.",
      );
      const n = input.matrix.length;
      const matrix = (rows: number[][]) => {
        const a = el(
          "matrix",
          ...rows[0].flatMap((_, j) => rows.map((r) => atom(r[j]))),
        );
        a.setAttribute("rows", String(rows.length));
        a.setAttribute("cols", String(rows[0].length));
        return a;
      };
      math("A", matrix(input.matrix), 20 * n + 14);
      math("b", matrix(input.rhs.map((v) => [v])), 20 * n + 14);
      math("X", op("lsolve", "A", "b"));
      math("", "X", 22 * n + 20);
      note("Проверка. Каждая компонента разности должна быть близка к нулю.");
      math("", sub(mul("A", "X"), "b"), 22 * n + 20);
    } else {
      const f = compileExpression(input.expression);
      note(
        "Функция f(x) = " +
          input.expression.slice(0, 68) +
          (input.expression.length > 68 ? "…" : ""),
      );
      note(
        "Значения функции взяты из выбранной строки. Формула ниже повторяет действие метода.",
      );
      let ans: Expr = 0;
      if (id === "isolation" || id === "bisection") {
        math("a", st.a!);
        math("b", st.b!);
        if (id === "isolation") {
          math("u", f(st.a!));
          math("v", f(st.b!));
          note(
            "u и v — значения на концах. Отрицательное произведение означает смену знака.",
          );
          ans = mul("u", "v");
        } else {
          note("Находим середину отрезка.");
          ans = div(add("a", "b"), 2);
        }
      } else {
        math("x", st.previous!);
        if (id === "fixed") {
          note(
            "u — значение после подстановки x в правую часть. Проверяем размер шага.",
          );
          math("u", st.x!);
          ans = op("absval", sub("u", "x"));
        } else {
          math("u", f(st.previous!));
          if (id === "newton") {
            note(
              "u — значение функции, v — её производная. Ищем пересечение касательной с осью.",
            );
            math("v", Number(st.values["Производная"]));
            ans = sub("x", div("u", "v"));
          } else {
            note("Закрепили c. Величины u и v равны f(x) и f(c).");
            math("c", input.fixedEnd);
            math("v", f(input.fixedEnd));
            ans = sub("x", div(mul("u", sub("c", "x")), sub("v", "u")));
          }
        }
      }
      math("ans", ans, 60);
      math("", "ans");
    }
  } else {
    const { t, m, d } = props;
    const [x, y, z, w] = d.rows[i],
      prev = d.rows[i - 1];
    let answer: Expr = 0,
      target = 0;
    note(
      topics[t][m + 1] +
        ([5, 6, 7].includes(t)
          ? i
            ? " · шаг " + i
            : " · начальные данные"
          : " · строка " + (i + 1)),
    );
    note(
      "Измените исходные числа и нажмите Ctrl+F9. Для сверки в Excel откройте " +
        address({ t, m, d, i }).where +
        ".",
    );
    if (t === 0) {
      note("Округляем или отбрасываем знаки после запятой.");
      math("n", x);
      math("a", op("sqrt", 2));
      answer = m
        ? div(op("floor", mul("a", op("pow", 10, "n"))), op("pow", 10, "n"))
        : op("round", "a", "n");
      target = y;
    }
    if (t === 1) {
      note("Две предыдущие точки для уравнения x² − 2 = 0.");
      math("a", i > 1 ? d.rows[i - 2][1] : i === 1 ? 2 : 1);
      math("b", prev?.[1] ?? 2);
      answer = sub("b", div(sub(sq("b"), 2), add("a", "b")));
      target = y;
    }
    if (t === 2) {
      note("Подставляем x = 12 и y = −10. Варьируйте z до нулевой разности.");
      math("z", d.rows[1][2] - 14);
      math("b", y);
      answer = sub([sub(-6, "z"), add(14, "z"), add(26, "z")][i], "b");
      target = w;
    }
    if (t === 3) {
      note(
        "Границы одной фигуры. Ответ даёт её площадь до добавления к сумме.",
      );
      math("a", x);
      math("b", y);
      math("c", div(add("a", "b"), 2), 43);
      const f = (a: Expr) => div(add(mul(2, a), 2), op("sqrt", add(1, sq(a))));
      math("u", f("a"), 56);
      math("v", f("c"), 56);
      math("w", f("b"), 56);
      const avg = [
        "u",
        "w",
        "v",
        div(add("u", "w"), 2),
        div(add(add("u", mul(4, "v")), "w"), 6),
      ][m];
      math("p", avg, 48);
      answer = mul(sub("b", "a"), "p");
      target = z;
    }
    if (t === 4) {
      note("X и Y — столбцы измерений. Переменная x задаёт точку прогноза.");
      for (const [name, j] of [
        ["X", 0],
        ["Y", 1],
      ] as const) {
        const a = el("matrix", ...d.rows.map((r) => atom(r[j])));
        a.setAttribute("rows", String(d.rows.length));
        a.setAttribute("cols", "1");
        math(name, a, 20 * d.rows.length + 16);
      }
      math("x", d.dots[0][0]);
      target = d.dots[0][1];
      if (m === 2) answer = op("linterp", "X", "Y", "x");
      if (m === 3 || m === 4) {
        if (m === 4) {
          note("Сначала берём натуральные логарифмы каждого измерения.");
          for (const [a, b] of [
            ["U", "X"],
            ["V", "Y"],
          ])
            math(a, el("apply", el("vectorize"), op("ln", b)));
        }
        const a = m === 3 ? "X" : "U",
          b = m === 3 ? "Y" : "V";
        math("k", op("slope", a, b));
        math("q", op("intercept", a, b));
        answer =
          m === 3
            ? add("q", mul("k", "x"))
            : mul(op("exp", "q"), op("pow", "x", "k"));
      }
      if (m < 2) {
        math("ORIGIN", 0);
        const at = (a: string, j: number) =>
          el("apply", el("indexer"), atom(a), atom(j));
        const X = (j: number) => at("X", j),
          Y = (j: number) => at("Y", j);
        if (!m) {
          for (let j = 0; j < 4; j++) {
            let v = Y(j);
            for (let k = 0; k < 4; k++)
              if (k !== j) v = mul(v, div(sub("x", X(k)), sub(X(j), X(k))));
            math("abcd"[j], v, 62);
          }
          answer = add(add("a", "b"), add("c", "d"));
        } else {
          let old: Expr[] = [0, 1, 2, 3].map(Y);
          for (let j = 1; j <= 3; j++) {
            old = old.slice(1).map((v, k) => {
              const a = ["", "abc", "ef", "g"][j][k];
              math(a, div(sub(v, old[k]), sub(X(k + j), X(k))), 55);
              return a;
            });
          }
          math("p", add("e", mul(sub("x", X(2)), "g")));
          math("q", add("a", mul(sub("x", X(1)), "p")));
          answer = add(Y(0), mul(sub("x", X(0)), "q"));
        }
      }
    }
    if ([5, 6, 7].includes(t) && !prev) {
      note(
        "Начальные данные заданы в условии. Для расчёта выберите следующую строку.",
      );
      math("x", x);
      math("y", y);
      if (t !== 5) math("z", z);
      answer =
        t === 7
          ? op("sqrt", add(sq("y"), sq("z")))
          : t === 6
            ? op(
                "max",
                op("absval", sub(add(sq("y"), sq("z")), 1)),
                op("absval", sub("z", sq("y"))),
              )
            : "y";
      target = t === 5 ? y : w;
    }
    if (t === 5 && prev) {
      note("Задача Коши. Значения в начале шага и длина шага.");
      math("x", prev[0]);
      math("y", prev[1]);
      math("h", x - prev[0]);
      const f = (a: Expr, b: Expr) => mul("h", add(mul(0.9, a), op("cos", b)));
      math("a", f("x", "y"));
      if (m === 1) math("b", f(add("x", "h"), add("y", "a")), 48);
      if (m === 2) {
        for (const [a, b] of [
          ["b", "a"],
          ["c", "b"],
        ])
          math(a, f(add("x", div("h", 2)), add("y", div(b, 2))), 56);
        math("d", f(add("x", "h"), add("y", "c")), 42);
      }
      answer = add(
        "y",
        [
          "a",
          div(add("a", "b"), 2),
          div(add(add("a", mul(2, "b")), add(mul(2, "c"), "d")), 6),
        ][m],
      );
      target = y;
    }
    if (t === 6 && prev) {
      note(
        "Старые координаты a и b. После обновления проверяем оба уравнения.",
      );
      math("a", prev[1]);
      math("b", prev[2]);
      if (!m)
        math("p", div(sub(1, add(sq("b"), "b")), add(1, mul(2, "b"))), 51);
      math(
        "x",
        m
          ? op("sqrt", sub(1, sq("b")))
          : add("a", div(sub(add("p", "b"), sq("a")), mul(2, "a"))),
        52,
      );
      math("y", m ? div(add("b", sq("a")), 2) : add("b", "p"), 52);
      answer = op(
        "max",
        op("absval", sub(add(sq("x"), sq("y")), 1)),
        op("absval", sub("y", sq("x"))),
      );
      target = w;
    }
    if (t === 7 && prev) {
      note("Обновляем обе координаты и проверяем радиус орбиты.");
      math("u", prev[1]);
      math("v", prev[2]);
      math("h", x - prev[0]);
      math(
        "a",
        m ? add(sub(1, div(sq("h"), 2)), div(op("pow", "h", 4), 24)) : 1,
        50,
      );
      math("b", m ? sub("h", div(op("pow", "h", 3), 6)) : "h", 50);
      math("x", add(mul("a", "u"), mul("b", "v")));
      math("y", sub(mul("a", "v"), mul("b", "u")));
      answer = op("sqrt", add(sq("x"), sq("y")));
      target = w;
    }
    if (t === 8) {
      note("Проверка рассчитанного узла. Сравните значение y с точным sin(x).");
      math("x", x);
      math("y", y);
      answer = op("absval", sub("y", op("sin", "x")));
      target = w;
    }
    note("Контрольное значение из приложения ≈ " + fmt(target));
    math("ans", answer, 62);
    math("", "ans");
  }
  return finish();
}
export function StepFile(props: Study | Classic) {
  const [error, E] = useState(false);
  return (
    <>
      <button
        className="btn btn-primary"
        onClick={async () => {
          try {
            E(false);
            const text = await makeStep(props),
              a = document.createElement("a");
            a.href = URL.createObjectURL(
              new Blob([text], { type: "application/octet-stream" }),
            );
            a.download =
              ("result" in props ? props.title : topics[props.t][props.m + 1]) +
              " — строка " +
              (props.i + 1) +
              ".xmcd";
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 60000);
          } catch {
            E(true);
          }
        }}
      >
        Скачать расчёт .xmcd
      </button>
      {error && <p role="alert">Не удалось открыть шаблон Mathcad.</p>}
    </>
  );
}
