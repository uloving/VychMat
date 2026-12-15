import { it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { solve, topics } from "../src/course";
import { pieces } from "../src/terms";
import { StudyPlot, detail } from "../src/StudyPlot";
import { Walk } from "../src/Walk";
import { address } from "../src/StepFile";
import { CheckIdea } from "../src/CheckIdea";
import { labBook } from "../src/books";
topics.forEach(([topic, ...items], t) =>
  items.forEach((name, m) =>
    it(topic + " · " + name, () => {
      const n = [3, 2, -14, 10, 12.5, 11, 3, 16, 6][t],
        d = solve(t, m, n);
      for (const i of [0, d.rows.length - 1]) {
        const s = { t, m, d, i };
        const html = renderToStaticMarkup(
          <>
            <StudyPlot {...s} overview={false} pick={() => {}} />
            <Walk {...s} idx={i} />
            <CheckIdea t={t} m={m} />
          </>,
        );
        expect(html).not.toMatch(/NaN|undefined|Infinity/);
        expect(detail(s)).toHaveLength(3);
        const sheet = labBook(t, m, n, undefined, i).worksheets[0];
        expect(sheet.getCell(address(s).where).value).toBeDefined();
      }
    }),
  ),
);
it("Вклады измерений воспроизводят значение полинома", () => {
  for (let m = 0; m < 3; m++)
    for (let n = 5; n <= 20; n += 0.5) {
      const d = solve(4, m, n);
      expect(pieces(d.ref, n, m).at(-1)?.total).toBeCloseTo(d.dots[0][1], 9);
    }
});
it("Шаги сетки из методички", () => {
  for (const n of [11, 22, 33, 44, 55]) {
    const d = solve(5, 2, n);
    expect(d.step).toBe(11);
    expect(d.rows.at(-1)?.[0]).toBeCloseTo(1.8);
  }
});
