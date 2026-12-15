import { useState } from "react";
import { Formula } from "../components/Formula";
import { parse, evaluate, tex } from "../mathInput";
import { fmt } from "../course";

const poly = "abs(x^2-5*abs(x)+6)";
const single = [
  "5*sin(x)",
  "exp(x)",
  "abs(x-1)",
  "cos(x-1)",
  "exp(-x)",
  "abs(x^2-1)",
  "abs(cos(x))",
  "sqrt(x-1)",
  "x^2-5*x+6",
  "x^3",
  "-x^2",
  poly,
  "x*sin(x)^2",
  "2*x+1",
  "abs(2*abs(x)-1)",
];
const piece = [
  ["x^3", "x-1"],
  ["abs(x-1)", "x^2"],
  ["abs(x)", "sin(x)"],
  ["abs(x-1)", "exp(x)"],
  ["abs(x)", "x^3"],
  ["exp(x)", "sqrt(x^2-1)"],
  [poly, "sin(3*x)"],
  ["cos(x)", "x^2-1"],
  ["abs(x-1)", "x^2"],
  ["abs(x^2-6*x+8)", "x+1"],
  ["x-1", poly],
  ["x^3", "-x"],
  ["-x-1", "2^x"],
  [poly, "cos(3*x)"],
];
const equations = [
  ["2^x+5*x-3", "3*x^4+4*x^3-12*x^2-5"],
  ["0.5^x+1-(x-2)^2", "(x-3)*cos(x)-1"],
  ["atan(x)-1/(3*x^3)", "2*x^3-9*x^2-60*x+1"],
  ["ln(-x)/ln(2)*(x+2)+1", "sin(x+pi/3)-0.5*x"],
  ["5^x+3*x", "x^4-x-1"],
  ["x^2-2+0.5^x", "(x-1)^2*ln(x+11)/ln(10)-1"],
  ["2*exp(x)-5*x-2", "2*x^4-x^2-10"],
  ["x*ln(x+1)/ln(3)-1", "cos(x+0.5)-x^3"],
  ["3^(x-1)-2-x", "3*x^4+8*x^3+6*x^2-10"],
  ["(x-4)^2*ln(x-3)/ln(0.5)+1", "5*sin(x)-x"],
  ["2*atan(x)-1/(2*x^3)", "x^4-18*x^2+6"],
  ["x^2*2^x-1", "tan(x)-x-1"],
  ["0.5^x-1-(x+2)^2", "x^2*cos(2*x)+1"],
  ["5^x-6*x-3", "x^4-x^3-2*x^2+3*x-3"],
  ["2*x^2-0.5^x-3", "x*ln(x+1)/ln(10)-1"],
  ["atan(x-1)+2*x", "3*x^4+4*x^3-12*x^2+1"],
  ["(x-2)^2*2^x-1", "x^2-20*sin(x)"],
  ["3*x^4-8*x^3-18*x^2+2", "2*sin(x+pi/3)-0.5*x-1"],
  ["3^x+2*x-2", "2*x^4-4*x^3+8*x^2-1"],
  ["2*atan(x)-3*x+2", "2*x^4+8*x^3+8*x^2-1"],
];
const fact = (i: number): number => (i < 2 ? 1 : i * fact(i - 1));
type Series = [string, number, number, boolean, (k: number) => number];
const list: Series[] = [
  ["2/i!", 1, 10, false, (i) => 2 / fact(i)],
  ["i²/(i²+2i+3)", 1, 52, true, (i) => (i * i) / (i * i + 2 * i + 3)],
  ["(2+1/i!)", 1, 10, true, (i) => 2 + 1 / fact(i)],
  ["(i+1)/(i+2)", 2, 100, true, (i) => (i + 1) / (i + 2)],
  ["(1−1/i!)²", 2, 10, true, (i) => (1 - 1 / fact(i)) ** 2],
  ["(−1)^i/((2i+1)i)", 1, 10, false, (i) => (-1) ** i / ((2 * i + 1) * i)],
  ["1/i!", 1, 10, false, (i) => 1 / fact(i)],
  [
    "∏ (j от 1 до 10) sin(i·j²)",
    1,
    15,
    false,
    (i) =>
      Array.from({ length: 10 }, (_, k) => Math.sin(i * (k + 1) ** 2)).reduce(
        (a, b) => a * b,
      ),
  ],
  ["1/(2i+1)²", 1, 10, false, (i) => 1 / (2 * i + 1) ** 2],
  ["(−1)^(i+1)/(i(i+1))", 1, 10, false, (i) => (-1) ** (i + 1) / (i * (i + 1))],
  ["1/i⁵", 1, 10, false, (i) => 1 / i ** 5],
  ["1/i", 1, 10, false, (i) => 1 / i],
  ["x²/(i²+2x+3)", 1, 10, true, (i) => 25 / (i * i + 13)],
  ["x^i/i!", 1, 10, false, (i) => 5 ** i / fact(i)],
  ["(1/i! + √|x|)", 1, 10, false, (i) => 1 / fact(i) + Math.sqrt(5)],
  ["(x+cos(ix))/2^i", 1, 10, false, (i) => (5 + Math.cos(5 * i)) / 2 ** i],
  ["(1+sin(ix)/i!)", 1, 10, true, (i) => 1 + Math.sin(5 * i) / fact(i)],
  ["x/i⁵", 1, 10, false, (i) => 5 / i ** 5],
];
const first = [
  0, 1, 2, 3, 4, 1, 5, 6, 4, 7, 1, 8, 9, 3, 10, 7, 11, 9, 6, 3, 10, 8,
];
const second = [
  12, 13, 5, 14, 15, 15, 12, 12, 13, 12, 14, 15, 16, 13, 14, 13, 14, 17, 16, 13,
  16, 15,
];
function SeriesView({ index }: { index: number }) {
  const [s, a, b, prod, f] = list[index];
  let total = prod ? 1 : 0;
  const rows = Array.from({ length: b - a + 1 }, (_, j) => {
    const i = j + a;
    total = prod ? total * f(i) : total + f(i);
    return [i, f(i), total];
  });
  return (
    <details>
      <summary>
        {prod ? "Произведение" : "Сумма"} · i от {a} до {b} · {s}
      </summary>
      <p>
        Ответ ≈ <strong>{fmt(total)}</strong>
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>i</th>
              <th>Член</th>
              <th>Накоплено</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]}>
                {r.map((v, i) => (
                  <td key={i}>{fmt(v)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
function curve(s: string) {
  const key = s.includes("atan(x-1)") ? "x-1" : "x";
  const source = s.replace("atan(" + key + ")", "z");
  const tree = parse(source, "xz");
  return {
    label: tex(source, "xz").replace("z", "\\arctan(" + key + ")"),
    f: (x: number) => {
      try {
        return evaluate(tree, { x, z: Math.atan(key === "x" ? x : x - 1) });
      } catch {
        return NaN;
      }
    },
  };
}
export function Plot({
  fn,
  domain = [-4, 4],
  cut = 0,
}: {
  fn: (x: number) => number;
  domain?: number[];
  cut?: number;
}) {
  const [k, set] = useState(200);
  const [a, b] = domain;
  const pts = Array.from({ length: 401 }, (_, i) => {
    const x = a + ((b - a) * i) / 400;
    return [x, fn(x)];
  });
  const vs = pts
    .map((p) => Math.abs(p[1]))
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const top = Math.max(1, vs[Math.floor(vs.length * 0.95)] * 1.1);
  const X = (x: number) => 64 + (536 * (x - a)) / (b - a),
    Y = (y: number) => 125 - (y / top) * 100;
  const [x, y] = pts[k];
  let path = "",
    start = true;
  for (const [x, y] of pts) {
    if (!Number.isFinite(y) || Math.abs(y) > top) {
      start = true;
      continue;
    }
    if (cut === 1 && x === 0) start = true;
    path += (start ? "M" : "L") + X(x) + " " + Y(y);
    start = cut === -1 && x === 0;
  }
  return (
    <div>
      <svg
        viewBox="0 0 640 265"
        width="100%"
        role="img"
        aria-label="График функции"
      >
        <path
          d={"M64 125H605 M" + X(0) + " 20V230"}
          stroke="currentColor"
          opacity=".55"
        />
        <g fill="currentColor" fontSize="16">
          <text x="5" y="24">
            {fmt(+top.toPrecision(2))}
          </text>
          <text x="4" y="228">
            {fmt(-Number(top.toPrecision(2)))}
          </text>
          <text x="48" y="128">
            0
          </text>
          <text x="62" y="255">
            {a.toFixed(2)}
          </text>
          <text x="566" y="255">
            {b.toFixed(2)}
          </text>
          <text x="617" y="130">
            x
          </text>
        </g>
        <path d={path} fill="none" stroke="#299fbe" strokeWidth="3" />
        {Number.isFinite(y) && Math.abs(y) <= top && (
          <circle cx={X(x)} cy={Y(y)} fill="#ea8528" r="6" />
        )}
      </svg>
      <input
        aria-label="Точка графика"
        type="range"
        min="0"
        max="400"
        value={k}
        onChange={(ev) => set(+ev.target.value)}
      />
      <p>
        x = {fmt(x)} ·{" "}
        {Number.isFinite(y)
          ? "y ≈ " + fmt(y) + (Math.abs(y) > top ? " (вне масштаба)" : "")
          : "Значение не определено"}
      </p>
    </div>
  );
}
export function Intro({ no }: { no: number }) {
  const j = no - 1,
    [l, r] = piece[j % 14],
    a = curve(l),
    b = curve(r),
    one = curve(single[j % 15]);
  return (
    <div className="shelf-grid">
      <article className="panel">
        <h3>1 · График в Excel</h3>
        <Formula tex={"y=" + one.label} block />
        <Plot fn={one.f} />
      </article>
      <article className="panel">
        <h3>2 · Кусочная функция</h3>
        <Formula
          block
          tex={
            "y=\\begin{cases}" +
            a.label +
            ",&x" +
            (j % 14 === 9 ? "\\le" : "<") +
            "0\\\\" +
            b.label +
            ",&x" +
            (j % 14 === 9 ? ">" : "\\ge") +
            "0\\end{cases}"
          }
        />
        <Plot
          fn={(x) => ((j % 14 === 9 ? x <= 0 : x < 0) ? a.f(x) : b.f(x))}
          cut={j % 14 === 9 ? -1 : 1}
        />
      </article>
      <article className="panel">
        <h3>3 · Суммы и произведения</h3>
        <p>
          В Mathcad задайте n = 10 и x = 5. Раскройте выражение для проверки
          своего расчёта. Индекс обозначен i.
        </p>
        <SeriesView index={first[j]} />
        <SeriesView index={second[j]} />
        {no === 1 && (
          <p>
            В первой строке множитель 2 на снимке размыт. Здесь использовано
            2/i!.
          </p>
        )}
        {no === 3 && (
          <p>
            В правой сумме на листе смешаны i и k. Для расчёта используем один
            индекс.
          </p>
        )}
      </article>
      {j < 20 ? (
        equations[j].map((s, i) => {
          const f = curve(s);
          return (
            <article key={s} className="panel">
              <h3>4.{i + 1} · График в Mathcad</h3>
              <Formula block tex={f.label + "=0"} />
              <Plot
                fn={f.f}
                domain={
                  i && no === 2
                    ? [-2 * Math.PI, 2 * Math.PI]
                    : i && no === 12
                      ? [-Math.PI / 2 + 0.001, Math.PI / 2 - 0.001]
                      : [0, 6].includes(no) || (no === 10 && !i)
                        ? [-1, 7]
                        : [-5, 5]
                }
              />
            </article>
          );
        })
      ) : (
        <p>В таблице 1.2 на фото есть только варианты 1–20.</p>
      )}
    </div>
  );
}
