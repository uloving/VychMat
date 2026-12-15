import { SaveTask, classicTask } from "../Shelf";
import { StepFile } from "../StepFile";
import { ExcelButton, MathFile } from "../Chapters";
import { useEffect, useRef, useState } from "react";
import { solve } from "../core";
import { compileExpression } from "../core/expression";
import type { MethodInfo, SolverInput, SolverResult, Step } from "../types";
import { Visualization } from "./Visualization";
import { ConvergencePlot } from "./ConvergencePlot";
import { Formula } from "./Formula";
import { MethodInputPanel, normalizeMethodInput } from "./MethodInputPanel";

export const defaultInput: SolverInput = {
  expression: "x^2-2",
  derivative: "2*x",
  phi: "(x+2)/(x+1)",
  a: 1,
  b: 2,
  x0: 2,
  fixedEnd: 2,
  tolerance: 1e-6,
  maxIterations: 100,
  subdivisions: 20,
  matrix: [
    [2, 1],
    [1, 3],
  ],
  rhs: [4, 7],
  initial: [0, 0],
};
const fmt = (n: number) =>
  Number.isFinite(n)
    ? Number(n.toPrecision(9)).toLocaleString("ru-RU", {
        maximumSignificantDigits: 9,
      })
    : String(n);
function validInput(value: unknown): value is Partial<SolverInput> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return (
    ["expression", "derivative", "phi"].every(
      (k) => v[k] === undefined || typeof v[k] === "string",
    ) &&
    [
      "a",
      "b",
      "x0",
      "fixedEnd",
      "tolerance",
      "maxIterations",
      "subdivisions",
    ].every((k) => v[k] === undefined || typeof v[k] === "number") &&
    ["rhs", "initial"].every(
      (k) =>
        v[k] === undefined ||
        (Array.isArray(v[k]) &&
          (v[k] as unknown[]).every((n) => typeof n === "number")),
    ) &&
    (v.matrix === undefined ||
      (Array.isArray(v.matrix) &&
        v.matrix.every(
          (r) => Array.isArray(r) && r.every((n) => typeof n === "number"),
        )))
  );
}
function initialInput(id: string): SolverInput {
  try {
    const pending = sessionStorage.getItem("vm-pending-input");
    if (pending) {
      sessionStorage.removeItem("vm-pending-input");
      const value = JSON.parse(pending);
      if (validInput(value)) return { ...defaultInput, ...value };
    }
    const saved = localStorage.getItem("nm-input-" + id);
    const value = saved ? JSON.parse(saved) : null;
    return validInput(value)
      ? { ...defaultInput, ...value }
      : { ...defaultInput, x0: id === "chord" ? 1 : 2 };
  } catch {
    return { ...defaultInput };
  }
}
function stepData(s: Step): Record<string, number | string> {
  const names: Record<string, string> = {
    x: "Приближение x",
    fx: "f(x)",
    a: "Левая граница a",
    b: "Правая граница b",
    previous: "Предыдущее x",
    residual: "Невязка",
    errorBound: "Оценка ошибки",
    vector: "Вектор x",
    matrix: "Матрица",
    rhs: "Правая часть",
  };
  const value: Record<string, number | string> = {};
  for (const [k, v] of Object.entries(s.values)) value[names[k] ?? k] = v;
  const props = [
    "x",
    "fx",
    "a",
    "b",
    "previous",
    "residual",
    "errorBound",
  ] as const;
  for (const k of props) if (s[k] !== undefined) value[names[k]] = s[k]!;
  if (s.vector) value["Вектор x"] = s.vector.map(fmt).join(" ; ");
  if (s.matrix)
    value["Матрица"] = s.matrix
      .map((row) => row.map(fmt).join("  "))
      .join(" | ");
  if (s.rhs) value["Правая часть"] = s.rhs.map(fmt).join(" ; ");
  return value;
}
function run(method: MethodInfo, input: SolverInput): SolverResult {
  try {
    return solve(method.id, input);
  } catch (e) {
    return {
      method: method.id,
      status: "failed",
      message: e instanceof Error ? e.message : "Не удалось выполнить расчёт.",
      steps: [],
      warnings: [],
    };
  }
}
export function MethodWorkspace({
  seed,
  method,
  done,
  onDone,
}: {
  seed?: SolverInput;
  method: MethodInfo;
  done: boolean;
  onDone: () => void;
}) {
  const [input, setInput] = useState<SolverInput>(() =>
    normalizeMethodInput(method, seed ?? initialInput(method.id)),
  );
  const [result, setResult] = useState(() => run(method, input));
  const [calculated, setCalculated] = useState(input);
  const [step, setStep] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(() => {
      try {
        const n = Number(localStorage.getItem("nm-speed"));
        return [0.5, 1, 2, 4].includes(n) ? n : 1;
      } catch {
        return 1;
      }
    }),
    [tab, setTab] = useState("experiment"),
    [formError, setFormError] = useState("");
  const resultsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(
      () =>
        setStep((s) => {
          if (s >= result.steps.length - 1) {
            setPlaying(false);
            return s;
          }
          return s + 1;
        }),
      1200 / speed,
    );
    return () => window.clearInterval(t);
  }, [playing, speed, result]);
  useEffect(() => {
    setPlaying(false);
  }, [tab]);
  useEffect(() => {
    try {
      localStorage.setItem("nm-speed", String(speed));
    } catch {}
  }, [speed]);
  function applyTask(value: SolverInput) {
    const next = normalizeMethodInput(method, value);
    setInput(next);
    setCalculated(next);
    setResult(run(method, next));
    setStep(0);
    setPlaying(false);
    setFormError("");
    try {
      localStorage.setItem("nm-input-" + method.id, JSON.stringify(next));
    } catch {}
  }
  function calculate() {
    setPlaying(false);
    setFormError("");
    try {
      const next = normalizeMethodInput(method, input);
      if (method.family === "linear") {
        if (
          next.matrix.length < 2 ||
          next.matrix.length > 8 ||
          next.matrix.some((r) => r.length !== next.matrix.length)
        )
          throw new Error("Введите квадратную матрицу размером от 2 до 8.");
        if (next.rhs.length !== next.matrix.length)
          throw new Error(
            "Размер правой части b должен совпадать с размером матрицы.",
          );
        if (
          ["jacobi", "seidel"].includes(method.id) &&
          next.initial.length !== next.matrix.length
        )
          throw new Error(
            "Введите " + next.matrix.length + " чисел в начальном векторе.",
          );
        if (
          [
            ...next.matrix.flat(),
            ...next.rhs,
            ...(["jacobi", "seidel"].includes(method.id) ? next.initial : []),
          ].some((n) => !Number.isFinite(n))
        )
          throw new Error(
            "Коэффициенты должны быть конечными числами. Используйте точку для десятичной дроби.",
          );
      }
      applyTask(next);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Проверьте исходные данные.",
      );
    }
  }
  function reset() {
    const next = { ...defaultInput, x0: method.id === "chord" ? 1 : 2 };
    applyTask(next);
  }
  const current =
    result.steps[Math.min(step, Math.max(0, result.steps.length - 1))];
  const keys = Array.from(
    new Set(result.steps.flatMap((s) => Object.keys(stepData(s)))),
  );
  const isDirty = JSON.stringify(input) !== JSON.stringify(calculated);
  const stepTo = (n: number) => {
    setPlaying(false);
    setStep(Math.max(0, Math.min(result.steps.length - 1, n)));
  };
  return (
    <article className="workspace">
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            {method.family === "scalar"
              ? "Нелинейные уравнения"
              : "Системы линейных уравнений"}{" "}
            · учебный эксперимент
          </span>
          <h1>{method.title}</h1>
          <p>{method.summary}</p>
        </div>
        <button
          className={`btn ${done ? "btn-complete" : ""}`}
          onClick={onDone}
        >
          {done ? "Изучено ✓" : "Отметить изученным"}
        </button>
      </div>
      <div className="tabs" role="tablist" aria-label="Разделы метода">
        {[
          ["experiment", "Эксперимент"],
          ["theory", "Теория и условия"],
          ["questions", "Самопроверка"],
        ].map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "experiment" && (
        <>
          {!isDirty && (
            <SaveTask
              task={classicTask(
                method.id,
                method.family === "scalar" ? 1 : 2,
                calculated,
                Array.isArray(result.solution) ? result.solution : undefined,
              )}
            />
          )}
          <div className="experiment-layout">
            <MethodInputPanel
              method={method}
              input={input}
              onChange={(next) => {
                setInput(next);
                setFormError("");
              }}
              onCalculate={calculate}
              onTaskApply={applyTask}
              onReset={reset}
              isDirty={isDirty}
              error={formError}
            />
            <div className="experiment-main" ref={resultsRef}>
              <div className="panel visualization-panel">
                <div className="panel-title">
                  <h2>Как работает метод</h2>
                  <span className="badge">
                    {result.steps.length
                      ? `Шаг ${step + 1} из ${result.steps.length}`
                      : "Нет шагов"}
                  </span>
                </div>
                <Visualization
                  method={method.id}
                  input={calculated}
                  result={result}
                  step={step}
                />
                <div className="player">
                  <div className="player-controls">
                    <button
                      className="icon-btn"
                      type="button"
                      aria-label="В начало"
                      onClick={() => stepTo(0)}
                      disabled={step === 0 || !result.steps.length}
                    >
                      |‹
                    </button>
                    <button
                      className="icon-btn"
                      type="button"
                      aria-label="Предыдущий шаг"
                      onClick={() => stepTo(step - 1)}
                      disabled={step === 0 || !result.steps.length}
                    >
                      ‹
                    </button>
                    <button
                      className="btn btn-primary play-button"
                      disabled={result.steps.length < 2}
                      onClick={() => {
                        if (!playing && step >= result.steps.length - 1)
                          setStep(0);
                        setPlaying(!playing);
                      }}
                    >
                      {playing ? "Пауза" : "Воспроизвести"}
                    </button>
                    <button
                      className="icon-btn"
                      type="button"
                      aria-label="Следующий шаг"
                      onClick={() => stepTo(step + 1)}
                      disabled={
                        step >= result.steps.length - 1 || !result.steps.length
                      }
                    >
                      ›
                    </button>
                    <button
                      className="icon-btn"
                      type="button"
                      aria-label="В конец"
                      onClick={() => stepTo(result.steps.length - 1)}
                      disabled={
                        step >= result.steps.length - 1 || !result.steps.length
                      }
                    >
                      ›|
                    </button>
                  </div>
                  <label className="speed-label">
                    Скорость
                    <select
                      value={speed}
                      onChange={(e) => setSpeed(Number(e.target.value))}
                    >
                      <option value={0.5}>0,5×</option>
                      <option value={1}>1×</option>
                      <option value={2}>2×</option>
                      <option value={4}>4×</option>
                    </select>
                  </label>
                </div>
                <input
                  className="step-range"
                  type="range"
                  aria-label="Текущий шаг алгоритма"
                  min={0}
                  max={Math.max(0, result.steps.length - 1)}
                  value={step}
                  onChange={(e) => stepTo(Number(e.target.value))}
                  disabled={!result.steps.length}
                />
                {current && (
                  <div className="step-explanation" aria-live="polite">
                    <span className="step-dot">{current.index}</span>
                    <div>
                      <strong>{current.title}</strong>
                      <p>{current.explanation}</p>
                    </div>
                  </div>
                )}
                {current && (
                  <details
                    className="study transfer"
                    onToggle={() => setPlaying(false)}
                  >
                    <summary>Повторить в Excel и Mathcad</summary>
                    <p>
                      Шаг {step + 1} подчёркнут в книге Excel.{" "}
                      {method.family === "linear" &&
                      !["jacobi", "seidel"].includes(method.id)
                        ? "В Mathcad можно независимо проверить решение системы функцией lsolve."
                        : method.id === "fixed"
                          ? "В Mathcad проверьте, как изменилась величина x за этот шаг."
                          : "В Mathcad можно повторить действие с числами этого шага."}
                    </p>
                    <ExcelButton
                      label="Книга текущего расчёта"
                      active={step}
                      input={calculated}
                      results={[result]}
                    />
                    <StepFile
                      input={calculated}
                      result={result}
                      i={step}
                      title={method.title}
                    />
                  </details>
                )}
              </div>
              <div
                className={`result-panel panel ${result.status === "failed" ? "result-error" : ""}`}
              >
                <div className="panel-title">
                  <h2>Результат и проверка</h2>
                  <span className="badge">
                    {
                      {
                        converged: "Критерий выполнен",
                        completed: "Расчёт завершён",
                        warning: "Требует внимания",
                        failed: "Расчёт остановлен",
                        maxIterations: "Лимит итераций",
                      }[result.status]
                    }
                  </span>
                </div>
                <p role={result.status === "failed" ? "alert" : undefined}>
                  {result.message}
                </p>
                <div className="result-metrics">
                  <div>
                    <span>Приближение</span>
                    <strong>
                      {Array.isArray(result.solution)
                        ? `(${result.solution.map(fmt).join("; ")})`
                        : typeof result.solution === "number"
                          ? fmt(result.solution)
                          : "—"}
                    </strong>
                  </div>
                  <div>
                    <span>Невязка</span>
                    <strong>
                      {result.residual === undefined
                        ? "—"
                        : fmt(result.residual)}
                    </strong>
                  </div>
                  <div>
                    <span>Оценка ошибки</span>
                    <strong>
                      {result.errorBound === undefined
                        ? "Не установлена"
                        : fmt(result.errorBound)}
                    </strong>
                  </div>
                </div>
                <Verification input={calculated} result={result} />
                <p className="muted small-text">
                  Невязка показывает, насколько точно выполнено исходное
                  уравнение. Без дополнительных условий она не гарантирует
                  точность неизвестных.
                </p>
                {result.warnings.map((w, i) => (
                  <div className="notice" key={i}>
                    {w}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <section className="panel computation-table">
            <div className="panel-title">
              <div>
                <h2>Промежуточные вычисления</h2>
                <p className="muted small-text">
                  Выберите строку, чтобы вернуться к соответствующему действию.
                </p>
              </div>
              <div className="report-actions">
                <button
                  className="btn btn-small"
                  onClick={() => {
                    try {
                      sessionStorage.setItem(
                        "vm-compare-input",
                        JSON.stringify({
                          input: calculated,
                          family: method.family,
                        }),
                      );
                    } catch {}
                    location.hash = "/compare";
                  }}
                >
                  Сравнить на этих данных
                </button>
                {result.steps.length > 0 && (
                  <ExcelButton
                    active={step}
                    input={calculated}
                    results={[result]}
                  />
                )}
                <button
                  className="btn btn-small"
                  onClick={() => window.print()}
                >
                  Отчёт / PDF
                </button>
              </div>
            </div>
            <div className="print-input">
              <strong>Исходные данные: </strong>
              {method.family === "scalar" ? (
                [
                  "f(x) = " + calculated.expression,
                  ...(["bisection", "isolation"].includes(method.id)
                    ? ["[" + calculated.a + "; " + calculated.b + "]"]
                    : ["x₀ = " + calculated.x0]),
                  method.id === "newton"
                    ? "f′(x) = " + calculated.derivative
                    : method.id === "fixed"
                      ? "φ(x) = " + calculated.phi
                      : method.id === "chord"
                        ? "c = " + calculated.fixedEnd
                        : "",
                  method.id === "isolation"
                    ? "Отрезков " + calculated.subdivisions
                    : "ε = " + calculated.tolerance,
                ]
                  .filter(Boolean)
                  .join(" · ")
              ) : (
                <>
                  {calculated.matrix.map((v, i) => (
                    <div key={i}>
                      {v
                        .map((a, j) => fmt(a) + "·x" + (j + 1))
                        .join(" + ")
                        .replaceAll("+ -", "− ")}{" "}
                      = {fmt(calculated.rhs[i])}
                    </div>
                  ))}
                  {["jacobi", "seidel"].includes(method.id) && (
                    <div>
                      Старт ({calculated.initial.map(fmt).join("; ")}) · ε ={" "}
                      {fmt(calculated.tolerance)}
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Шаг</th>
                    <th>Действие</th>
                    {keys.map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.steps.map((s, i) => (
                    <tr key={i} className={step === i ? "current-row" : ""}>
                      <td>
                        <button
                          className="table-step"
                          onClick={() => stepTo(i)}
                          aria-label={`Перейти к шагу ${s.index}`}
                        >
                          {s.index}
                        </button>
                      </td>
                      <td>{s.title}</td>
                      {keys.map((k) => (
                        <td key={k}>
                          {typeof stepData(s)[k] === "number"
                            ? fmt(stepData(s)[k] as number)
                            : (stepData(s)[k] ?? "—")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {!result.steps.length && (
                <p className="empty-state">
                  Нет вычислительных шагов. Проверьте исходные данные и условия
                  метода.
                </p>
              )}
            </div>
            <p className="small-text muted">
              В таблице числа сокращены для чтения. В Excel показан последний
              выполненный расчёт.
            </p>
            <details className="study">
              <summary>Mathcad · пример темы и функции</summary>
              <MathFile c={method.family === "scalar" ? 1 : 2} />
            </details>
          </section>
          {result.steps.some((s) => s.residual !== undefined) && (
            <section className="panel convergence-panel">
              <h2>Как меняется невязка</h2>
              <ConvergencePlot results={[result]} />
            </section>
          )}
          <aside className="takeaway">
            <strong>Запомнить</strong>
            <span>{method.takeaway}</span>
          </aside>
        </>
      )}
      {tab === "theory" && (
        <section className="theory-grid">
          <div className="panel">
            <span className="eyebrow">Математический смысл</span>
            <h2>Простыми словами</h2>
            <p>{method.intuition}</p>
            <h3>Строгое описание</h3>
            <p>{method.formal}</p>
            <h3>Расчётные формулы</h3>
            {method.formulas.map((f, i) => (
              <Formula key={i} block>
                {f}
              </Formula>
            ))}
          </div>
          <div className="panel">
            <h2>Условия применимости</h2>
            <ul className="content-list">
              {method.conditions.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
            <div className="notice">
              Достаточное условие гарантирует сходимость при выполнении всех
              предпосылок. Его нарушение само по себе не доказывает
              расходимость.
            </div>
            <h3>Типичные ошибки</h3>
            <ul className="content-list errors-list">
              {method.errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
            <p className="muted small-text">
              Основа: учебные карточки, страницы {method.sourcePages.join(", ")}
              . Интерактивный материал расширяет их содержание.
            </p>
          </div>
        </section>
      )}
      {tab === "questions" && (
        <section className="panel questions-panel">
          <span className="eyebrow">Подготовка к защите</span>
          <h2>Сначала ответьте своими словами</h2>
          <p className="muted">
            Объясните ход мысли, затем раскройте разбор и сравните с вашим
            ответом.
          </p>
          {method.questions.map((q, i) => (
            <details className="question" key={i}>
              <summary>{q.question}</summary>
              <p>{q.answer}</p>
            </details>
          ))}
          <h3>Практическое задание</h3>
          <p>
            Измените исходные данные, сформулируйте условия применимости и
            объясните основание остановки алгоритма. Сохраните книгу Excel и
            подготовьте вывод о невязке и точности.
          </p>
          <button
            className="btn btn-primary"
            onClick={() => setTab("experiment")}
          >
            Вернуться к эксперименту
          </button>
        </section>
      )}
    </article>
  );
}
function Verification({
  input,
  result,
}: {
  input: SolverInput;
  result: SolverResult;
}) {
  if (result.solution === undefined) return null;
  try {
    if (typeof result.solution === "number") {
      const f = compileExpression(input.expression);
      const y = f(result.solution);
      return (
        <div className="verification">
          <strong>Подстановка в исходное уравнение</strong>
          <p>
            f({fmt(result.solution)}) = {fmt(y)}. Сравниваем с нулём.
          </p>
        </div>
      );
    }
    const x = result.solution;
    return (
      <div className="verification">
        <strong>Подстановка в каждую строку Ax = b</strong>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Строка</th>
                <th>Левая часть Ax</th>
                <th>Правая часть b</th>
                <th>Разность</th>
              </tr>
            </thead>
            <tbody>
              {input.matrix.map((row, i) => {
                const lhs = row.reduce((sum, a, j) => sum + a * x[j], 0);
                return (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{fmt(lhs)}</td>
                    <td>{fmt(input.rhs[i])}</td>
                    <td>{fmt(lhs - input.rhs[i])}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  } catch {
    return (
      <p className="notice">
        Не удалось подставить результат в исходную функцию. Проверьте её область
        определения.
      </p>
    );
  }
}
