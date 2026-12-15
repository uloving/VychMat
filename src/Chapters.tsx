import { methods } from "./content/methods";
import { presets } from "./content/presets";
import type { SolverInput, SolverResult } from "./types";
import { useState } from "react";
export const titles = [
  "Введение и погрешности",
  "Численные методы решения уравнений",
  "Решение систем линейных алгебраических уравнений",
  "Численное интегрирование",
  "Интерполяция и аппроксимация",
  "Численные методы решения обыкновенных дифференциальных уравнений",
];
export const short = [
  "Введение и погрешности",
  "Решение уравнений",
  "Линейные системы",
  "Интегрирование",
  "Интерполяция и аппроксимация",
  "Дифференциальные уравнения",
];
export const group = [0, 1, 2, 3, 4, 5, 2, 5, 5];
const desc = [
  "Какой частью точности приходится жертвовать при округлении? Сравните приближение с точным числом.",
  "Сначала найдите отрезки, на которых функция меняет знак. Затем уточните каждый корень до нужной точности.",
  "Ищем набор чисел, который одновременно выполняет все равенства. Проверяем ответ подстановкой в каждую строку.",
  "Разбейте область под графиком на простые фигуры. Проследите, как из их площадей получается интеграл.",
  "Интерполяция проходит через все узлы. Аппроксимация подбирает общую зависимость. Метод наименьших квадратов (МНК) помогает её найти.",
  "Начните с известной точки и двигайтесь по наклону решения. Сравните методы Эйлера и Рунге — Кутты на одной сетке.",
];
const functions = [
  [
    "round(a, n) • округляет a до n знаков после запятой. Для √2 при n = 3 получаем 1,414.",
    "|a − b| • модуль разности даёт абсолютную погрешность. Разделите её на |a|, если точное a не равно нулю.",
  ],
  [
    "root(f(x), x, a, b) • ищет один корень по переменной x на [a, b]. Проверьте непрерывность и разные знаки на концах.",
    "TOL • точность численных процедур. В листе задано 10⁻⁸, чтобы проверить ответ до тысячных.",
    "d/dx • оператор производной для метода касательных. Для простых итераций задайте φ(x) и проверяйте |φ′| < 1 на всём отрезке вместе с условием φ([a,b]) ⊆ [a,b].",
  ],
  [
    "ORIGIN := 1 • нумерация с единицы. Введите A как квадратную матрицу, B как столбец.",
    "lsolve(A, B) • решает систему A·X = B. Для проверки вычислите A·X − B.",
    "augment(A, B) • добавляет правый столбец. rref приводит расширенную матрицу к приведённому ступенчатому виду. submatrix выделяет ответ.",
    "normi(A·X − B) • максимальная абсолютная невязка по строкам. Для прогонки в листе определена собственная программа prog.",
  ],
  [
    "ORIGIN := 0 • первый узел имеет индекс 0. Задайте h := (b − a)/n и xᵢ := a + i·h для i от 0 до n.",
    "Σ • оператор суммы. Слева берите i от 0 до n−1, справа от 1 до n. Для середины вычисляйте f(xᵢ + h/2).",
    "∫ • вставьте определённый интеграл с пределами a, b и переменной x. Сравните его с суммой. В листе S − I сохраняет знак отклонения.",
  ],
  [
    "slope(X, Y) • наклон прямой. intercept(X, Y) • её высота при x = 0. Запишите g(x) := intercept(X,Y) + slope(X,Y)·x.",
    "linterp(X, Y, x) • линейная интерполяция между соседями. Сначала упорядочьте X по возрастанию вместе с Y.",
    "lspline(X,Y) • коэффициенты кубического сплайна с линейными граничными условиями. Передайте их первым аргументом в interp(V,X,Y,x).",
    "regress(X,Y,k) • коэффициенты полиномиальной регрессии степени k для последующего вызова interp(V,X,Y,x).",
  ],
  [
    "cos(y) • косинус угла в радианах. Введите f(x,y) := 0.9·x + cos(y).",
    "В листе a, b, c, d обозначают четыре приращения. Каждое уже умножено на h. Для Эйлера прибавьте только a. Для Рунге — Кутты прибавьте (a+2b+2c+d)/6.",
    "rkfixed(Y, x₀, x₁, N, D) • встроенный расчёт с постоянным шагом. Y — столбец начальных значений, D(x,Y) возвращает столбец производных, N — число шагов. Первый столбец ответа содержит x.",
  ],
];
const mcNames = [
  "Округление √2",
  "Три корня многочлена",
  "Шесть примеров решения систем",
  "Квадратурные формулы",
  "Метод наименьших квадратов и интерполяция",
  "Первый шаг Эйлера и Рунге — Кутты",
];
async function downloadExample(c: number) {
  try {
    const file = await fetch("./examples/Tema-" + (c + 1) + ".xmcd");
    if (!file.ok) throw Error();
    const a = document.createElement("a");
    a.download = "Тема " + (c + 1) + " — " + mcNames[c] + ".xmcd";
    a.href = URL.createObjectURL(
      new Blob([await file.arrayBuffer()], {
        type: "application/octet-stream",
      }),
    );
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  } catch {
    alert("Файл примера недоступен. Проверьте папку app/examples.");
  }
}
export function MathFile({ c }: { c: number }) {
  return (
    <div className="mc">
      <h3>Mathcad 15 · {mcNames[c]}</h3>
      <p>
        Учебный лист с заданными числами. Откройте его в Mathcad, измените
        исходное значение и нажмите Ctrl+F9 для пересчёта.
      </p>
      <button className="btn btn-primary" onClick={() => downloadExample(c)}>
        Скачать пример .xmcd
      </button>
      <h3>Функции и обозначения</h3>
      {functions[c].map((x) => (
        <p key={x}>{x}</p>
      ))}
    </div>
  );
}
export function ExcelButton({
  lab,
  input,
  results,
  active,
  label = "Скачать Excel .xlsx",
}: {
  lab?: [number, number, number, number[]?, number?, import("./custom").Draft?];
  input?: SolverInput;
  results?: SolverResult[];
  active?: number;
  label?: string;
}) {
  const [state, set] = useState("");
  return (
    <>
      <button
        className="btn btn-small"
        disabled={state === "…"}
        onClick={async () => {
          set("…");
          try {
            const b = await import("./books");
            const file = lab
              ? b.labBook(...lab)
              : b.methodBook(input!, results!, active);
            await b.save(
              file,
              lab
                ? "Тема " +
                    (group[lab[0]] + 1) +
                    " — " +
                    file.worksheets[0].getCell("A1").text
                : results!.length > 1
                  ? "Сравнение методов"
                  : file.worksheets[0].name,
            );
            set("");
          } catch (e) {
            set("Не удалось создать файл. " + String(e));
          }
        }}
      >
        {state === "…" ? "Подготовка…" : label}
      </button>
      {state.length > 1 && <span role="alert">{state}</span>}
    </>
  );
}
export function Catalog({ progress }: { progress: string[] }) {
  return (
    <div className="lab">
      <span className="eyebrow">Практикум · 6 тем</span>
      <h1>Вычислительная математика</h1>
      <p>
        Выберите тему, пройдите расчёт по шагам и повторите его в Excel или
        Mathcad.
      </p>
      <div className="courses">
        {titles.map((title, i) => (
          <a key={title} className="panel" href={"#/topic" + (i + 1)}>
            <div className="unit">
              <span>Тема 0{i + 1}</span>
              <b>{["Δ", "ƒ(x)", "Ax = b", "∫", "Σ", "y′"][i]}</b>
            </div>
            <h2>{title}</h2>
            <p>{desc[i]}</p>
            <Meter ids={units[i]} progress={progress} />
            <strong>Перейти к теме →</strong>
          </a>
        ))}
      </div>
    </div>
  );
}
function jump(id: string) {
  const p = presets.find((x) => x.id === "guide-left")!;
  sessionStorage.setItem(
    "vm-pending-input",
    JSON.stringify({
      ...p.input,
      ...(id === "isolation" ? { a: -2, b: 1 } : {}),
      tolerance: 0.001,
      x0: id === "chord" ? -1.3 : -1.4,
    }),
  );
  location.hash = "/method/" + id;
}
export function Chapter({ c, progress }: { c: number; progress: string[] }) {
  const items = curriculum[c];
  return (
    <div className="lab">
      <a className="eyebrow" href="#/home">
        ← Курс · Тема {c + 1}
      </a>
      <h1>{titles[c]}</h1>
      <p>{desc[c]}</p>
      <Meter ids={units[c]} progress={progress} />
      {c === 1 && (
        <section className="panel">
          <h2>Общий пример · x⁴ − 4x³ − 8x² + 1 = 0</h2>
          <p>
            На [−2; 1] с шагом 0,1 найдите три смены знака. Для уточнения
            выберите в тренажёре один из трёх отрезков. Требуемая точность
            0,001.
          </p>
          <div className="choices">
            <button
              className="btn btn-primary"
              onClick={() => jump("isolation")}
            >
              1. Найти отрезки
            </button>
            <button className="btn" onClick={() => jump("bisection")}>
              2. Уточнить первый корень
            </button>
          </div>
          <details>
            <summary>Как выполнить «Подбор параметра» в Excel</summary>
            <p>
              Откройте «Найти отрезки» и скачайте Excel под графиком. На листе
              «Подбор параметра» введите в A6 начальное x. В меню «Данные» →
              «Анализ что если» → «Подбор параметра» задайте для B6 значение 0,
              изменяя A6. Повторите с разными начальными точками. Для первого,
              второго и третьего корня можно взять −1,35, −0,45 и 0,35.
            </p>
          </details>
        </section>
      )}
      <div className="chaplinks">
        {items.map(({ route: id, title, sub, ids }) => (
          <a key={id} href={"#/" + id} className="panel">
            <strong>{title} →</strong>
            <span>{sub}</span>
            <Meter ids={ids} progress={progress} />
          </a>
        ))}
      </div>
      <section className="panel">
        <details>
          <summary>Mathcad · {mcNames[c]} и справка по функциям</summary>
          <MathFile c={c} />
        </details>
      </section>
    </div>
  );
}

