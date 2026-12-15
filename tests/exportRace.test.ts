import { it, expect } from "vitest";
import JSZip from "jszip";
import { comparisonBytes } from "../src/exportRace";
import { compareTask } from "../src/race";
import { defaultDraft } from "../src/CustomEditor";
for (let t = 0; t < 9; t++)
  it("Excel · сравнение " + t, async () => {
    const e = {
      id: "a",
      t,
      name: "Вариант & пример",
      origin: "0",
      v: defaultDraft(t, 0),
    };
    const d = compareTask(e);
    const zip = await JSZip.loadAsync(await comparisonBytes(e, d));
    const read = (name: string) => zip.file(name)!.async("string");
    const sheet = (n: number) => read("xl/worksheets/sheet" + n + ".xml");
    const summary = await sheet(1);
    expect(summary).toContain("<drawing r:id=");
    expect(summary).toContain("!B");
    expect(await read("[Content_Types].xml")).toContain("drawingml.chart+xml");
    expect(await read("xl/charts/chart1.xml")).toContain("$B$5");
    expect(await read("xl/charts/chart2.xml")).toContain("$C$5");
    for (let j = 0; j < d.rows.length; j++)
      expect(await sheet(j + 2)).toContain("<f>");
    if (t === 1 || t === 2)
      expect(await read("xl/charts/chart4.xml")).toContain("lineChart");
  });
it("Точный ответ и вторая компонента", async () => {
  const e = {
    id: "a",
    t: 2,
    name: "Матрица",
    origin: "0",
    v: { matrix: "2 1\n1 3", rhs: "4 7", vector: "1 2" },
  };
  const zip = await JSZip.loadAsync(
    await comparisonBytes(e, compareTask(e), 1, [1, 2]),
  );
  expect(await zip.file("xl/worksheets/sheet1.xml")!.async("string")).toContain(
    "!C",
  );
  expect(await zip.file("xl/worksheets/sheet2.xml")!.async("string")).toContain(
    "!B13",
  );
});
