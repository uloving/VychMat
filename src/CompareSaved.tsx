import { isBank, bankLink } from "./bank/Bank";
import { useMemo, useState } from "react";
import {
  compareTask,
  numberText as fmt,
  labels,
  hints,
  exactValues,
  type Score,
} from "./race";
import { notation } from "./CustomEditor";
import { Formula } from "./components/Formula";
import type { Entry } from "./Shelf";
import "./CompareSaved.css";

function scale(values: number[]) {
  const logs = values.filter((x) => x > 0).map(Math.log10);
  const low = logs.length ? Math.floor(Math.min(...logs)) - 1 : -1;
  const high = logs.length ? Math.ceil(Math.max(...logs)) : 0;
  return {
    low,
    high,
    pos: (v: number) =>
      v === 0 ? 0 : (100 * (Math.log10(v) - low)) / (high - low),
  };
}
const ink = ["#139fc2", "#e67f32", "#8da927", "#aa79ce", "#df5874", "#4885dc"];
function History({ rows }: { rows: Score[] }) {
  const list = rows.filter((r) => r.history?.length);
  const [step, set] = useState(1);
  if (!list.length) return null;
  const all = list.flatMap((r) => r.history!),
    max = Math.max(...list.map((r) => r.history!.length));
  const { low, high, pos } = scale(all),
    x = (k: number) => 105 + (750 * k) / Math.max(1, max - 1),
    y = (v: number) => (v === 0 ? 260 : 235 - pos(v) * 2.1);
  const ticks = Array.from({ length: Math.min(6, max) }, (_, i) =>
    Math.round((i * (max - 1)) / Math.max(1, Math.min(6, max) - 1)),
  );
  const gap = Math.ceil((high - low) / 5);
  return (
    <section className="panel trend">
      <h2>Как меняется невязка</h2>
      <p>
        По горизонтали — номер итерации. По вертикали — невязка в
        логарифмической шкале. Например, 1e-4 означает 0,0001. Чем ниже линия,
        тем ближе подстановка к нулю. Линия заканчивается, когда метод перестаёт
        делать шаги.
      </p>
      <svg
        viewBox="0 0 890 310"
        role="img"
        aria-label="Невязка на каждой итерации"
      >
        {Array.from({ length: Math.ceil((high - low) / gap) }, (_, i) => {
          const power = high - i * gap,
            h = 235 - (210 * (power - low)) / (high - low);
          return (
            <g key={i}>
              <text x={88} y={h + 6} textAnchor="end">
                {"1e" + power}
              </text>
              <path
                d={"M105 " + h + "H855"}
                stroke="currentColor"
                opacity=".18"
              />
            </g>
          );
        })}
        <text x="88" y="266" textAnchor="end">
          0
        </text>
        <path
          d="M105 25V260H855"
          fill="none"
          stroke="currentColor"
          opacity=".45"
        />
        {ticks.map((i) => (
          <text key={i} x={x(i)} y="292" textAnchor="middle">
            {i + 1}
          </text>
        ))}
        <path
          d={"M" + x(step - 1) + " 25V260"}
          stroke="currentColor"
          strokeDasharray="5 5"
        />
        {list.map((r, j) => {
          const s = r.history!,
            k = Math.min(step, s.length) - 1;
          return (
            <g key={r.id}>
              <polyline
                stroke={ink[j]}
                strokeWidth={3}
                fill="none"
                points={s.map((v, i) => x(i) + "," + y(v)).join(" ")}
              />
              <circle cx={x(k)} cy={y(s[k])} r={6} fill={ink[j]}>
                <title>{r.name + " · " + fmt(s[k])}</title>
              </circle>
            </g>
          );
        })}
      </svg>
      <label>
        Итерация {step} из {max}
        <input
          type="range"
          min="1"
          max={max}
          value={step}
          onChange={(ev) => set(+ev.target.value)}
        />
      </label>
      <div className="trend-key">
        {list.map((r, j) => (
          <div key={r.id} style={{ borderLeft: "5px solid " + ink[j] }}>
            {r.name}
            <br />
            <b>{fmt(r.history![Math.min(step, r.history!.length) - 1])}</b>{" "}
            {step > r.history!.length && "· итог"}
          </div>
        ))}
      </div>
    </section>
  );
}