import { topics } from "./course";
export const labId = (t: number, i: number) => "lab" + t + ":" + i;
const links = [
  [
    [
      "lab0",
      "Округление и усечение",
      "Сравните абсолютную и относительную погрешности.",
    ],
  ],
  [
    [
      "lab1",
      "Метод секущих",
      "В отличие от метода хорд оба конца перемещаются.",
    ],
  ],
  [
    [
      "lab2",
      "Проверка подстановкой",
      "Общий вариант. Найдите z, при котором все три разности равны нулю.",
    ],
    [
      "lab6",
      "Нелинейные системы",
      "Пересечение окружности и параболы. Ньютон и простая итерация.",
    ],
  ],
  [
    [
      "lab3",
      "Прямоугольники, трапеции и Симпсон",
      "Пять способов вычислить один интеграл.",
    ],
  ],
  [
    [
      "lab4",
      "Интерполяция",
      "Полиномы Лагранжа и Ньютона, линейная интерполяция.",
    ],
    [
      "fit",
      "Метод наименьших квадратов (МНК)",
      "Подберите прямую или степенную зависимость по десяти измерениям.",
    ],
  ],
  [
    [
      "lab5",
      "Задача Коши",
      "Эйлер, Эйлер с пересчётом и Рунге — Кутта четвёртого порядка.",
    ],
    [
      "lab7",
      "Системы дифференциальных уравнений",
      "Сравните орбиту с окружностью.",
    ],
    ["lab8", "Краевая задача", "Конечные разности и метод пристрелки."],
  ],
];
export const curriculum = links.map((labs, c) => [
  ...methods
    .filter((v) =>
      c === 1 ? v.family === "scalar" : c === 2 && v.family === "linear",
    )
    .map((v) => ({
      route: "method/" + v.id,
      title: v.title,
      sub: v.summary,
      ids: [v.id as string],
    })),
  ...labs.map(([route, title, sub]) => {
    const t = route === "fit" ? 4 : Number(route.slice(3));
    const ids = topics[t].slice(1).map((_, i) => labId(t, i));
    return {
      route,
      title,
      sub,
      ids:
        route === "fit"
          ? ids.slice(3)
          : route === "lab4"
            ? ids.slice(0, 3)
            : ids,
    };
  }),
]);
export const units = curriculum.map((items) =>
  items.flatMap((item) => item.ids),
);
export const allIds = units.flat();
export function count(ids: string[], progress: string[]) {
  return ids.filter((id) => progress.includes(id)).length;
}
export function Meter({
  ids,
  progress,
}: {
  ids: string[];
  progress: string[];
}) {
  const n = count(ids, progress);
  return (
    <div className="unit-meter">
      <progress value={n} max={ids.length} aria-label="Прогресс изучения" />
      <small>
        {n === ids.length ? "✓ Изучено" : "Изучено"} {n} / {ids.length}
      </small>
    </div>
  );
}
