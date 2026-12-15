import { custom, type Draft } from "./custom";
import { CustomEditor, TaskMath, fields } from "./CustomEditor";
import { useMemo } from "react";
import { StudyPlot, detail } from "./StudyPlot";
import { CheckIdea } from "./CheckIdea";
import { address, StepFile } from "./StepFile";
import { labId } from "./Chapters";
import { Walk } from "./Walk";
import { useState, useEffect } from "react";
import { topics, solve, fmt } from "./course";
import { group, MathFile, ExcelButton } from "./Chapters";
const guides = [
  [
    "√2 до трёх знаков",
    "A1 =КОРЕНЬ(2)|B1 =ОКРУГЛ(A1;3)|C1 =ABS(A1-B1)",
    "a := √2|b := round(a,3)|Получите abs(a−b) ≈ 0,00021356.",
  ],
  [
    "Секущие",
    "Введите 1 и 2 в A1 и A2.|A3 =A2-(A2^2-2)/(A2+A1)|Протяните до A7. Получится примерно 1,414214.",
    "f(x) := x²−2|x₀ := 1, x₁ := 2. Задайте i := 1..5 и используйте индексы массива при ORIGIN = 0.|xᵢ₊₁ := xᵢ − f(xᵢ)/(xᵢ+xᵢ₋₁). Выведите x₆.",
  ],
  [
    "Общий вариант · обратная матрица",
    "В A1:C3 введите строки (2; 3; −1), (2; 1; 1), (3; 1; 1). В D1:D3 введите 10, −2, 10.|E1 =МУМНОЖ(МОБР(A1:C3);D1:D3)|В старом Excel выделите E1:E3 перед вводом и нажмите Ctrl+Shift+Enter. Ответ 12, −10, −16.",
    "Создайте матрицу A размера 3×3 из коэффициентов и столбец b из правых частей.|X := lsolve(A,b)|Вычислите A·X−b. Все три компоненты близки к нулю.",
  ],
  [
    "Общий вариант · 10 отрезков",
    "В D5 введите 0,3. В B5 введите 1. В B6 введите =B5+$D$5 и протяните до B15.|C5 =(2*B5+2)/КОРЕНЬ(1+B5^2)   Протяните до C15.|Трапеции   =D5*((C5+C15)/2+СУММ(C6:C14))|Симпсон   =D5/3*(C5+C15+4*(C6+C8+C10+C12+C14)+2*(C7+C9+C11+C13))",
    "f(x) := (2x+2)/√(1+x²). Задайте h := 0.3.|Вставьте знак суммы с индексом i от 0 до 9. Под суммой введите h·f(1+(i+0.5)·h). Это средние прямоугольники.|Для проверки вставьте определённый интеграл f(x) от 1 до 4. Получится 7,84446205.",
  ],
  [
    "Пример 1 · метод наименьших квадратов",
    "Выберите «Прямая». Для исходного набора перенесите первые два столбца таблицы без шапки в A1:B10.|C1 =НАКЛОН($B$1:$B$10;$A$1:$A$10)*A1+ОТРЕЗОК($B$1:$B$10;$A$1:$A$10)|Протяните до C10. В D1 введите =B1-C1 и сравните с последним столбцом.",
    "Введите два вектора X и Y по десять строк из таблицы измерений.|b := slope(X,Y) и a := intercept(X,Y)|g(x) := a+b·x. Сравните g(15) с третьей строкой расчёта.",
  ],
  [
    "Методичка · первый шаг Эйлера",
    "Введите в A3, B3 и C3 соответственно 0,1, 0,7 и 1,8.|B4 =B3+$A$3|C4 =C3+$A$3*(0,9*B3+COS(C3))|Протяните B4:C4 до строки 14. Получится y(1,8) ≈ 2,4734.",
    "h := 0.1, x := 0.7, y := 1.8|f(x,y) := 0.9·x+cos(y)|Вычислите y+h·f(x,y). Значение при x = 0,8 примерно равно 1,84028.",
  ],
  [
    "Первый шаг простой итерации",
    "A1 и B1 содержат 0,5 и 0,3.|A2 =КОРЕНЬ(1-B1^2)|B2 =(B1+A1^2)/2. Протяните обе формулы до строки 9.",
    "g(x,y) := √(1−y²)|q(x,y) := (y+x²)/2|Вычислите g(0.5,0.3) и q(0.5,0.3). Первая пара примерно (0,954 ; 0,275).",
  ],
  [
    "Один оборот · Эйлер",
    "A1 =2*ПИ()/16. В B1 и C1 введите 1 и 0.|B2 =B1+$A$1*C1|C2 =C1-$A$1*B1. Протяните до строки 17.|Радиус   =КОРЕНЬ(B17^2+C17^2)",
    "h := 2·π/16|u := 1, v := 0|После шага вычислите √((u+h·v)²+(v−h·u)²). Радиус уже больше единицы.",
  ],
  [
    "Два отрезка · конечные разности",
    "A1 =ПИ()/2|B1 =A1^2*SIN(A1)/2|Сравните с точным значением 1 в середине.",
    "h := π/2|Два края равны нулю, поэтому остаётся одно уравнение 2y = h²·sin(h).|Вычислите h²·sin(h)/2 ≈ 1,2337.",
  ],
];
const start = [3, 2, -14, 10, 12.5, 11, 3, 16, 6];
import { SaveTask } from "./Shelf";
export function Lab({
  seed,
  t,
  initial = 0,
  progress,
  toggle,
  selectFit,
}: {
  seed?: Draft;
  t: number;
  initial?: number;
  progress: string[];
  toggle: (id: string) => void;
  selectFit: (m: number) => void;
}) {
  const [speed, Speed] = useState(1),
    [m, M] = useState(initial),
    [n, N] = useState(start[t]),
    [mode, S] = useState(0),
    [idx, I] = useState(-1);
  const [data, Data] = useState<number[] | undefined>(),
    [err, Err] = useState(""),
    [play, Play] = useState(false);
  useEffect(() => {
    if (!seed && t === 4 && initial < 3 !== m < 3) {
      M(initial);
      N((old) => (initial < 3 ? Math.min(20, old) : old));
      I(-1);
      Play(false);
    }
  }, [initial, t]);
  const id = labId(t, m),
    done = progress.includes(id);
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
      seed ? { [t === 6 ? String(initial) : "common"]: seed } : {},
    ),
    [editing, edit] = useState(false);
  const [pending, Pending] = useState<Draft | undefined>();
  const bucket = (method: number) => (t === 6 ? String(method) : "common");
  const draft = drafts[bucket(m)];
  const calc = useMemo(
    () => (draft ? custom(t, m, draft) : solve(t, m, n, data)),
    [t, m, n, data, draft],
  );
  const d =
      t === 1 && idx >= 0
        ? draft
          ? custom(t, m, draft, idx)
          : { ...calc, ...solve(1, m, idx + 1), rows: calc.rows }
        : calc,
    g = guides[t];
  function apply(v?: Draft) {
    if (v) custom(t, m, v);
    const next: Record<string, Draft> = t === 6 ? {} : { ...drafts };
    if (v) next[bucket(m)] = v;
    else delete next[bucket(m)];
    setDrafts(next);
    Pending(undefined);
    I(-1);
    S(0);
    Play(false);
    edit(false);
    Err("");
  }
  function change(i: number) {
    let other = drafts[bucket(i)];
    if (t === 6 && draft && i !== m) {
      other = drafts[String(i)] ?? {
        ...draft,
        f: i ? "x-(" + draft.f + ")" : "(" + draft.f + ")-x",
        g: i ? "y-(" + draft.g + ")" : "(" + draft.g + ")-y",
      };
    }
    if (other)
      try {
        custom(t, i, other);
      } catch (e) {
        Err(topics[t][i + 1] + " · " + (e as Error).message);
        edit(true);
        Play(false);
        Pending(t === 6 ? draft : other);
        return;
      }
    if (t === 6 && other) setDrafts({ ...drafts, [String(i)]: other });
    Pending(undefined);
    M(i);
    edit(false);
    Err("");
    S(0);
    if (t === 4) selectFit(i);
    I(-1);
    Play(false);
    if (t === 4) N(Math.min(n, i < 3 ? 20 : 50));
  }
  const length = d.rows.length,
    active =
      idx >= 0
        ? Math.min(idx, length - 1)
        : t === 1 || t === 0
          ? length - 1
          : t === 4 && m < 3
            ? 0
            : t === 5 || t === 6 || t === 7 || t === 8
              ? Math.min(1, length - 1)
              : t === 4
                ? d.rows.reduce(
                    (best, row, k) =>
                      Math.abs(row[0] - n) < Math.abs(d.rows[best][0] - n)
                        ? k
                        : best,
                    0,
                  )
                : 0;
  const fromZero = [0, 5, 6, 7, 8].includes(t);
  const position = fromZero ? active : active + 1;
  const pointName =
    fromZero && active === 0
      ? "Старт"
      : (t === 4
          ? "Узел "
          : t === 2
            ? "Строка "
            : t === 3
              ? "Фигура "
              : t === 8
                ? "Узел "
                : "Шаг ") + position;
  const study = { t, m, d, i: active },
    cell = address(study);
  const pick = (i: number) => {
    Play(false);
    I(i);
  };
  useEffect(() => {
    const box = document.querySelector<HTMLElement>(".lesson .table-wrap"),
      row = box?.querySelector<HTMLElement>(".current-row");
    if (box && row)
      box.scrollTop =
        row.getBoundingClientRect().top -
        box.getBoundingClientRect().top +
        box.scrollTop -
        box.clientHeight / 2;
  }, [active, mode]);
  const reveal = (i: number) => {
    Play(false);
    S(i);
    requestAnimationFrame(() =>
      document.getElementById("practice")?.scrollIntoView({ block: "start" }),
    );
  };
  useEffect(() => {
    if (!play) return;
    if (idx >= length - 1) {
      Play(false);
      return;
    }
    const h = setTimeout(() => I(idx + 1), 2800 / speed);
    return () => clearTimeout(h);
  }, [play, idx, length, speed]);
  return (
    <div className="lab lesson">
      <a className="eyebrow" href={"#/topic" + (group[t] + 1)}>
        ← Тема {group[t] + 1} · Все методы
      </a>
      <h1>
        {t === 4 && m >= 3 ? "Метод наименьших квадратов (МНК)" : topics[t][0]}
      </h1>
      {t === 4 && (
        <p>
          {m >= 3
            ? "Модель даёт прогноз для каждого x. Вычитаем прогноз из измерения и возводим разность в квадрат, чтобы ошибки разных знаков не погасили друг друга."
            : "Интерполяция восстанавливает промежуточные значения по известным точкам. Для подбора общей зависимости выберите метод наименьших квадратов (МНК)."}
        </p>
      )}
      <div className="choices">
        {topics[t].slice(1).map((s, i) => (
          <button
            key={s}
            className={"btn btn-small " + (i === m ? "btn-primary" : "")}
            onClick={() => change(i)}
          >
            {s}
            {progress.includes(labId(t, i)) ? " ✓" : ""}
          </button>
        ))}
        <button
          className={"btn btn-small mark-unit " + (done ? "btn-complete" : "")}
          aria-pressed={done}
          onClick={() => toggle(id)}
        >
          {done ? "Изучено ✓" : "Отметить изученным"}
        </button>
      </div>
      <div className="ownbar">
        <button
          className="btn btn-small"
          aria-expanded={editing}
          onClick={() => {
            Pending(undefined);
            edit(!editing);
            Play(false);
            Err("");
          }}
        >
          {editing
            ? "Закрыть редактор"
            : draft
              ? "Изменить задачу"
              : "Своя задача"}
        </button>
        {draft ? (
          <>
            <b>Ваши данные</b>
            <button className="text-button" onClick={() => apply()}>
              Вернуть учебный пример
            </button>
          </>
        ) : (
          <span>Учебный пример</span>
        )}
      </div>
      {draft && !editing && (
        <SaveTask task={{ t, origin: String(m), v: draft }} />
      )}
      {err && (
        <p role="alert" className="notice error">
          {err}
        </p>
      )}
      {editing && (
        <CustomEditor
          key={id}
          t={t}
          m={m}
          initial={pending ?? draft}
          apply={apply}
          cancel={() => {
            edit(false);
            Err("");
          }}
        />
      )}
      <div className="labgrid">
        <section className="panel">
          <TaskMath t={t} latex={d.custom?.latex} task={d.task} />
          <StudyPlot
            key={id + JSON.stringify(draft)}
            {...study}
            pick={pick}
            overview={idx < 0}
          />
          <div className="stepplay">
            <button
              className="btn btn-small"
              onClick={() => pick(0)}
              aria-label="Первый шаг"
            >
              |←
            </button>
            <button
              className="btn btn-small"
              disabled={active === 0}
              onClick={() => pick(active - 1)}
            >
              Назад
            </button>
            <button
              className="btn btn-primary btn-small"
              disabled={length === 1}
              onClick={() => {
                if (!play && (idx < 0 || idx === length - 1)) I(0);
                Play(!play);
              }}
            >
              {play ? "Пауза" : "По шагам"}
            </button>
            <button
              className="btn btn-small"
              disabled={active === length - 1}
              onClick={() => pick(active + 1)}
            >
              Далее →
            </button>
            <select
              aria-label="Скорость разбора"
              value={speed}
              onChange={(e) => Speed(+e.target.value)}
            >
              {[0.5, 1, 2, 4].map((v) => (
                <option key={v} value={v}>
                  {v}×
                </option>
              ))}
            </select>
            <span className="pos">
              {pointName} / {fromZero ? length - 1 : length}
            </span>
            <input
              aria-label="Шаг разбора"
              aria-valuetext={pointName}
              type="range"
              min={1}
              max={length}
              disabled={length === 1}
              value={active + 1}
              onChange={(e) => pick(+e.target.value - 1)}
            />
          </div>
          <div className="story">
            {detail(study).map((a) => {
              const [key, value] = a.split("|");
              return (
                <div key={key}>
                  {key}
                  <b>{value}</b>
                </div>
              );
            })}
          </div>
          <div className="readout">
            <Walk t={t} m={m} d={d} idx={active} />
          </div>
          <div className="notice">
            <strong>{d.result}</strong>
          </div>
        </section>
        <section className="panel">
          <h2>Как это работает</h2>
          <p>{d.idea}</p>
          {draft ? (
            <div className="owninfo">
              {Object.entries(draft).map(([k, a]) => (
                <p key={k}>
                  <strong>{fields(t, m).find((f) => f[0] === k)?.[1]}</strong>{" "}
                  <span>{a}</span>
                </p>
              ))}
            </div>
          ) : (
            <>
              <label>
                <strong>
                  {d.label} · {fmt(n)}
                </strong>
                <input
                  aria-label={d.label}
                  type="range"
                  min={d.min}
                  max={d.max}
                  step={d.step}
                  value={n}
                  onChange={(e) => {
                    N(+e.target.value);
                    I(-1);
                    Play(false);
                  }}
                />
              </label>
            </>
          )}
          <p className="muted">{d.hint}</p>
          {!draft && (
            <>
              <button
                className="btn btn-small"
                onClick={() => {
                  N(start[t]);
                  I(-1);
                  Play(false);
                }}
              >
                Сбросить параметр
              </button>
              {t === 3 && m === 2 && (
                <p className="notice">
                  Для {n} отрезков нужны {n} середин. Последняя равна{" "}
                  {fmt(4 - 1.5 / n)}. Точка правее 4 уже вне области
                  интегрирования.
                </p>
              )}
              {t === 4 && (
                <details className="study">
                  <summary>Изменить измерения y</summary>
                  <p>
                    Введите 10 положительных чисел через пробел для x от 5 до 50
                    с шагом 5.
                  </p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const a = String(
                        new FormData(e.currentTarget).get("values"),
                      )
                        .trim()
                        .split(/[;\s]+/)
                        .map((x) => Number(x.replace(",", ".")));
                      if (
                        a.length !== 10 ||
                        a.some(
                          (v) =>
                            !Number.isFinite(v) || v < 0.0001 || v > 1000000,
                        )
                      ) {
                        Err("Нужны 10 чисел от 0,0001 до 1 000 000.");
                        return;
                      }
                      Err("");
                      Data(a);
                      Play(false);
                      I(-1);
                    }}
                  >
                    <textarea
                      name="values"
                      aria-label="Измерения"
                      rows={3}
                      defaultValue="20,15 28,45 35,86 41,49 47,09 51,41 56,17 59,97 64,08 67,38"
                    />
                    <button className="btn btn-small">Применить</button>
                    <button
                      className="btn btn-small"
                      type="reset"
                      onClick={() => {
                        Data(undefined);
                        Err("");
                      }}
                    >
                      Исходные
                    </button>
                    <p role="alert">{err}</p>
                  </form>
                </details>
              )}
            </>
          )}
          <div className="studybox">
            <h3>Повторите расчёт</h3>
            <button className="btn btn-small" onClick={() => reveal(1)}>
              Excel · {cell.where}
            </button>
            <button className="btn btn-small" onClick={() => reveal(2)}>
              Mathcad · {pointName.toLowerCase()}
            </button>
            <button className="text-button" onClick={() => reveal(0)}>
              Показать строку таблицы
            </button>
          </div>
          {!draft && <CheckIdea key={id} t={t} m={m} />}
        </section>
      </div>
      <div className="choices" id="practice">
        {["Ход расчёта", "Excel", "Mathcad"].map((s, i) => (
          <button
            className={"btn " + (mode === i ? "btn-primary" : "")}
            key={i}
            onClick={() => {
              Play(false);
              S(i);
            }}
          >
            {s}
          </button>
        ))}
      </div>
      {mode ? (
        <section className="panel">
          <h2>
            {mode === 1
              ? "Excel · " + topics[t][m + 1]
              : "Mathcad 15 · " + topics[t][m + 1]}
          </h2>
          {mode === 1 ? (
            <>
              <p>
                <strong>
                  {pointName} · ячейка {cell.where}.
                </strong>{" "}
                {cell.tip} Выбранная строка выделена в книге.
              </p>
              <ExcelButton lab={[t, m, n, data, active, draft]} />
            </>
          ) : (
            <>
              <p>
                {pointName}.{" "}
                {draft
                  ? "Вычисляем " +
                    d.custom!.trace[active].what.toLowerCase() +
                    " по данным выбранного шага."
                  : t === 4
                    ? "Лист вычисляет прогноз при x = " +
                      fmt(n) +
                      " по текущим измерениям."
                    : t === 8
                      ? "Проверяем ошибку выбранного узла."
                      : "Откройте лист и проследите вычисления сверху вниз."}{" "}
                Измените исходные значения и нажмите Ctrl+F9. Ответ обозначен
                ans.
              </p>
              <StepFile {...study} />
              <details className="study">
                <summary>Общий пример темы и справка по функциям</summary>
                <MathFile c={group[t]} />
              </details>
            </>
          )}
          <details className="study">
            <summary>Отдельное упражнение · {g[0]}</summary>
            <ol>
              {g[mode].split("|").map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </details>
        </section>
      ) : (
        <div className="panel">
          <p>
            Строка {active + 1} соответствует отметке на графике. Выберите
            другую строку или{" "}
            <button
              className="text-button"
              onClick={() =>
                document.querySelector(".inspect")?.scrollIntoView()
              }
            >
              вернитесь к рисунку
            </button>
            .
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {d.head.map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.rows.map((r, i) => (
                  <tr
                    key={i}
                    tabIndex={0}
                    className={active === i ? "current-row" : ""}
                    onClick={() => {
                      Play(false);
                      I(i);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") pick(i);
                    }}
                  >
                    {r.map((v, j) => (
                      <td key={j}>{fmt(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
