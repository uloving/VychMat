import { pieces } from "./terms";
import { useId, useState } from "react";
import { fmt, solve, type P } from "./course";
import "./StudyPlot.css";
export type Study = {
  t: number;
  m: number;
  d: ReturnType<typeof solve>;
  i: number;
};
const blue = "var(--sky)",
  green = "var(--leaf)",
  hot = "var(--fire)";
const short = (v: number) => fmt(+v.toPrecision(5));
export function detail({ t, m, d, i }: Study) {
  const [x, y, z, w] = d.rows[i],
    p = d.rows[i - 1];
  switch (t) {
    case 0:
      return [
        d.custom
          ? "Исходное число|" + d.custom.values.number
          : "Точное число|√2 ≈ 1,41421356",
        "Записали|" + fmt(y),
        "Ошибка|" + fmt(z),
      ];
    case 1:
      return [
        "Первая точка|x = " + fmt(d.dots[0][0]),
        "Вторая точка|x = " + fmt(d.dots[1][0]),
        "На оси x|" + fmt(y),
      ];
    case 2:
      return ["Нужно|" + fmt(y), "Получили|" + fmt(z), "Разность|" + fmt(w)];
    case 3:
      return [
        "Уже набрали|" + fmt(p?.[3] ?? 0),
        "Добавляем|+ " + fmt(z),
        "Площадь сейчас|" + fmt(w),
      ];
    case 4: {
      if (m >= 3)
        return [
          "Измерение|" + fmt(y),
          "Прогноз|" + fmt(z),
          "Отклонение|" + fmt(w),
        ];
      const a = pieces(d.ref, d.dots[0][0], m)[i];
      return [
        (m === 1 ? "Множитель" : "Вес узла") + "|" + fmt(a.weight),
        "Слагаемое|" + fmt(a.term),
        "Сумма сейчас|" + fmt(a.total),
      ];
    }
    case 5:
      return [
        "Было|" + fmt(p?.[1] ?? y),
        "Прибавили|" + fmt(y - (p?.[1] ?? y)),
        "y при x = " + short(x) + "|" + fmt(y),
      ];
    case 6:
      return ["x|" + fmt(y), "y|" + fmt(z), "Невязка|" + fmt(w)];
    case 7:
      if (d.custom)
        return ["u|" + fmt(y), "v|" + fmt(z), "Расхождение|" + fmt(w)];
      return [
        "Время|" + fmt(x),
        "Радиус|" + fmt(w),
        "Отклонение|" + fmt(w - 1),
      ];
    default:
      return [
        (d.custom ? "Ориентир|" : "Точно|") + fmt(z),
        "По сетке|" + fmt(y),
        "Ошибка|" + fmt(w),
      ];
  }
}
export function StudyPlot(
  props: Study & { pick: (i: number) => void; overview: boolean },
) {
  const { t, m, d, i, pick, overview } = props;
  const uid = useId().replace(/:/g, ""),
    [view, V] = useState(0),
    [factor, F] = useState(1),
    [hover, H] = useState(-1);
  const r = d.rows[i],
    prev = d.rows[i - 1],
    len = d.rows.length,
    j = hover >= 0 && hover < len ? hover : i;
  const [x, y, z, w] = r;
  const refFn = d.custom?.fn ?? ((v: number) => (2 * v + 2) / Math.hypot(1, v));
  const areas = d.areas,
    fit = t === 4,
    quad = t === 3,
    orbit = t === 7,
    err = view === 2,
    close = view === 1;
  const labels = [
    "число знаков",
    "x",
    "уравнение",
    "x",
    "x",
    "x",
    "x",
    "u",
    "x",
  ];
  const errorLabel = [
    "",
    "",
    "Разность",
    d.custom ? "Вклад − ориентир" : "Ошибка площади",
    "Измерение − прогноз",
    "Расчёт − ориентир",
    "Макс. невязка",
    d.custom ? "Расхождение" : "Радиус − 1",
    d.custom ? "Расчёт − ориентир" : "Расчёт − sin x",
  ][t];
  const deviations = d.rows.map(([a, b, c, e], k) => {
    const primitive = (u: number) => 2 * (Math.hypot(1, u) + Math.asinh(u));
    return [
      quad ? k + 1 : a,
      quad
        ? c - (d.custom?.samples[k] ?? primitive(b) - primitive(a))
        : t === 7
          ? d.custom
            ? e
            : e - 1
          : t === 5 || t === 8
            ? b - c
            : (e ?? 0),
    ];
  });
  const points = err
    ? deviations
    : t === 6
      ? d.dots
      : fit
        ? d.ref
        : quad
          ? d.rows.map(([a, b], k) => [(a + b) / 2, d.areas[k][9][1]])
          : t === 1
            ? [d.dots[2]]
            : d.line;
  let focus = points[t === 1 ? 0 : i],
    before = i > 0 ? points[i - 1] : undefined;
  let all = err
    ? [...points, [points[0][0], 0]]
    : [...d.ref, ...d.line, ...d.dots, ...(quad && !close ? areas.flat() : [])];
  const [u, v] = focus;
  if (close) {
    if (quad) all = [...areas[i].slice(1, -1), [x, refFn(x)], [y, refFn(y)]];
    else if (fit)
      all = [
        focus,
        [x, z],
        ...d.line.filter((a) => Math.abs(a[0] - x) < (m >= 3 ? 1.5 : 4)),
      ];
    else if (t === 6)
      all = [
        focus,
        d.custom
          ? d.dots.at(-1)!
          : [Math.sqrt((Math.sqrt(5) - 1) / 2), (Math.sqrt(5) - 1) / 2],
        ...(before ? [before] : []),
      ];
    else if (orbit)
      all = [
        focus,
        d.custom?.refs[i] ?? [Math.cos(x), -Math.sin(x)],
        before ?? points[1],
      ];
    else if (t === 0) all = [focus, [x, 0], before ?? points[1] ?? [x + 1, 0]];
    else if (t !== 1)
      all = [
        focus,
        [x, z],
        before ?? points[1],
        ...(i ? [[d.rows[i - 1][0], d.rows[i - 1][2]]] : []),
      ];
  }
  const L = 100,
    R = 724,
    T = 37,
    B = 326;
  const bounds = (k: number) => {
    const a = all.map((p) => p[k]),
      lo = Math.min(...a),
      hi = Math.max(...a),
      mid = (lo + hi) / 2;
    return [mid, Math.max((hi - lo) * 0.58, hi === lo ? 0.5 : 1e-12)];
  };
  const [cx, rx] = bounds(0),
    [cy, ry] = bounds(1),
    square = !err && (orbit || t === 6);
  let dx = square ? Math.max(rx, (ry * (R - L)) / (B - T)) : rx,
    dy = square ? (dx * (B - T)) / (R - L) : ry;
  const mx = factor === 1 ? cx : u,
    my = factor === 1 ? cy : v;
  dx /= factor;
  dy /= factor;
  const X = (a: number) => L + (R - L) * (0.5 + (a - mx) / (2 * dx)),
    Y = (a: number) => B - (B - T) * (0.5 + (a - my) / (2 * dy));
  const ticks = (mid: number, radius: number, k: number) => {
    const raw = (2 * radius) / k,
      b = 10 ** Math.floor(Math.log10(raw)),
      step = b * ([1, 2, 2.5, 5, 10].find((v) => v >= raw / b) ?? 10);
    return Array.from(
      { length: k + 2 },
      (_, q) => (Math.ceil((mid - radius) / step) + q) * step,
    ).filter((a) => a <= mid + radius);
  };
  const tick = (a: number, spread: number) =>
    Math.abs(a) > 0 && (Math.abs(a) < 1e-4 || Math.abs(a) > 1e6)
      ? a.toExponential(2).replace(".", ",")
      : a.toLocaleString("ru", {
          maximumFractionDigits: Math.min(
            14,
            Math.max(1, 2 - Math.floor(Math.log10(spread))),
          ),
        });
  const xt =
    t === 0 || (quad && err) || (t === 6 && err)
      ? points
          .map((p) => p[0])
          .filter((a) => Math.abs(a - mx) <= dx)
          .filter((a, i, r) => i % Math.ceil(r.length / 8) === 0)
      : ticks(mx, dx, dx < 0.01 ? 4 : 7);
  const yt = ticks(my, dy, 5);
  const path = (a: P[]) => a.map(([x, y]) => X(x) + "," + Y(y)).join(" ");
  const line = (a: P[], color: string, width = 3, dash = "") => (
    <polyline
      points={path(a)}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
  const dot = (p: P, c: string, size = 5) => (
    <circle
      cx={X(p[0])}
      cy={Y(p[1])}
      r={size}
      fill={c}
      stroke="var(--surface)"
      strokeWidth="1.7"
    />
  );
  const choose = (k: number) => {
    V(k);
    F(1);
    H(-1);
  };
  const ordinate = ["|Δ|", "f(x)", "", "f(x)", "y", "y", "y", "v", "y"][t];
  const refLabel = t === 5 ? "Рунге — Кутта · мелкая сетка" : d.legend[0];
  const onPlot = (a: number, b: number) => a >= L && a <= R && b >= T && b <= B;
  const nearest = (e: React.MouseEvent<SVGSVGElement>) => {
    const el = e.currentTarget,
      mat = el.getScreenCTM();
    if (!mat || t === 1) return -1;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      mat.inverse(),
    );
    let best = -1,
      dist = Infinity;
    if (!onPlot(pt.x, pt.y)) return -1;
    points.forEach(([a, b], k) => {
      const dd = Math.hypot(
        X(a) - pt.x,
        !err && (orbit || t === 6) ? Y(b) - pt.y : 0,
      );
      if (dd < dist) {
        best = k;
        dist = dd;
      }
    });
    return best;
  };
  const more = err
    ? errorLabel
    : quad
      ? "Высота на участке"
      : t === 1
        ? "Пересечение"
        : fit
          ? "Измерение"
          : orbit
            ? "Положение"
            : "Выбранная точка";
  const tag = err
    ? short(v)
    : quad
      ? "Площадь ≈ " + short(z)
      : t === 1
        ? "x ≈ " + short(u)
        : t === 0
          ? "|Δ| = " + short(v)
          : "(" + short(u) + " ; " + short(v) + ")";
  const tx = Math.max(L + 4, Math.min(R - 198, X(u) - 94)),
    ty = Y(v) < T + 66 ? Y(v) + 24 : Y(v) - 54;
  const explanation =
    d.custom && t === 7
      ? err
        ? "Расстояние между двумя решениями в момент t."
        : "Координаты точки — u и v. Пунктир показывает расчёт на мелкой сетке."
      : d.custom && t === 8 && !err
        ? "Два края закреплены. Пунктир показывает решение на мелкой сетке."
        : d.custom && t === 0
          ? "Сравните величину ошибки для разного числа знаков."
          : d.custom && quad && err
            ? "Сравниваем вклад каждой фигуры с ориентиром на мелкой сетке."
            : err
              ? quad
                ? "Выше нуля — площадь этой фигуры завышена. Ниже — занижена."
                : t === 6
                  ? "Чем ближе к нулю, тем точнее выполняются оба уравнения."
                  : orbit
                    ? "Положительное значение означает выход за пределы окружности."
                    : fit
                      ? "Выше нуля — модель занизила значение. Ниже нуля — завысила."
                      : "Выше нуля — расчёт дал больше ориентира. Ниже — меньше."
              : [
                  "Проследите, как меняется расстояние до √2 после каждой новой цифры.",
                  "Две синие точки задают прямую. Там, где она пересекает ось x, читаем новое приближение.",
                  "",
                  "Оранжевая фигура даёт одно слагаемое. Выберите участок, чтобы увидеть его вклад.",
                  m >= 3
                    ? "Вертикальный отрезок соединяет измерение с прогнозом. Сравните их во вкладке «Отклонения»."
                    : "Кривая проходит через синие узлы. Ромб показывает значение при выбранном x.",
                  "Оранжевый отрезок соединяет соседние значения. Пунктир показывает изменение x и y.",
                  "Штриховая линия связывает приближения. Ищем пересечение двух кривых.",
                  "Один оборот должен вернуть точку к старту. Сравните радиус с единицей на вкладке «Отклонения».",
                  "Концы кривой заданы заранее. Сравните значения внутри отрезка с точным решением.",
                ][t];
  if (t === 2)
    return (
      <div className="inspect">
        <p>
          Сравните левую и правую части. При точном решении все разности равны
          нулю.
        </p>
        {d.rows.map(([a, b, c, e], k) => (
          <button
            className={"eqcheck " + (k === i ? "sel" : "")}
            key={a}
            onClick={() => pick(k)}
          >
            <span>
              Строка {a}
              <strong>
                {d.custom?.eq[k] ??
                  ["2·12 + 3·(−10) − z", "2·12 − 10 + z", "3·12 − 10 + z"][k]}
              </strong>
            </span>
            <span>
              Получили<strong>{fmt(c)}</strong>
            </span>
            <span>
              Нужно<strong>{fmt(b)}</strong>
            </span>
            <span>
              Разность
              <strong style={{ color: e ? hot : green }}>
                {e ? fmt(e) : "✓ 0"}
              </strong>
            </span>
          </button>
        ))}
      </div>
    );
  return (
    <div className="inspect">
      <div className="chartbar">
        {["Обзор", quad ? "Граница фигуры" : "Крупно", "Отклонения"].map(
          (a, k) =>
            (k === 2 && !errorLabel) ||
            (k === 2 && fit && m < 3) ||
            (k === 1 && t === 1) ? null : (
              <button
                key={a}
                aria-pressed={view === k}
                onClick={() => choose(k)}
              >
                {a}
              </button>
            ),
        )}
        <span />
        <button
          disabled={factor === 1}
          aria-label="Отдалить"
          onClick={() => F(factor / 2)}
        >
          −
        </button>
        <button aria-label="Сбросить масштаб" onClick={() => F(1)}>
          {factor}×
        </button>
        <button
          disabled={factor >= 16}
          aria-label="Приблизить"
          onClick={() => F(factor * 2)}
        >
          +
        </button>
      </div>
      <div className="keyline">
        {err ? (
          <span>{errorLabel}</span>
        ) : (
          <>
            {refLabel && (
              <span>
                <i
                  className={fit ? "legendDot" : "legendLine dashed"}
                  style={{ color: blue }}
                />{" "}
                {refLabel}
                {!fit && " · пунктир"}
              </span>
            )}
            <span>
              <i className="legendLine" style={{ color: green }} />{" "}
              {d.legend[1]}
            </span>
            <span>
              <i
                className={quad ? "legendArea" : "legendDot"}
                style={{ color: hot }}
              />{" "}
              {quad
                ? "Выбранная фигура"
                : t === 1
                  ? "Новый x"
                  : fit
                    ? "Текущий узел"
                    : "Текущий шаг"}
            </span>
          </>
        )}
      </div>
      <svg
        viewBox="0 0 760 383"
        width="100%"
        role="img"
        aria-label={more + " · " + tag}
        onMouseMove={(e) => H(nearest(e))}
        onMouseLeave={() => H(-1)}
        onClick={(e) => {
          let k = nearest(e);
          if (k >= 0) pick(k);
        }}
        style={{ cursor: t === 1 ? "default" : "crosshair" }}
      >
        <defs>
          <clipPath id={uid}>
            <rect x={L} y={T} width={R - L} height={B - T} />
          </clipPath>
        </defs>
        <g fill="currentColor" fontSize="15">
          <text x={L} y={23} fontWeight="600">
            {err ? errorLabel : ordinate}
          </text>
          <text x={(L + R) / 2} y={376} textAnchor="middle">
            {err && quad
              ? "номер фигуры"
              : err && orbit
                ? "время t"
                : err && t === 6
                  ? "итерация"
                  : labels[t]}
          </text>
          {xt.map((a) => (
            <g key={a}>
              <path
                d={"M" + X(a) + " " + T + "V" + B}
                stroke="currentColor"
                opacity={a === 0 ? 0.45 : 0.1}
              />
              <text x={X(a)} y={B + 23} textAnchor="middle">
                {tick(a, dx)}
              </text>
            </g>
          ))}
          {yt.map((a) => (
            <g key={a}>
              <path
                d={"M" + L + " " + Y(a) + "H" + R}
                stroke="currentColor"
                opacity={a === 0 ? 0.5 : 0.12}
              />
              <text x={L - 9} y={Y(a) + 5} textAnchor="end">
                {tick(a, dy)}
              </text>
            </g>
          ))}
        </g>
        <g clipPath={"url(#" + uid + ")"}>
          {err ? (
            points.map(([a, b], k) => (
              <g key={k}>
                <line
                  x1={X(a)}
                  x2={X(a)}
                  y1={Y(0)}
                  y2={Y(b)}
                  stroke={k === i ? hot : b >= 0 ? blue : green}
                  strokeWidth={Math.min(28, 360 / len)}
                  opacity=".8"
                />
                {dot([a, b], k === i ? hot : blue, 3)}
              </g>
            ))
          ) : (
            <>
              {quad &&
                areas.map((a, k) => (
                  <polygon
                    key={k}
                    points={path(a)}
                    fill={k === i ? hot : green}
                    fillOpacity={
                      k === i ? 0.36 : k < i || overview ? 0.16 : 0.035
                    }
                    stroke={k === i ? hot : green}
                    strokeWidth={k === i ? 2 : 1}
                  />
                ))}
              {d.custom?.segments ? (
                d.custom.segments.map((ss, h) => (
                  <path
                    key={h}
                    fill="none"
                    stroke={h ? green : blue}
                    strokeWidth={h ? 3 : 3.5}
                    strokeDasharray={h ? undefined : "6 4"}
                    d={ss.map((a) => "M" + path(a).replace(" ", "L")).join(" ")}
                  />
                ))
              ) : (
                <>
                  {line(d.line, green, 3.2)}
                  {!fit && line(d.ref, blue, 3.6, "11 8")}
                </>
              )}
              {fit &&
                m >= 3 &&
                d.rows.map(([a, b, c], k) => (
                  <g key={k}>
                    {line(
                      [
                        [a, b],
                        [a, c],
                      ],
                      hot,
                      k === i ? 5 : 2,
                    )}
                  </g>
                ))}
              {fit && d.ref.map((p, k) => <g key={k}>{dot(p, blue, 6)}</g>)}
              {fit && m < 3 && (
                <g>
                  {line([[d.dots[0][0], my - dy], d.dots[0]], blue, 1.5, "5 4")}
                  {line([focus, [d.dots[0][0], v]], hot, 1.8, "4 4")}
                </g>
              )}
              {fit && (
                <g>
                  {line([[d.dots[0][0], my - dy], d.dots[0]], hot, 1.8, "5 4")}
                  <rect
                    x={X(d.dots[0][0]) - 6}
                    y={Y(d.dots[0][1]) - 6}
                    width="12"
                    height="12"
                    transform={
                      "rotate(45 " +
                      X(d.dots[0][0]) +
                      " " +
                      Y(d.dots[0][1]) +
                      ")"
                    }
                    fill={hot}
                    stroke="var(--surface)"
                  />
                </g>
              )}
              {t === 1 &&
                d.dots
                  .slice(0, 2)
                  .map((a, k) => <g key={k}>{dot(a, blue, 7)}</g>)}
              {t === 6 &&
                line(d.dots.slice(0, overview ? len : i + 1), hot, 2, "4 4")}
              {![1, 3, 4].includes(t) &&
                points.map((a, k) => (
                  <g key={k} opacity={overview || k <= i ? 1 : 0.4}>
                    {dot(a, t === 6 ? hot : green, 4)}
                  </g>
                ))}
              {quad &&
                [[x], [y], [(x + y) / 2], [x, y], [x, (x + y) / 2, y]][m].map(
                  (a) => <g key={a}>{dot([a, refFn(a)], blue, 6)}</g>,
                )}
              {before && [0, 5, 6, 7, 8].includes(t) && (
                <>
                  {line([before, focus], hot, 4)}
                  {t === 5 &&
                    line([before, [u, before[1]], focus], hot, 2, "5 4")}
                  {dot(before, hot, 5)}
                </>
              )}
              {(t === 5 || t === 8) && line([focus, [x, z]], blue, 2, "4 4")}
            </>
          )}
          {!quad &&
            !orbit &&
            !err &&
            line([[u, my - dy], focus], hot, 1.5, "5 4")}
          {dot(focus, hot, 7)}
          {hover >= 0 && t !== 1 && dot(points[j], blue, 7)}
        </g>
        {onPlot(X(u), Y(v)) && (
          <g pointerEvents="none">
            <path
              d={"M" + X(u) + " " + Y(v) + "L" + (tx + 97) + " " + (ty + 16)}
              stroke={hot}
              strokeWidth="1.5"
            />
            <rect
              x={tx}
              y={ty}
              width="194"
              height="31"
              rx="8"
              fill="var(--surface)"
              stroke={hot}
            />
            <text
              x={tx + 97}
              y={ty + 21}
              fontSize={tag.length > 21 ? 13 : 15}
              textAnchor="middle"
              fill="currentColor"
            >
              {tag}
            </text>
          </g>
        )}
      </svg>
      <div className="plotTip">
        {hover >= 0 && t !== 1
          ? "Строка " +
            (j + 1) +
            " · " +
            d.head.map((h, k) => h + " = " + short(d.rows[j][k])).join("  ·  ")
          : explanation}
      </div>
    </div>
  );
}
