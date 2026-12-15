import { custom, letters, type Draft } from "./custom";
import { render } from "./mathInput";
import { fields } from "./CustomEditor";
import { address } from "./StepFile";
import ExcelJS from "exceljs";
import { topics, solve, fmt } from "./course";
import { methods } from "./content/methods";
import type { SolverInput, SolverResult } from "./types";
import { compileExpression } from "./core/expression";
type Cell = string | number | undefined | { formula: string; result?: number };
const col = (i: number) => String.fromCharCode(65 + i),
  F = (formula: string, result?: number) => ({ formula, result });
export const book = () => {
  const b = new ExcelJS.Workbook();
  b.calcProperties.fullCalcOnLoad = true;
  return b;
};
export function page(b: ExcelJS.Workbook, name: string, title: string) {
  const s = b.addWorksheet(name, {
    views: [{ showGridLines: false }],
    pageSetup: {
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      orientation: "landscape",
    },
  });
  for (let i = 1; i <= 16; i++) s.getColumn(i).width = i === 1 ? 23 : 19;
  function row(values: Cell[], style = "") {
    const r = s.addRow(values);
    r.height =
      style === "title"
        ? 36
        : style === "note"
          ? Math.max(44, Math.ceil(String(values[0]).length / 96) * 18 + 10)
          : style === "head"
            ? 32
            : 26;
    r.eachCell((c) => {
      const dark = style === "title" || style === "head",
        edit = style === "input" && typeof c.value === "number";
      const bg = dark
        ? style === "title"
          ? "203F39"
          : "386155"
        : edit
          ? "DAEEFF"
          : style === "note"
            ? "EAF5CC"
            : r.number % 2
              ? "F0F5F4"
              : "F9FBFA";
      c.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF" + bg },
      };
      c.font = {
        name: "Calibri",
        size: style === "title" ? 15 : 11,
        bold: dark || edit,
        color: { argb: dark ? "FFFFFFFF" : edit ? "FF125BA0" : "FF203F39" },
      };
      c.alignment = {
        vertical: "middle",
        horizontal: typeof c.value === "string" ? "left" : "right",
        wrapText: true,
      };
      if (
        c.type === ExcelJS.ValueType.Number ||
        c.type === ExcelJS.ValueType.Formula
      )
        c.numFmt = "[>=0.00001]0.0#######;[<=-0.00001]-0.0#######;General";
    });
    return r.number;
  }
  function note(msg: string, style = "note") {
    const i = row([msg], style);
    s.mergeCells(i, 1, i, 6);
  }
  note(title, "title");
  return { row, note, head: (...v: string[]) => row(v, "head"), s };
}
export async function save(b: ExcelJS.Workbook, name: string) {
  const buf = await b.xlsx.writeBuffer();
  downloadBook(buf, name);
}
export function downloadBook(buf: ArrayBuffer, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([buf], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  a.download = name + ".xlsx";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export function expr(source: string, x: string) {
  compileExpression(source);
  const t = source.match(
    /(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z]+|[^\s]/g,
  )!;
  let i = 0;
  function atom(): string {
    const a = t[i++];
    if (a === "(") {
      const v = sum();
      i++;
      return "(" + v + ")";
    }
    if (a === "pi") return "PI()";
    if (a === "e") return "EXP(1)";
    if (a === "x") return "(" + x + ")";
    if (/^[a-z]/.test(a)) {
      i++;
      const v = sum();
      i++;
      return (a === "log" ? "LN" : a.toUpperCase()) + "(" + v + ")";
    }
    return a;
  }
  function unary(): string {
    if (["+", "-"].includes(t[i])) return "(" + t[i++] + unary() + ")";
    const a = atom();
    if (t[i] === "^") {
      i++;
      return "POWER(" + a + "," + unary() + ")";
    }
    return a;
  }
  function product() {
    let a = unary();
    while (["*", "/"].includes(t[i])) a += t[i++] + unary();
    return a;
  }
  function sum() {
    let a = product();
    while (["+", "-"].includes(t[i])) a += t[i++] + product();
    return a;
  }
  return sum();
}
export function methodBook(
  input: SolverInput,
  results: SolverResult[],
  active?: number,
  b = book(),
) {
  if (results.length > 1) {
    const { head, row, note, s } = page(b, "Сравнение", "Сравнение методов");
    s.getColumn(1).width = 38;
    s.getColumn(2).width = 53;
    note(
      "Каждая вкладка содержит отдельный расчёт. Невязка показывает, насколько точно выполняется исходное равенство.",
    );
    head("Метод", "Результат расчёта", "Действий", "Невязка");
    for (const r of results)
      s.getRow(
        row([
          methods.find((v) => v.id === r.method)?.title,
          r.message,
          r.steps.length,
          r.residual,
        ]),
      ).height = 56;
  }
  for (const r of results) {
    const method = methods.find((x) => x.id === r.method)!,
      id = r.method;
    const { row, head, note, s } = page(
      b,
      method.shortTitle.slice(0, 31),
      method.title,
    );
    let focus = 0;
    if (!r.steps.length) {
      note(r.message);
      continue;
    }
    if (method.family === "linear") {
      const A = input.matrix,
        n = A.length,
        it = id === "jacobi" || id === "seidel",
        labels = A.map((_, j) => "x" + (j + 1));
      note(
        it
          ? id === "seidel"
            ? "Зейдель берёт уже найденные значения слева из этой же строки. Справа использует предыдущую строку."
            : "Якоби берёт все значения из предыдущей строки."
          : "Коэффициенты системы приведены по уравнениям. Ниже сохранены этапы решения и проверка подстановкой.",
      );
      head("Уравнение", ...labels, "Правая часть");
      A.forEach((v, j) =>
        row(["Строка " + (j + 1), ...v, input.rhs[j]], it ? "input" : ""),
      );
      if (it) {
        note(
          "Голубые ячейки можно менять. Нажмите на значение x, чтобы увидеть формулу. Число шагов зафиксировано при экспорте. Допуск " +
            fmt(input.tolerance) +
            ".",
        );
        head("Итерация", ...labels, "Макс. невязка");
        let p = row(["Старт", ...input.initial], "input");
        for (const st of r.steps) {
          const k = p + 1;
          if (r.steps[active ?? -1] === st) focus = k;
          const residual = A.map(
            (v, j) =>
              "ABS(" +
              v
                .map(
                  (_, h) =>
                    "$" + col(h + 1) + "$" + (4 + j) + "*" + col(h + 1) + k,
                )
                .join("+") +
              "-$" +
              col(n + 1) +
              "$" +
              (4 + j) +
              ")",
          );
          p = row([
            st.index,
            ...A.map((v, j) => {
              const a = v
                .map((_, h) =>
                  h === j
                    ? ""
                    : "-$" +
                      col(h + 1) +
                      "$" +
                      (4 + j) +
                      "*" +
                      col(h + 1) +
                      (id === "seidel" && h < j ? k : p),
                )
                .join("");
              return F(
                "($" +
                  col(n + 1) +
                  "$" +
                  (4 + j) +
                  a +
                  ")/$" +
                  col(j + 1) +
                  "$" +
                  (4 + j),
                st.vector?.[j],
              );
            }),
            F("MAX(" + residual.join(",") + ")", st.residual),
          ]);
        }
      } else {
        if (Array.isArray(r.solution)) {
          head(
            "Неизвестная",
            "Значение",
            "Левая часть",
            "Правая часть",
            "Разность",
          );
          const first = s.rowCount + 1;
          r.solution.forEach((x, j) => {
            const k = first + j;
            row([
              labels[j],
              x,
              F(
                A[j]
                  .map((_, h) => col(h + 1) + (4 + j) + "*B" + (first + h))
                  .join("+"),
              ),
              F(col(n + 1) + (4 + j)),
              F("C" + k + "-D" + k),
            ]);
          });
        }
        for (const st of r.steps) {
          if (r.steps[active ?? -1] === st) focus = s.rowCount + 1;
          note(st.index + ". " + st.title + " · " + st.explanation);
          if (st.matrix)
            st.matrix.forEach((v, j) =>
              row(["Строка " + (j + 1), ...v, st.rhs?.[j]]),
            );
          else if (st.vector) row(["Вектор", ...st.vector]);
        }
      }
    } else {
      const fx = (x: string) => expr(input.expression, x);
      note(
        "f(x) = " +
          input.expression +
          (id === "newton"
            ? "     f′(x) = " + input.derivative
            : id === "fixed"
              ? "     φ(x) = " + input.phi
              : ""),
      );
      if (id === "isolation" || id === "bisection") {
        note(
          id === "isolation"
            ? "Смена знака у непрерывной функции указывает на корень внутри ячейки. Для подбора параметра используйте второй лист."
            : "Выбираем половину со сменой знака. Останавливаемся при радиусе не больше " +
                fmt(input.tolerance) +
                ".",
        );
        head(
          "Шаг",
          "a",
          "b",
          "f(a)",
          "f(b)",
          ...(id === "bisection"
            ? ["Середина", "f(середины)", "Радиус"]
            : ["Смена знака"]),
        );
        r.steps.forEach((st, j) => {
          const k = j + 5,
            p = k - 1,
            bi = id === "bisection",
            cond = "SIGN(D" + p + ")=SIGN(G" + p + ")";
          row([
            j + 1,
            bi && j ? F("IF(" + cond + ",F" + p + ",B" + p + ")", st.a) : st.a,
            bi && j ? F("IF(" + cond + ",C" + p + ",F" + p + ")", st.b) : st.b,
            F(fx("B" + k)),
            F(fx("C" + k)),
            ...(bi
              ? [
                  F("(B" + k + "+C" + k + ")/2", st.x),
                  F(fx("F" + k), st.fx),
                  F("(C" + k + "-B" + k + ")/2", st.errorBound),
                ]
              : [F("IF(D" + k + "*E" + k + '<=0,"Проверить","")')]),
          ]);
        });
        if (id === "isolation") {
          const g = page(b, "Подбор параметра", "Подбор параметра в Excel");
          g.note(
            "1. Введите в A6 число из найденного интервала. В B6 уже стоит формула функции.",
          );
          g.note(
            "2. Данные → Анализ «что если» → Подбор параметра. Установите в ячейке B6 значение 0, изменяя A6.",
          );
          g.note(
            "3. Проверьте принадлежность ответа интервалу. Для следующего корня повторите с другой начальной точкой.",
          );
          g.head("Начальное x", "f(x)");
          const st =
            r.steps.find((v) => v.title.includes("Кандидат")) ?? r.steps[0];
          g.row([((st.a ?? 0) + (st.b ?? 0)) / 2, F(fx("A6"))], "input");
        }
      } else {
        note(
          "Сравните последовательные значения x. Старт выделен голубым. Допуск " +
            fmt(input.tolerance) +
            ". Число шагов фиксировано.",
        );
        head(
          "Шаг",
          "До шага",
          "f(x)",
          id === "fixed" ? "φ(x)" : id === "newton" ? "f′(x)" : "Конец c",
          "После шага",
          "f(нового x)",
          "Изменение",
        );
        r.steps.forEach((st, j) => {
          const k = 5 + j,
            x = "B" + k,
            u = "D" + k;
          row(
            [
              j ? "Шаг " + (j + 1) : "Старт",
              j ? F("E" + (k - 1), st.previous) : st.previous,
              F(fx(x)),
              id === "fixed"
                ? F(expr(input.phi, x))
                : id === "newton"
                  ? F(expr(input.derivative, x))
                  : input.fixedEnd,
              F(
                id === "fixed"
                  ? u
                  : x +
                      "-C" +
                      k +
                      (id === "newton"
                        ? "/" + u
                        : "*(" + u + "-" + x + ")/(" + fx(u) + "-C" + k + ")"),
                st.x,
              ),
              F(fx("E" + k), st.fx),
              F("ABS(E" + k + "-B" + k + ")"),
            ],
            j ? "" : "input",
          );
        });
      }
    }
    if (active !== undefined && r.steps[active]) {
      if (method.family === "scalar") focus = 5 + active;
      if (focus) {
        s.getRow(focus).eachCell((c) => {
          c.border = {
            bottom: { style: "medium", color: { argb: "FFDA7925" } },
          };
        });
        s.views = [{ showGridLines: false, activeCell: "A" + focus }];
      }
    }
    note("При экспорте · " + r.message);
    if (r.warnings.length) note(r.warnings.join(" "));
  }
  return b;
}
export function labBook(
  t: number,
  m: number,
  n: number,
  data?: number[],
  active?: number,
  draft?: Draft,
) {
  if (draft) {
    const d = custom(t, m, draft),
      meta = d.custom!,
      b = book(),
      { s, head, row, note } = page(b, "Практикум", topics[t][m + 1]);
    note("Своя задача · " + d.task);
    note(
      "Слева сохранены этапы расчёта. В E — формула проверки шага по значениям справа. Измените их, чтобы повторить отдельное действие.",
    );
    const widest = meta.trace.reduce((a, b) =>
      a.names.length >= b.names.length ? a : b,
    );
    const desc = d.head.slice();
    while (desc.length < 4) desc.push(" ");
    head(...desc, "Проверка шага", ...widest.names);
    meta.trace.forEach((tr, i) => {
      const values: Cell[] = [...d.rows[i]];
      while (values.length < 4) values.push(undefined);
      const refs: Record<string, string> = {};
      tr.inputs.forEach((_, j) => (refs[letters[j]] = col(5 + j) + (i + 5)));
      row([...values, F(render(tr.formula, refs), tr.value), ...tr.inputs]);
      s.getCell("E" + (i + 5)).note = tr.what + " · " + meta.explain[i];
    });
    note(d.result);
    const mark = 5 + (active ?? 0);
    s.getRow(mark).eachCell((c) => {
      c.border = { bottom: { style: "medium", color: { argb: "FFDA7925" } } };
    });
    s.getCell("E" + mark).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFFFE2AA" },
    };
    s.views = [
      {
        state: "frozen",
        ySplit: 4,
        showGridLines: false,
        activeCell: "E" + mark,
      },
    ];
    const inputs = page(b, "Условие", "Исходные данные");
    for (const [k, title] of fields(t, m))
      inputs.note(title + " · " + draft[k]);
    inputs.note(d.idea);
    return b;
  }
  const b = book(),
    d = solve(t, m, n, data),
    { note, row, head, s } = page(
      b,
      "Практикум",
      (t === 4 && m >= 3 ? "Метод наименьших квадратов · " : "") +
        topics[t][m + 1],
    );
  note(d.task);
  note(d.idea);
  if (t === 3) {
    note(
      "Шаг h = (4 − 1) / " +
        n +
        ". В каждом ряду вычисляется площадь одной фигуры. Сумма последовательно накапливается в столбце H.",
    );
    head(
      "От",
      "До",
      "f слева",
      "f в центре",
      "f справа",
      "Ширина",
      "Площадь",
      "Сумма",
    );
    const f = (x: string) => F("(2*(" + x + ")+2)/SQRT(1+(" + x + ")^2)");
    d.rows.forEach(([a, z, v, total], i) => {
      const k = i + 6;
      row([
        a,
        z,
        f("A" + k),
        f("(A" + k + "+B" + k + ")/2"),
        f("B" + k),
        F("B" + k + "-A" + k),
        F(
          "F" +
            k +
            "*" +
            ["C@", "E@", "D@", "(C@+E@)/2", "(C@+4*D@+E@)/6"][m].replaceAll(
              "@",
              String(k),
            ),
          v,
        ),
        F("SUM(G$6:G" + k + ")", total),
      ]);
    });
    row([
      "Точное значение",
      F("2*(SQRT(17)-SQRT(2)+LN((4+SQRT(17))/(1+SQRT(2))))"),
    ]);
  } else if (t === 4) {
    note(
      "Голубым выделены исходные измерения. Измените y в столбце B и проследите за изменением прогноза. Значения x должны возрастать.",
    );
    head(
      "x",
      "Измерение y",
      "Прогноз",
      "y − прогноз",
      "Квадрат ошибки",
      "ln x",
      "ln y",
    );
    const fit = (x: string) =>
      m === 3
        ? "INTERCEPT(B6:B15,A6:A15)+SLOPE(B6:B15,A6:A15)*" + x
        : "EXP(INTERCEPT(G6:G15,F6:F15))*" + x + "^SLOPE(G6:G15,F6:F15)";
    d.rows.forEach(([x, y, z], i) => {
      const k = i + 6;
      row(
        [
          x,
          y,
          m < 3 ? F("B" + k) : F(fit("A" + k), z),
          F("B" + k + "-C" + k),
          F("D" + k + "^2"),
          m === 4 ? F("LN(A" + k + ")") : undefined,
          m === 4 ? F("LN(B" + k + ")") : undefined,
        ],
        "input",
      );
    });
    if (m >= 3) {
      row(["Прогноз при x", n, F(fit("B16"))], "input");
      row(["Сумма квадратов", F("SUM(E6:E15)")]);
      if (m === 4)
        note(
          "Для степенной модели подбор идёт в логарифмах. Столбец E показывает ошибки в исходной шкале.",
        );
    } else {
      row(["Искомое x", n], "input");
      if (m === 0) {
        head("Узел", "Вес", "Вклад в сумму");
        for (let j = 6; j < 10; j++)
          row([
            F("A" + j),
            F(
              [6, 7, 8, 9]
                .filter((v) => v !== j)
                .map((v) => "($B$10-A" + v + ")/(A" + j + "-A" + v + ")")
                .join("*"),
            ),
            F("B" + (j + 6) + "*B" + j),
          ]);
        row(["Ответ", F("SUM(C12:C15)")]);
      }
      if (m === 1) {
        head("x", "y", "1-я разность", "2-я разность", "3-я разность");
        for (let k = 12; k <= 15; k++)
          row([
            F("A" + (k - 6)),
            F("B" + (k - 6)),
            ...[1, 2, 3].map((h) =>
              k + h > 15
                ? undefined
                : F(
                    "(" +
                      col(h) +
                      (k + 1) +
                      "-" +
                      col(h) +
                      k +
                      ")/(A" +
                      (k + h) +
                      "-A" +
                      k +
                      ")",
                  ),
            ),
          ]);
        row(["Ответ", F("B12+(B10-A12)*(C12+(B10-A13)*(D12+(B10-A14)*E12))")]);
      }
      if (m === 2) {
        row(["Левый узел №", F("MIN(3,MATCH(B10,A6:A9,1))")]);
        row([
          "Ответ",
          F("FORECAST(B10,OFFSET(B6,B11-1,0,2,1),OFFSET(A6,B11-1,0,2,1))"),
        ]);
      }
    }
  } else if (t === 5) {
    note(
      "В приращениях уже учтён шаг. Значение следующей строки берётся из столбца G. Последняя строка содержит ответ.",
    );
    head("x", "y", "k₁", "k₂", "k₃", "k₄", "Следующее y", "h");
    d.rows.forEach(([x, y], i) => {
      let k = i + 6;
      const list: Cell[] = [
        i ? F("A" + (k - 1) + "+$H$6", x) : x,
        i ? F("G" + (k - 1), y) : y,
      ];
      const f = (a: string) => F(a.replaceAll("@", String(k)));
      if (i < n)
        list.push(
          f("$H$6*(0.9*A@+COS(B@))"),
          m
            ? f(
                m === 1
                  ? "$H$6*(0.9*(A@+$H$6)+COS(B@+C@))"
                  : "$H$6*(0.9*(A@+$H$6/2)+COS(B@+C@/2))",
              )
            : undefined,
          m === 2 ? f("$H$6*(0.9*(A@+$H$6/2)+COS(B@+D@/2))") : undefined,
          m === 2 ? f("$H$6*(0.9*(A@+$H$6)+COS(B@+E@))") : undefined,
          f(["B@+C@", "B@+(C@+D@)/2", "B@+(C@+2*D@+2*E@+F@)/6"][m]),
          i ? undefined : 1.1 / n,
        );
      row(list, i ? "" : "input");
    });
  } else if (t === 0) {
    head(...d.head);
    d.rows.forEach(([i]) => {
      let k = i + 5;
      row([
        i,
        F((m ? "TRUNC" : "ROUND") + "(SQRT(2),A" + k + ")"),
        F("ABS(SQRT(2)-B" + k + ")"),
        F("C" + k + "/SQRT(2)*100"),
      ]);
    });
  } else if (t === 1) {
    head("Шаг", "Предыдущий x", "Текущий x", "Следующее x", "f(x)");
    d.rows.forEach(([i, x, y]) => {
      let k = 4 + i;
      row([
        i,
        i === 1 ? 1 : F("C" + (k - 1)),
        i === 1 ? 2 : F("D" + (k - 1)),
        F("C" + k + "-(C" + k + "^2-2)/(C" + k + "+B" + k + ")", x),
        F("D" + k + "^2-2", y),
      ]);
    });
  } else if (t === 2) {
    row(["x", 12, "y", -10, "z", n], "input");
    head(...d.head);
    d.rows.forEach(([i, z]) =>
      row([
        i,
        z,
        F(["2*B4+3*D4-F4", "2*B4+D4+F4", "3*B4+D4+F4"][i - 1]),
        F("C" + (5 + i) + "-B" + (5 + i)),
      ]),
    );
  } else {
    head(...d.head);
    d.rows.forEach((v, i) => {
      let k = i + 5,
        p = k - 1;
      const f = (a: string) => F(a.replaceAll("@", String(p)));
      if (t === 6)
        row([
          i,
          i
            ? f(
                m
                  ? "SQRT(1-C@^2)"
                  : "B@+(-(C@^2+C@-1)/(1+2*C@)+C@-B@^2)/(2*B@)",
              )
            : v[1],
          i ? f(m ? "(C@+B@^2)/2" : "C@-(C@^2+C@-1)/(1+2*C@)") : v[2],
          F("MAX(ABS(B@^2+C@^2-1),ABS(C@-B@^2))".replaceAll("@", String(k))),
        ]);
      if (t === 7) {
        const h = "(2*PI()/" + n + ")",
          a = m ? "(1-" + h + "^2/2+" + h + "^4/24)" : "1",
          z = m ? "(" + h + "-" + h + "^3/6)" : h;
        row([
          v[0],
          i ? f(a + "*B@+" + z + "*C@") : 1,
          i ? f(a + "*C@-" + z + "*B@") : 0,
          F("SQRT(B" + k + "^2+C" + k + "^2)"),
        ]);
      }
      if (t === 8)
        row([
          v[0],
          v[1],
          F("SIN(A" + k + ")"),
          F("ABS(B" + k + "-C" + k + ")"),
        ]);
    });
  }
  note("Для сверки с исходным примером · " + d.result);
  s.views = [{ state: "frozen", ySplit: 1, showGridLines: false }];
  if (active !== undefined) {
    const { row: line, where } = address({ t, m, d, i: active });
    s.getRow(line).eachCell((c) => {
      c.border = { bottom: { style: "medium", color: { argb: "FFDA7925" } } };
    });
    const mark = s.getCell(where);
    mark.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFFFE2AA" },
    };
    mark.font = { ...mark.font, bold: true };
    s.views = [
      { state: "frozen", ySplit: 1, showGridLines: false, activeCell: where },
    ];
  }
  return b;
}
