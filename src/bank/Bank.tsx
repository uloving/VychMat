import { useState } from "react";
import { bankEntries, names, sizes, type Exercise } from "./data";
import { Formula } from "../components/Formula";
import { notation } from "../CustomEditor";
import { storeEntry, readShelf } from "../Shelf";
import { choices, forClassic, forLab } from "../taskMethods";
import { custom } from "../custom";
import { Intro } from "./Intro";
import { Models } from "./Models";
import "./bank.css";

function ExerciseCard({ e }: { e: Exercise }) {
  const [id, pick] = useState(e.origin),
    [err, E] = useState(""),
    [saved, S] = useState(() => {
      try {
        return readShelf().some((x) => x.id === e.id + "-copy");
      } catch {
        return false;
      }
    });
  const save = () => {
    try {
      if (!readShelf().some((x) => x.id === e.id + "-copy"))
        storeEntry({ ...e, id: e.id + "-copy" });
      S(true);
    } catch {
      E("Не удалось сохранить копию задачи на устройстве.");
    }
  };
  const open = () => {
    try {
      if (/^\d+$/.test(id)) custom(e.t, +id, forLab(e, +id));
      else forClassic(e, id);
      location.hash = "/saved/" + e.id + "/" + id;
    } catch (ex) {
      E((ex as Error).message);
    }
  };
  return (
    <article className="panel saved-card">
      <h3>{e.caption}</h3>
      <div className="saved-preview">
        {e.t === 2 ? (
          e.v.matrix
            .split("\n")
            .map((line, i) => line + "   │   " + e.v.rhs.split(" ")[i])
            .join("\n")
        ) : e.t === 4 ? (
          "x   " + e.v.xs + "\ny   " + e.v.ys
        ) : (
          <Formula block tex={notation(e.t, e.v)} />
        )}
      </div>
      {(e.t === 5 || e.t === 7) && (
        <b>
          {e.t === 7 ? "u₀ = " + e.v.y + " · v₀ = " + e.v.z + " · t" : "x"} ∈ [
          {e.v.a}, {e.v.b}]
        </b>
      )}
      <p>{e.hint}</p>
      {e.t === 4 && <Models v={e.v} />}
      <label>
        Метод решения
        <select
          value={id}
          onChange={(ev) => {
            pick(ev.target.value);
            E("");
          }}
        >
          {choices(e.t)
            .filter((o) => o.id !== "fixed" && !(e.t === 2 && o.id === "0"))
            .map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
        </select>
      </label>
      {err && <p role="alert">{err}</p>}
      <div className="saved-actions">
        <button className="btn btn-primary" onClick={open}>
          Решить
        </button>
        <button
          className="btn"
          onClick={() => (location.hash = "/library/" + e.id + "/compare")}
        >
          Сравнить методы
        </button>
        {saved ? (
          <a href={"#/library/" + e.id + "-copy"}>К моей копии →</a>
        ) : (
          <button className="text-button" onClick={save}>
            В мои задачи
          </button>
        )}
      </div>
    </article>
  );
}
export function bankLink(id: string) {
  const [, lab, n] = id.split("-");
  return "#/bank/" + lab + "/" + n;
}
export const isBank = (id: string) => /^bank-\d+-\d+-\d+$/.test(id);
export function Bank({ page }: { page: string }) {
  const [, l, v] = page.split("/");
  const lab = Number.isInteger(+l) && sizes[+l - 1] ? +l : 1;
  const no = Number.isInteger(+v) && +v > 0 && +v <= sizes[lab - 1] ? +v : 1;
  const tasks = bankEntries(lab, no);
  return (
    <div className="shelf bank">
      <h1>Банк заданий</h1>
      <p>
        Выберите лабораторную работу и свой вариант.{" "}
        {lab === 1 ? "Выберите точку на графике и раскройте вычисления под формулой." : "Сохраните копию в «Мои задачи», чтобы вернуться к ней или изменить параметры."}
      </p>
      <div className="saved-actions">
        {sizes.map((_, i) => (
          <a
            href={"#/bank/" + (i + 1) + "/" + (no <= sizes[i] ? no : 1)}
            className={"btn " + (lab === i + 1 ? "btn-primary" : "")}
            key={i}
          >
            ЛР {i + 1}
          </a>
        ))}
      </div>
      <h2>{names[lab - 1]}</h2>
      <h3>Вариант {no}</h3>
      <div className="variants">
        {Array.from({ length: sizes[lab - 1] }, (_, i) => (
          <a
            key={i}
            href={"#/bank/" + lab + "/" + (i + 1)}
            aria-current={no === i + 1 ? "page" : undefined}
            className={"btn btn-small " + (i + 1 === no ? "btn-primary" : "")}
          >
            {i + 1}
          </a>
        ))}
      </div>
      {lab === 1 && (
        <p>
          Для первых трёх заданий варианты повторяются через 15, 14 и 22 номера
          соответственно. Двигайте ползунок под графиком для проверки значений.
        </p>
      )}
      {lab === 2 && (
        <p>
          Исходный интервал [−10, 10]. Для каждого корня показана отдельная
          карточка. Производная и рабочие отрезки рассчитаны для тренажёра.
        </p>
      )}
      {lab === 3 && [7, 16].includes(no) && (
        <p className="notice">
          В системе А третья строка коэффициентов равна сумме первых двух.
          Сравните правые части и проверьте совместность методом Гаусса.
        </p>
      )}
      {lab >= 5 && (
        <p>
          На листе одно условие для вариантов{" "}
          {((no - 1) % (lab === 5 ? 10 : 8)) + 1} и{" "}
          {((no - 1) % (lab === 5 ? 10 : 8)) + 1 + (lab === 5 ? 10 : 8)}.
        </p>
      )}
      {lab === 1 ? (
        <Intro key={no} no={no} />
      ) : (
        <div className="shelf-grid">
          {tasks.map((e) => (
            <ExerciseCard e={e} key={e.id} />
          ))}
        </div>
      )}
    </div>
  );
}
const log = [
  [
    "2.9",
    "Банк заданий и история изменений",
    "Лабораторные работы 1–6 доступны по номерам вариантов. Добавлены графики функций, проверка сумм и произведений, кубический сплайн и сравнение полиномиальных моделей.",
  ],
  [
    "2.8",
    "Сравнение в Mathcad",
    "Один лист XMCD с условием, шагами, вычисляемыми проверками и общими графиками.",
  ],
  [
    "2.7",
    "Сравнение в Excel",
    "Сводка и диаграммы связаны с листами отдельных методов.",
  ],
  [
    "2.6",
    "Сравнение методов",
    "Общий график, число итераций и проверка по точному ответу.",
  ],
  [
    "2.5",
    "Мои задачи",
    "Можно сохранять, искать и повторно решать собственные задачи.",
  ],
  [
    "2.4",
    "Свои условия",
    "Редакторы во всех 34 методах, крупные формулы и подписи графиков.",
  ],
  [
    "2.3",
    "Разбор по шагам",
    "Выбранный шаг можно проверить в Excel и Mathcad.",
  ],
  [
    "2.0–2.2",
    "Приложение для Windows",
    "Установщик, шесть тем курса, раскрывающееся меню и прогресс изучения.",
  ],
];
export function Changes() {
  return (
    <div className="bank">
      <h1>История изменений</h1>
      <p>Установлена версия 2.9.0</p>
      {log.map(([version, title, body]) => (
        <article key={version} className="panel release">
          <b>{version}</b>
          <div>
            <h3>{title}</h3>
            <p>{body}</p>
            {version === "2.9" && (
              <a className="btn btn-primary" href="#/bank">
                Открыть банк заданий
              </a>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
