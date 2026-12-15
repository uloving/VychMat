import { useState } from "react";
import { fmt } from "../course";
import type { Draft } from "../custom";

// Решаем небольшие системы нормальных уравнений с выбором ведущей строки.
function solve(a: number[][]) {
  const n = a.length;
  for (let j = 0; j < n; j++) {
    let p = j;
    for (let i = j + 1; i < n; i++)
      if (Math.abs(a[i][j]) > Math.abs(a[p][j])) p = i;
    [a[p], a[j]] = [a[j], a[p]];
    const divisor = a[j][j];
    a[j] = a[j].map((v) => v / divisor);
    for (let i = 0; i < n; i++)
      if (i !== j) {
        const m = a[i][j];
        a[i] = a[i].map((v, k) => v - m * a[j][k]);
      }
  }
  return a.map((r) => r[n]);
}
export function fits(v: Draft) {
  const x = v.xs.split(" ").map(Number),
    y = v.ys.split(" ").map(Number),
    n = x.length,
    h = x[1] - x[0];
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  const m = solve(
    range(n).map((i) => [
      ...range(n).map((j) =>
        i === 0 || i === n - 1
          ? Number(i === j)
          : i === j
            ? 4
            : Math.abs(i - j) === 1
              ? 1
              : 0,
      ),
      i === 0 || i === n - 1
        ? 0
        : (6 * (y[i + 1] - 2 * y[i] + y[i - 1])) / h ** 2,
    ]),
  );
  const spline = (z: number, cubic: boolean) => {
    const i = Math.max(0, Math.min(n - 2, Math.floor((z - x[0]) / h))),
      b = (z - x[i]) / h,
      a = 1 - b;
    return (
      y[i] * a +
      y[i + 1] * b +
      (cubic
        ? (h * h * ((a ** 3 - a) * m[i] + (b ** 3 - b) * m[i + 1])) / 6
        : 0)
    );
  };
  const norm = (a: number) => ((a - x[0]) / (x[n - 1] - x[0])) * 2 - 1;
  const power = (j: number, weight = false) =>
    x.reduce((s, a, i) => s + norm(a) ** j * (weight ? y[i] : 1), 0);
  const models = [
    (z: number) => spline(z, false),
    (z: number) => spline(z, true),
    ...[1, 2, 3].map((d) => {
      const c = solve(
        range(d + 1).map((i) => [
          ...range(d + 1).map((j) => power(i + j)),
          power(i, true),
        ]),
      );
      return (z: number) => c.reduce((s, a, j) => s + a * norm(z) ** j, 0);
    }),
  ];
  return models.map((f, i) => ({
    name: [
      "Линейный сплайн",
      "Кубический сплайн",
      "Прямая",
      "Полином 2-й степени",
      "Полином 3-й степени",
    ][i],
    value: f(+v.at),
    q: x.reduce((s, z, k) => s + (y[k] - f(z)) ** 2, 0),
    f,
  }));
}
export function Models({ v }: { v: Draft }) {
  const [active, pick] = useState(1),
    models = fits(v),
    x = v.xs.split(" ").map(Number),
    y = v.ys.split(" ").map(Number);
  const X = (z: number) => 70 + (480 * (z - x[0])) / (x.at(-1)! - x[0]),
    Y = (z: number) =>
      195 - (160 * (z - Math.min(...y))) / (Math.max(...y) - Math.min(...y));
  return (
    <details>
      <summary>Сплайны и полиномы из задания</summary>
      <p>
        Выберите строку для просмотра кривой. Q — сумма квадратов отклонений в
        узлах. У кубического сплайна вторые производные на обоих концах равны
        нулю.
      </p>
      <svg viewBox="0 0 600 245" width="100%">
        <path d="M70 20V210H560" fill="none" stroke="currentColor" />
        <polyline
          fill="none"
          stroke="#229cba"
          strokeWidth="3"
          points={Array.from({ length: 161 }, (_, i) => {
            const a = x[0] + ((x.at(-1)! - x[0]) * i) / 160;
            return X(a) + "," + Y(models[active].f(a));
          }).join(" ")}
        />
        {x.map((a, i) => (
          <circle key={i} cx={X(a)} cy={Y(y[i])} fill="currentColor" r="4" />
        ))}
        <circle
          cx={X(+v.at)}
          cy={Y(models[active].value)}
          fill="#ec8633"
          r="7"
        />
        <g fill="currentColor">
          <text x="4" y="40">
            {fmt(Math.max(...y))}
          </text>
          <text x="4" y="200">
            {fmt(Math.min(...y))}
          </text>
          <text x="64" y="232">
            {x[0]}
          </text>
          <text x="530" y="232">
            {x.at(-1)}
          </text>
          <text x={X(+v.at)} y="232">
            {v.at}
          </text>
        </g>
      </svg>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Модель</th>
              <th>Значение при x = {v.at}</th>
              <th>Q</th>
            </tr>
          </thead>
          <tbody>
            {models.map((m, i) => (
              <tr key={i}>
                <td>
                  <button
                    className={
                      "btn btn-small " + (i === active ? "btn-primary" : "")
                    }
                    onClick={() => pick(i)}
                  >
                    {m.name}
                  </button>
                </td>
                <td>{fmt(m.value)}</td>
                <td>{fmt(m.q < 1e-20 ? 0 : m.q)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
