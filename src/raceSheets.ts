import type ExcelJS from "exceljs";
import { methodBook, page, expr } from "./books";
import type { Score } from "./race";
import { num, parse, render } from "./mathInput";
import { custom } from "./custom";
import { forClassic, forLab } from "./taskMethods";
import { solve } from "./core";
import type { Entry } from "./Shelf";
import type { MethodId } from "./types";
export const F = (formula: string, result?: number) => ({ formula, result });
export const col = (i: number): string =>
  i > 26
    ? col(Math.floor((i - 1) / 26)) + col(((i - 1) % 26) + 1)
    : String.fromCharCode(i + 64);
const seq = <T>(n: number, f: (i: number) => T) =>
  Array.from({ length: n }, (_, i) => f(i));
export type Output = {
  sheet: ExcelJS.Worksheet;
  answers: string[];
  metric: string;
  history?: string[];
  count?: string;
};
function classic(b: ExcelJS.Workbook, e: Entry, r: Score): Output {
  const id = r.id as MethodId,
    input = forClassic(e, id),
    result = solve(id, input);
  methodBook(input, [result], undefined, b);
  const sheet = b.worksheets.at(-1)!,
    k = result.steps.length;
  if (e.t === 1) {
    if (!k) {
      sheet.addRow(["f(x) = " + input.expression]);
      sheet.addRow(["Корень на старте", "Невязка"]);
      sheet.addRow([
        r.value[0],
        F("ABS(" + expr(input.expression, "A5") + ")"),
      ]);
      return { sheet, answers: ["A5"], metric: "B5", count: "0" };
    }
    const bi = id === "bisection",
      history = seq(k, (j) => "ABS(" + (bi ? "G" : "F") + (5 + j) + ")");
    return {
      sheet,
      answers: [(bi ? "F" : "E") + (k + 4)],
      metric: history[k - 1],
      history,
      count: "ROWS(A5:A" + (4 + k) + ")",
    };
  }
  const n = input.matrix.length;
  if (r.iterations !== undefined) {
    const history = seq(k, (j) => col(n + 2) + (n + 7 + j));
    return {
      sheet,
      answers: seq(n, (i) => col(i + 2) + (n + 6 + k)),
      metric: history[k - 1],
      history,
      count: "COUNT(A" + (n + 7) + ":A" + (n + 6 + k) + ")",
    };
  }
  const first = n + 5,
    answers = seq(n, (i) => "B" + (first + i));
  const A = "B4:" + col(n + 1) + (n + 3);
  const add = (a: (number | string | ReturnType<typeof F>)[]) => {
    const row = sheet.addRow(a);
    row.height = 23;
    return row.number;
  };
  const set = (i: number, f: string) => {
    sheet.getCell(answers[i]).value = F(f, r.value[i]);
  };
  if (id === "inverse") {
    add(["Обратная матрица"]);
    const start = sheet.rowCount + 1;
    seq(n, (i) => {
      add([
        "Строка " + (i + 1),
        ...seq(n, (j) =>
          F("INDEX(MINVERSE(" + A + ")," + (i + 1) + "," + (j + 1) + ")"),
        ),
      ]);
      set(
        i,
        seq(
          n,
          (j) => col(j + 2) + (start + i) + "*" + col(n + 2) + (4 + j),
        ).join("+"),
      );
    });
  } else if (id === "cramer") {
    seq(n, (i) => {
      add(["Замена x" + (i + 1)]);
      const start = sheet.rowCount + 1;
      seq(n, (j) =>
        add([
          "Строка " + (j + 1),
          ...seq(n, (h) => F(col(h === i ? n + 2 : h + 2) + (4 + j))),
        ]),
      );
      set(
        i,
        "MDETERM(B" +
          start +
          ":" +
          col(n + 1) +
          (start + n - 1) +
          ")/MDETERM(" +
          A +
          ")",
      );
    });
  } else if (id === "thomas") {
    add(["Прогонка", "P", "Q"]);
    const start = sheet.rowCount + 1;
    seq(n, (i) => {
      const a = col(i + 1) + (4 + i),
        den =
          "(" +
          col(i + 2) +
          (4 + i) +
          (i ? "+" + a + "*B" + (start + i - 1) : "") +
          ")";
      add([
        i + 1,
        i === n - 1 ? 0 : F("-" + col(i + 3) + (4 + i) + "/" + den),
        F(
          "(" +
            col(n + 2) +
            (4 + i) +
            (i ? "-" + a + "*C" + (start + i - 1) : "") +
            ")/" +
            den,
        ),
      ]);
      set(
        i,
        "C" +
          (start + i) +
          (i < n - 1 ? "+B" + (start + i) + "*" + answers[i + 1] : ""),
      );
    });
  } else {
    let refs = seq(n, (i) => 4 + i);
    const mat = input.matrix.map((a) => [...a]);
    for (let h = 0; h < n - 1; h++) {
      let p = h;
      for (let i = h + 1; i < n; i++)
        if (Math.abs(mat[i][h]) > Math.abs(mat[p][h])) p = i;
      [refs[h], refs[p]] = [refs[p], refs[h]];
      [mat[h], mat[p]] = [mat[p], mat[h]];
      add(["Исключаем x" + (h + 1)]);
      for (let i = h + 1; i < n; i++) {
        const ratio = mat[i][h] / mat[h][h],
          mult = col(h + 2) + refs[i] + "/" + col(h + 2) + refs[h];
        refs[i] = add([
          i + 1,
          ...seq(n + 1, (j) =>
            F(col(j + 2) + refs[i] + "-(" + mult + ")*" + col(j + 2) + refs[h]),
          ),
        ]);
        mat[i] = mat[i].map((x, j) => x - ratio * mat[h][j]);
      }
    }
    seq(n, (i) =>
      set(
        i,
        "(" +
          col(n + 2) +
          refs[i] +
          seq(
            n - i - 1,
            (j) => "-" + col(i + j + 3) + refs[i] + "*" + answers[i + j + 1],
          ).join("") +
          ")/" +
          col(i + 2) +
          refs[i],
      ),
    );
  }
  return {
    sheet,
    answers,
    metric: "MAX(" + seq(n, (i) => "ABS(E" + (first + i) + ")").join(",") + ")",
  };
}
export function methodSheet(
  b: ExcelJS.Workbook,
  e: Entry,
  r: Score,
  reference?: number,
): Output {
  if (!/^\d+$/.test(r.id)) return classic(b, e, r);
  const t = e.t,
    m = +r.id,
    v = forLab(e, m),
    d = custom(t, m, v),
    n = v.n ? num(v.n) : 0;
  const { s: sheet, row, head, note } = page(b, r.name.slice(0, 31), r.name);
  note(d.task);
  note(d.idea);
  const last = 4 + d.rows.length;
  const out = (
    answers: string[],
    metric: string,
    history?: string[],
    count?: string,
  ) => ({ sheet, answers, metric, history, count });
  if (t === 0) {
    head("Знаков", "Число", "Приближение", "Абс. ошибка");
    d.rows.forEach((a, i) =>
      row([
        i,
        i ? F("B5") : num(v.number),
        F(
          (m ? "TRUNC" : "ROUND") + "(B" + (5 + i) + ",A" + (5 + i) + ")",
          a[1],
        ),
        F("ABS(C" + (5 + i) + "-B" + (5 + i) + ")", a[2]),
      ]),
    );
    return out(["C" + last], "D" + last);
  }
  const fx = (x: string) => render(parse(v.f, "x"), { x });
  if (t === 1) {
    head("Итерация", "a", "b", "f(a)", "f(b)", "Новый x", "Невязка");
    d.rows.forEach((a, i) => {
      const k = i + 5;
      row([
        r.iterations === 0 ? 0 : i + 1,
        i ? F("C" + (k - 1)) : num(v.a),
        i ? F("F" + (k - 1)) : num(v.b),
        F(fx("B" + k)),
        F(fx("C" + k)),
        F(
          "IF(D" +
            k +
            "=0,B" +
            k +
            ",IF(E" +
            k +
            "=0,C" +
            k +
            ",C" +
            k +
            "-E" +
            k +
            "*(C" +
            k +
            "-B" +
            k +
            ")/(E" +
            k +
            "-D" +
            k +
            ")))",
          a[1],
        ),
        F("ABS(" + fx("F" + k) + ")", Math.abs(a[2])),
      ]);
    });
    return out(
      ["F" + last],
      "G" + last,
      seq(r.iterations!, (i) => "G" + (i + 5)),
      "A" + last,
    );
  }
  if (t === 3) {
    head(
      "От",
      "До",
      "f слева",
      "f в центре",
      "f справа",
      "Ширина",
      "Вклад",
      "Сумма",
    );
    d.rows.forEach(([a, b, z, total], i) => {
      const k = i + 5;
      row([
        a,
        b,
        F(fx("A" + k)),
        F(fx("((A" + k + "+B" + k + ")/2)")),
        F(fx("B" + k)),
        F("B" + k + "-A" + k),
        F(
          "F" +
            k +
            "*" +
            [
              "C" + k,
              "E" + k,
              "D" + k,
              "(C" + k + "+E" + k + ")/2",
              "(C" + k + "+4*D" + k + "+E" + k + ")/6",
            ][m],
          z,
        ),
        F("SUM(G5:G" + k + ")", total),
      ]);
    });
    row(["Общий ориентир", reference]);
    return out(["H" + last], "ABS(H" + last + "-B" + (last + 1) + ")");
  }
  if (t === 4) {
    const at = num(v.at),
      l = d.rows.length;
    const left = Math.min(l - 2, d.rows.filter((a) => a[0] <= at).length - 1);
    head(
      "x",
      "y",
      "Прогноз в узле",
      "Отклонение",
      "Искомый x",
      ...(m < 3
        ? [
            "Вес",
            "Слагаемое",
            ...(m === 1 ? seq(l - 1, (i) => "Разность " + (i + 1)) : []),
          ]
        : ["X", "Y", "Наклон", "Смещение"]),
    );
    const model = (x: string) =>
      m === 3 ? "I5+H5*" + x : "EXP(I5)*POWER(" + x + ",H5)";
    d.rows.forEach(([x, y, z], i) => {
      const k = 5 + i;
      const values = [
        x,
        y,
        F(m < 3 ? "B" + k : model("A" + k), z),
        F("B" + k + "-C" + k),
        i ? F("E5") : at,
      ];
      if (m >= 3) {
        row([
          ...values,
          F(m === 4 ? "LN(A" + k + ")" : "A" + k),
          F(m === 4 ? "LN(B" + k + ")" : "B" + k),
          ...(i
            ? []
            : [
                F("SLOPE(G5:G" + last + ",F5:F" + last + ")"),
                F("INTERCEPT(G5:G" + last + ",F5:F" + last + ")"),
              ]),
        ]);
      } else {
        const weight =
          m === 2
            ? i === left || i === left + 1
              ? "(E5-A" +
                (i === left ? k + 1 : k - 1) +
                ")/(A" +
                k +
                "-A" +
                (i === left ? k + 1 : k - 1) +
                ")"
              : "0"
            : seq(m === 1 ? i : l, (j) =>
                j === i
                  ? "1"
                  : "(E5-A" +
                    (5 + j) +
                    ")" +
                    (m === 0 ? "/(A" + k + "-A" + (5 + j) + ")" : ""),
              ).join("*") || "1";
        row([
          ...values,
          F(weight),
          F("F" + k + "*" + (m === 1 && i ? col(7 + i) : "B") + k),
          ...(m === 1
            ? seq(i, (j) => {
                const c = j ? col(7 + j) : "B";
                return F(
                  "(" +
                    c +
                    k +
                    "-" +
                    c +
                    (k - 1) +
                    ")/(A" +
                    k +
                    "-A" +
                    (k - j - 1) +
                    ")",
                );
              })
            : []),
        ]);
      }
    });
    row([
      "Ответ",
      F(m < 3 ? "SUM(G5:G" + last + ")" : model("E5"), r.value[0]),
    ]);
    return out(
      ["B" + (last + 1)],
      "SQRT(SUMSQ(D5:D" + last + ")/COUNT(D5:D" + last + "))",
    );
  }
  return advanced();
  function advanced(): Output {
    if (t === 6) {
      head(
        "Итерация",
        "x",
        "y",
        "Невязка",
        "F",
        "G",
        ...(m ? [] : ["Δx", "Δy", "Fx", "Fy", "Gx", "Gy", "Определитель"]),
      );
      d.rows.forEach(([j, x, y, z], i) => {
        const k = i + 5,
          p = k - 1;
        const fun = (key: string, X = "B" + k, Y = "C" + k) =>
          render(parse(v[key], "xy"), { x: X, y: Y });
        const diff = (key: string, h: string) => {
          const a = (sign: string) =>
            fun(
              key,
              h === "G" ? "(B" + k + sign + h + k + ")" : undefined,
              h === "H" ? "(C" + k + sign + h + k + ")" : undefined,
            );
          return F("(" + a("+") + "-" + a("-") + ")/(2*" + h + k + ")");
        };
        row([
          j,
          i
            ? F(
                m
                  ? "B" + p + "+E" + p
                  : "B" +
                      p +
                      "+(-E" +
                      p +
                      "*L" +
                      p +
                      "+F" +
                      p +
                      "*J" +
                      p +
                      ")/M" +
                      p,
                x,
              )
            : x,
          i
            ? F(
                m
                  ? "C" + p + "+F" + p
                  : "C" +
                      p +
                      "+(-F" +
                      p +
                      "*I" +
                      p +
                      "+E" +
                      p +
                      "*K" +
                      p +
                      ")/M" +
                      p,
                y,
              )
            : y,
          F("MAX(ABS(E" + k + "),ABS(F" + k + "))", z),
          F(fun("f") + (m ? "-B" + k : "")),
          F(fun("g") + (m ? "-C" + k : "")),
          ...(m || k === last
            ? []
            : [
                F("1E-6*MAX(1,ABS(B" + k + "))"),
                F("1E-6*MAX(1,ABS(C" + k + "))"),
                diff("f", "G"),
                diff("f", "H"),
                diff("g", "G"),
                diff("g", "H"),
                F("I" + k + "*L" + k + "-J" + k + "*K" + k),
              ]),
        ]);
      });
      return out(
        ["B" + last, "C" + last],
        "D" + last,
        seq(last - 5, (i) => "D" + (6 + i)),
        "A" + last,
      );
    }
    const h = (num(v.b) - num(v.a)) / n;
    if (t === 8) {
      head(
        "x",
        "y",
        "Ориентир",
        "Расхождение",
        "Шаг",
        "p(x)",
        "f(x)",
        ...(m ? ["y при s=0", "s₀", "y при s=1", "s₁", "Наклон"] : ["P", "Q"]),
      );
      d.rows.forEach(([x, y, ref, err], i) => {
        const k = i + 5,
          p = k - 1;
        const slope = (a: string, b: string) =>
          F(b + p + "+E5*(F" + p + "*" + a + p + "+G" + p + ")");
        const advance = (a: string, b: string) => F(a + p + "+E5*" + b + p);
        row([
          x,
          !i
            ? y
            : m
              ? advance("B", "L")
              : k === last
                ? y
                : F("H" + k + "*B" + (k + 1) + "+I" + k, y),
          ref,
          F("ABS(B" + k + "-C" + k + ")", err),
          i ? F("E5") : h,
          ...(k === last
            ? [undefined, undefined]
            : [F(render(parse(v.p, "x"), { x: "A" + k })), F(fx("A" + k))]),
          ...(m
            ? [
                i ? advance("H", "I") : y,
                i ? slope("H", "I") : 0,
                i ? advance("J", "K") : y,
                i ? slope("J", "K") : 1,
                i
                  ? slope("B", "L")
                  : F(
                      "(B" +
                        (last + 1) +
                        "-H" +
                        last +
                        ")/(J" +
                        last +
                        "-H" +
                        last +
                        ")",
                    ),
              ]
            : k === last
              ? []
              : [
                  i ? F("1/(2+E5^2*F" + k + "-H" + p + ")") : 0,
                  i ? F("(I" + p + "-E5^2*G" + k + ")*H" + k) : y,
                ]),
        ]);
      });
      row(["Правый край", num(v.w)]);
      return out(["B" + (5 + Math.floor(n / 2))], "MAX(D5:D" + last + ")");
    }
    const pair = t === 7,
      stages = m === 0 ? 1 : !pair && m === 1 ? 2 : 4;
    head(
      pair ? "t" : "x",
      pair ? "u" : "y",
      pair ? "v" : "Ориентир",
      "Расхождение",
      "Шаг",
      ...seq(stages, (j) => "k" + (j + 1) + (pair ? " для u" : "")),
      ...(pair
        ? [
            ...seq(stages, (j) => "k" + (j + 1) + " для v"),
            "Ориентир u",
            "Ориентир v",
          ]
        : []),
    );
    d.rows.forEach(([x, y, z, err], i) => {
      const k = i + 5,
        p = k - 1;
      const inc = (j: number) => {
        const a = (q: number) => col(6 + j * stages + q) + p;
        return stages === 1
          ? a(0)
          : stages === 2
            ? "(" + a(0) + "+" + a(1) + ")/2"
            : "(" + a(0) + "+2*" + a(1) + "+2*" + a(2) + "+" + a(3) + ")/6";
      };
      const part = (j: number) =>
        seq(stages, (q) => {
          const half = stages === 4 && q < 3 ? "/2" : "";
          const next = (c: string, offset: string) =>
            q ? "(" + c + k + "+" + offset + k + half + ")" : c + k;
          const a = next("A", "E"),
            b = next("B", col(5 + q)),
            c = next("C", col(5 + stages + q));
          return F(
            "E5*" +
              render(parse(j ? v.g : v.f, pair ? "tuv" : "xy"), {
                x: a,
                y: b,
                t: a,
                u: b,
                v: c,
              }),
          );
        });
      const u = col(6 + 2 * stages) + k,
        w = col(7 + 2 * stages) + k;
      row([
        x,
        i ? F("B" + p + "+" + inc(0), y) : y,
        pair && i ? F("C" + p + "+" + inc(1), z) : z,
        F(
          pair
            ? "SQRT((B" + k + "-" + u + ")^2+(C" + k + "-" + w + ")^2)"
            : "ABS(B" + k + "-C" + k + ")",
          err,
        ),
        i ? F("E5") : h,
        ...(k === last
          ? seq(stages * (pair ? 2 : 1), () => undefined)
          : [...part(0), ...(pair ? part(1) : [])]),
        ...(pair ? d.custom!.refs[i] : []),
      ]);
    });
    return out(pair ? ["B" + last, "C" + last] : ["B" + last], "D" + last);
  }
}
