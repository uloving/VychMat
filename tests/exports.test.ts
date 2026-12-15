import { expect, it } from "vitest";
import { labBook, methodBook } from "../src/books";
import { solve } from "../src/core";
import { defaultInput } from "../src/components/MethodWorkspace";
import { topics } from "../src/course";
for (const method of ["jacobi", "seidel"] as const)
  it("Ссылки на итерации " + method, () => {
    const s = methodBook(defaultInput, [solve(method, defaultInput)])
      .worksheets[0];
    expect(s.getCell("C9").formula).toContain(
      method === "seidel" ? "B9" : "B8",
    );
    expect(s.getCell("B9").result).toBe(2);
    expect(JSON.stringify(s.getSheetValues())).not.toContain("expression");
    expect(s.getCell("C9").result).toBeCloseTo(
      method === "seidel" ? 5 / 3 : 7 / 3,
    );
  });
topics.forEach((list, t) =>
  list.slice(1).forEach((label, m) =>
    it("Книга " + list[0] + " " + label, async () => {
      const b = labBook(t, m, [3, 2, -14, 10, 12.5, 11, 3, 16, 6][t]);
      let formulas = 0;
      b.worksheets[0].eachRow((r) =>
        r.eachCell((c) => {
          if (c.formula) {
            formulas++;
            expect(c.formula).not.toMatch(/undefined|NaN|#REF!|@/);
          }
        }),
      );
      expect(formulas).toBeGreaterThan(0);
      expect((await b.xlsx.writeBuffer()).byteLength).toBeGreaterThan(3000);
    }),
  ),
);
it("Пользовательские измерения переносятся в книгу", () => {
  const s = labBook(4, 3, 15, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).worksheets[0];
  expect(s.getCell("B6").value).toBe(1);
  expect(s.getCell("C8").result).toBeCloseTo(3);
});
