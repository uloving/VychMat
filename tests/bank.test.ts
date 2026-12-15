import { it, expect } from "vitest";
import { bankEntries, sizes, findBank } from "../src/bank/data";
import { fits } from "../src/bank/Models";
import { compareTask } from "../src/race";
import { solve, compileExpression } from "../src/core";
import { forClassic, forLab } from "../src/taskMethods";
import { custom } from "../src/custom";
import type { MethodId } from "../src/types";
for (let l = 2; l <= 6; l++)
  for (let n = 1; n <= sizes[l - 1]; n++)
    it("Банк ЛР " + l + " вариант " + n, () => {
      const tasks = bankEntries(l, n);
      expect(tasks.length).toBeGreaterThan(0);
      for (const e of tasks) {
        expect(findBank(e.id)).toEqual(e);
        if (l === 2) {
          const f = compileExpression(e.v.f);
          expect(forClassic(e, "isolation").b).toEqual(10);
          expect(f(+e.v.a) * f(+e.v.b)).toBeLessThan(0);
        }
        if (l === 5) {
          const m = fits(e.v);
          expect(m[1].q).toBeLessThan(1e-10);
          expect(m[4].q).toBeLessThanOrEqual(m[3].q + 1e-10);
        }
        if (/^\d+$/.test(e.origin))
          expect(
            custom(e.t, +e.origin, forLab(e, +e.origin)).rows.length,
          ).toBeGreaterThan(0);
        else {
          const r = solve(e.origin as MethodId, forClassic(e, e.origin));
          if (l === 3 && e.origin === "gauss" && [7, 16].includes(n)) {
            expect(r.status).toBe("failed");
            continue;
          }
          expect(r.status, r.message).not.toBe("failed");
        }
        const result = compareTask(e);
        expect(result.rows.length).toBeGreaterThan(0);
      }
    });
