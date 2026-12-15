import type { Entry } from "./Shelf";
import { book, downloadBook, page } from "./books";
import { type compareTask, hints, labels } from "./race";
import { methodSheet, col, F } from "./raceSheets";
import { charts, type Chart } from "./excelCharts";
type Comparison = ReturnType<typeof compareTask>;
export async function comparisonBytes(
  e: Entry,
  { rows, reference, skipped }: Comparison,
  component = 0,
  exact?: number[],
) {
  const b = book(),
    { s, head, note, row } = page(b, "Сводка", "Сравнение методов · " + e.name);
  [32, 18, 23, 17, 20, 34].forEach((w, i) => (s.getColumn(i + 1).width = w));
  s.views = [{ state: "frozen", ySplit: 4, showGridLines: false }];
  s.getRow(1).height = e.name.length > 65 ? 58 : 38;
  const title = exact ? "Абсолютная погрешность" : labels[e.t];
  const y = [
    "Число",
    "Корень x",
    "x" + (component + 1),
    "Интеграл",
    "y(" + e.v.at + ")",
    "y(" + e.v.b + ")",
    ["x", "y"][component],
    ["u", "v"][component],
    "y в среднем узле",
  ][e.t];
  const names = rows.map((r) =>
    r.name.replace("Метод хорд с закреплённым концом", "Метод хорд"),
  );
  const values = rows.map((r) => r.value[component]);
  const metric = rows.map((r) =>
    exact
      ? Math.max(...r.value.map((x, j) => Math.abs(x - exact[j])))
      : r.metric,
  );
  note(
    exact
      ? "Сравниваем с заданным ответом. Для вектора берём максимальную абсолютную разность по всем компонентам."
      : hints[e.t],
  );
  note(
    "Подробные формулы — на вкладках методов. Число шагов и сетка зафиксированы при экспорте. Контрольные значения взяты из приложения.",
  );
  head("Метод", y, title, "Итерации", "Расчёт", "Статус при экспорте");
  s.getRow(4).height = 46;
  const target = rows.length + 6;
  const sheets = rows.map((r, i) => {
    const o = methodSheet(b, e, r, reference),
      w = o.sheet;
    const prefix = "'" + w.name.replace(/'/g, "''") + "'!";
    const k = w.rowCount + 1;
    const a = o.answers.map((_, j) => col(2 + j) + k);
    const delta = exact
      ? "MAX(" +
        a
          .map((x, j) => "ABS(" + x + "-'Сводка'!B" + (target + j) + ")")
          .join(",") +
        ")"
      : o.metric;
    const end = w.addRow([
      "Ответ",
      ...o.answers.map((x, j) => F(x, r.value[j])),
    ]);
    const check = w.addRow([
      title,
      metric[i] === undefined ? "Нет ориентира" : F(delta, metric[i]),
      ...(o.count ? ["Итерации", F(o.count, r.iterations)] : []),
    ]);
    for (const line of [end, check]) {
      line.height = 42;
      line.eachCell((c) => {
        c.font = { bold: true, color: { argb: "FF203F39" } };
        c.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFEAF5CC" },
        };
        c.alignment = { wrapText: true, vertical: "middle" };
      });
    }
    w.views = [
      { state: "frozen", ySplit: Math.min(4, k - 1), showGridLines: false },
    ];
    for (let j = 1; j <= w.columnCount; j++)
      w.getColumn(j).width = j === 1 ? 28 : 19;
    w.getRow(1).height = 42;
    const summary = row([
      names[i],
      F(prefix + a[component], values[i]),
      metric[i] === undefined
        ? undefined
        : F(prefix + "B" + (k + 1), metric[i]),
      o.count ? F(prefix + "D" + (k + 1), r.iterations) : undefined,
      r.work ?? "Итерационный",
      r.notice ?? "Вычислено",
    ]);
    s.getRow(summary).height = r.notice
      ? Math.max(58, Math.ceil(r.notice.length / 29) * 17)
      : 38;
    s.getCell("B" + summary).numFmt = "General";
    if (r.notice)
      s.getCell("F" + summary).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFFFE2AA" },
      };
    s.getCell("C" + summary).numFmt = "0.00000E+00;[Red]-0.00000E+00;0";
    s.getCell("D" + summary).numFmt = "0";
    return { ...o, prefix };
  });
  if (exact) {
    note("Точный ответ для проверки");
    exact.forEach((v, i) => row(["Компонента " + (i + 1), v], "input"));
  }
  if (skipped.length) {
    note("Вне сравнения");
    for (const r of skipped) note(r.name + " · " + r.reason);
  }
  const range = (c: string) =>
    "'Сводка'!$" + c + "$5:$" + c + "$" + (rows.length + 4);
  const graphs: Chart[] = [];
  const bar = (title: string, c: string, v: (number | undefined)[]) => {
    if (v.some((x) => x !== undefined))
      graphs.push({
        title,
        labels: names,
        categories: range("A"),
        data: [{ name: title, range: range(c), values: v }],
      });
  };
  bar("Ответ · " + y, "B", values);
  bar(title, "C", metric);
  bar(
    "Число итераций",
    "D",
    rows.map((r) => r.iterations),
  );
  const indices = rows
    .map((_, i) => i)
    .filter((i) => sheets[i].history?.length);
  if (indices.length) {
    const hist = page(b, "Сходимость", "Модуль невязки на каждой итерации");
    hist.head("Итерация", ...indices.map((i) => names[i]));
    const len = Math.max(...indices.map((i) => sheets[i].history!.length));
    for (let i = 0; i < len; i++)
      hist.row([
        i + 1,
        ...indices.map((j) => {
          const o = sheets[j],
            f = o.history?.[i];
          return f
            ? F(
                f.replace(/[A-Z]+[0-9]+/g, (x) => o.prefix + x),
                rows[j].history?.[i],
              )
            : undefined;
        }),
      ]);
    const ref = (c: string) =>
      "'Сходимость'!$" + c + "$3:$" + c + "$" + (len + 2);
    graphs.push({
      line: true,
      title: "Невязка по итерациям",
      labels: Array.from({ length: len }, (_, i) => String(i + 1)),
      categories: ref("A"),
      data: indices.map((j, i) => ({
        name: names[j],
        range: ref(col(i + 2)),
        values: rows[j].history!,
      })),
    });
  }
  const start = s.rowCount + 1;
  for (let i = 0; i < 15 * Math.ceil(graphs.length / 2); i++)
    s.getRow(start + i + 1).height = 17;
  s.pageSetup.printArea = "A1:F" + s.rowCount;
  return charts(await b.xlsx.writeBuffer(), graphs, start);
}
export async function exportRace(
  e: Entry,
  d: Comparison,
  c: number,
  exact?: number[],
) {
  downloadBook(
    await comparisonBytes(e, d, c, exact),
    "Сравнение — " + e.name.replace(/[\\/:*?"<>|]/g, "-"),
  );
}