export function CompareSaved({ e }: { e: Entry }) {
  const { rows, skipped, reference } = useMemo(() => compareTask(e), [e]);
  const [text, set] = useState(""),
    [component, pick] = useState(0);
  const [mathBusy, mathWorking] = useState(false);
  const [busy, working] = useState(false),
    [error, report] = useState("");
  const size = rows[0]?.value.length ?? 1;
  let exact: number[] | undefined,
    formula = "";
  try {
    formula = notation(e.t, e.v);
  } catch {}
  try {
    if (text.trim()) exact = exactValues(text, size);
  } catch {}
  const scores = rows.map((r) => ({
    ...r,
    metric: exact
      ? Math.max(...r.value.map((x, j) => Math.abs(x - exact![j])))
      : r.metric,
  }));
  const values = scores.map((r) => r.value[component]),
    metrics = scores.flatMap((r) => (r.metric === undefined ? [] : [r.metric]));
  if (exact) values.push(exact[component]);
  const min = Math.min(...values),
    max = Math.max(...values),
    { pos, low, high } = scale(metrics),
    maxIter = Math.max(1, ...rows.map((r) => r.iterations ?? 0));
  const coord = (v: number) =>
    min === max ? 50 : (100 * (v - min)) / (max - min);
  const iter = rows.some((r) => r.iterations !== undefined);
  const meaning = exact ? "Абсолютная погрешность" : labels[e.t];
  const simple = scores.filter((r) => !r.notice && r.metric !== undefined);
  const fastest = simple.filter((r) => r.iterations !== undefined);
  const fewest = Math.min(...fastest.map((r) => r.iterations!));
  const best = Math.min(...simple.map((r) => r.metric!));
  const resultName = [
    "Число",
    "Корень x",
    "Вектор x",
    "Интеграл",
    "y(" + e.v.at + ")",
    "y(" + e.v.b + ")",
    "Пара (x, y)",
    "Пара (u, v)",
    "y в среднем узле",
  ][e.t];
  return (
    <div className="race">
      <a href={isBank(e.id) ? bankLink(e.id) : "#/library/" + e.id}>
        ← {isBank(e.id) ? "Банк заданий" : "Мои задачи"} · {e.name}
      </a>
      <div className="saved-actions">
        <h1>Сравнение методов</h1>
        {rows.length > 0 && (
          <button
            className="btn btn-primary"
            disabled={busy || !!(text.trim() && !exact)}
            onClick={async () => {
              working(true);
              report("");
              try {
                const { exportRace } = await import("./exportRace");
                await exportRace(
                  e,
                  { rows, reference, skipped },
                  component,
                  exact,
                );
              } catch (err) {
                report("Не удалось создать книгу. " + (err as Error).message);
              } finally {
                working(false);
              }
            }}
          >
            {busy ? "Создаём книгу…" : "Скачать сравнение в Excel"}
          </button>
        )}
        {rows.length > 0 && (
          <button
            className="btn"
            disabled={mathBusy || !!(text.trim() && !exact)}
            onClick={async () => {
              mathWorking(true);
              report("");
              try {
                const { exportMathcad } = await import("./mathcadRace");
                await exportMathcad(
                  e,
                  { rows, reference, skipped },
                  component,
                  exact,
                );
              } catch (err) {
                report(
                  "Не удалось создать лист Mathcad. " + (err as Error).message,
                );
              } finally {
                mathWorking(false);
              }
            }}
          >
            {mathBusy ? "Создаём лист…" : "Скачать сравнение в Mathcad"}
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      <section className="panel race-note">
        {formula ? (
          <Formula tex={formula} block />
        ) : (
          <strong>
            {e.t === 2
              ? e.v.matrix
                  .split("\n")
                  .map((s, i) => s + " │ " + e.v.rhs.trim().split(/[;\s]+/)[i])
                  .join("\n")
              : e.t === 4
                ? "x · " + e.v.xs + "\ny · " + e.v.ys
                : e.t === 6
                  ? e.origin === "0"
                    ? e.v.f + " = 0\n" + e.v.g + " = 0"
                    : "x = " + e.v.f + "\ny = " + e.v.g
                  : [e.v.f, e.v.g].join("\n")}
          </strong>
        )}
        <p>
          {hints[e.t]}{" "}
          {e.t === 3 &&
            (reference !== undefined
              ? "Ориентир ≈ " + fmt(reference)
              : "Ориентир вычислить не удалось.")}
        </p>
        {e.t === 1 && (
          <p>
            Стартовые точки · {e.v.a} и {e.v.b} · Допуск {e.v.eps}
          </p>
        )}
        {rows.length > 0 && e.t !== 0 && (
          <label>
            Точный ответ для проверки{" "}
            {size > 1
              ? "· введите " + size + " чисел через точку с запятой"
              : ""}
            <input
              aria-label="Точный ответ"
              placeholder={size > 1 ? "Например, 1; 2" : "Например, sqrt(2)"}
              value={text}
              onChange={(ev) => set(ev.target.value)}
            />
          </label>
        )}
        {text.trim() && !exact && (
          <p role="alert">
            Проверьте выражение и количество значений. Пока показан исходный
            показатель.
          </p>
        )}
        {exact && (
          <p>
            {size > 1
              ? "Показываем наибольшую абсолютную разность по компонентам."
              : "Показываем модуль разности между результатом и вашим ответом."}{" "}
            Очистите поле, чтобы вернуть исходную шкалу.
          </p>
        )}
      </section>
      {!!rows.length && (
        <section className="panel race-board">
          <h2>Результаты · {rows.length}</h2>
          {simple.length > 1 && (
            <p>
              {meaning} · минимум <b>{fmt(best)}</b> —{" "}
              {simple
                .filter((r) => r.metric === best)
                .map((r) => r.name)
                .join(", ")}
              .
            </p>
          )}
          {fastest.length > 1 && (
            <p>
              Меньше всего итераций · <b>{fewest}</b> —{" "}
              {fastest
                .filter((r) => r.iterations === fewest)
                .map((r) => r.name)
                .join(", ")}
              . Стоимость шага и условия остановки могут различаться.
            </p>
          )}
          {scores.some((r) => r.notice) && (
            <p>
              Результаты с предупреждением показаны для разбора и не участвуют в
              выборе минимума.
            </p>
          )}
          {size > 1 && (
            <label>
              На шкале ответа{" "}
              <select
                value={component}
                onChange={(ev) => pick(+ev.target.value)}
              >
                {rows[0].value.map((_, j) => (
                  <option key={j} value={j}>
                    {e.t === 7
                      ? ["u", "v"][j]
                      : e.t === 6
                        ? ["x", "y"][j]
                        : "x" + (j + 1)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="race-row race-head">
            <b>Метод</b>
            <div>
              {resultName}
              <small>
                {min === max ? "Значения совпали" : fmt(min) + " … " + fmt(max)}
              </small>
            </div>
            <div>
              {meaning}
              <small>Меньше ← лучше</small>
            </div>
            <div>
              {iter ? "Итерации" : "Параметры"}
              {iter && <small>0 … {maxIter}</small>}
            </div>
          </div>
          {scores.map((r) => (
            <div className="race-row" key={r.id}>
              <div>
                <a href={"#/saved/" + e.id + "/" + r.id}>{r.name}</a>
                {r.notice && <small className="race-alert">{r.notice}</small>}
                {r.bound !== undefined && (
                  <small>
                    Оценка ошибки ≤ {fmt(r.bound)} при выполнении условий метода
                  </small>
                )}
              </div>
              <div>
                <small>{resultName}</small>
                <b>{r.value.map(fmt).join(" ; ")}</b>
                <div className="race-track">
                  {exact && (
                    <em style={{ left: coord(exact[component]) + "%" }} />
                  )}
                  <i style={{ left: coord(r.value[component]) + "%" }} />
                </div>
              </div>
              <div>
                <small>{meaning}</small>
                <b>{r.metric === undefined ? "Нет оценки" : fmt(r.metric)}</b>
                {r.metric !== undefined && (
                  <div className="race-track">
                    <span style={{ width: pos(r.metric) + "%" }} />
                    <i style={{ left: pos(r.metric) + "%" }} />
                  </div>
                )}
                {simple.length > 1 && r.metric === best && !r.notice && (
                  <small className="race-best">Минимум</small>
                )}
              </div>
              <div>
                {r.iterations === undefined ? (
                  r.work
                ) : (
                  <>
                    <small>Итерации</small>
                    <b>{r.iterations}</b>
                    <div className="race-track">
                      <span
                        style={{ width: (r.iterations / maxIter) * 100 + "%" }}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}
          <p>
            Синяя точка показывает ответ{exact ? ", черта — ваш ориентир" : ""}.{" "}
            {metrics.some((x) => x > 0) &&
              "На шкале отклонений ноль вынесен слева. Положительные значения показаны по степеням десяти от 1e" +
                (low + 1) +
                " до 1e" +
                high +
                "."}{" "}
            Нажмите название метода, чтобы разобрать решение.
          </p>
        </section>
      )}
      {!!skipped.length && (
        <section className="panel">
          <h2>Почему не вошли в график</h2>
          {skipped.map((r) => (
            <p key={r.name}>
              <b>{r.name}</b> · {r.reason}
            </p>
          ))}
          <a href={isBank(e.id) ? bankLink(e.id) : "#/library/" + e.id}>
            К карточке задачи →
          </a>
        </section>
      )}
      <History rows={rows} />
    </div>
  );
}
