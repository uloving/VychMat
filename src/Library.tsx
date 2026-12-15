import { isBank, bankLink } from "./bank/Bank";
import { findBank } from "./bank/data";
import { useState } from "react";
import { group, short } from "./Chapters";
import { topics } from "./course";
import { methods } from "./content/methods";
import { readShelf, storeEntry, type Entry } from "./Shelf";
import { Lab } from "./Lab";
import { MethodWorkspace } from "./components/MethodWorkspace";
import { compileExpression } from "./core/expression";
import { num } from "./mathInput";
import { custom } from "./custom";
import { Formula } from "./components/Formula";
import { fields, notation } from "./CustomEditor";

import { choices, forClassic, forLab } from "./taskMethods";
export { choices, forClassic, forLab } from "./taskMethods";
import { CompareSaved } from "./CompareSaved";
function Card({ e, refresh }: { e: Entry; refresh: (rows: Entry[]) => void }) {
  const [id, pick] = useState(e.origin),
    [mode, set] = useState(""),
    [name, N] = useState(e.name),
    [err, E] = useState("");
  const [der, D] = useState(e.derivative ?? ""),
    [phi, P] = useState(e.phi ?? "");
  function update(next: Entry, remove = false) {
    try {
      refresh(storeEntry(next, remove));
      set("");
      E("");
      return true;
    } catch {
      E("Не удалось записать изменения на этом устройстве.");
      return false;
    }
  }
  function compare() {
    const next = {
      ...e,
      derivative: der.trim() || undefined,
      phi: phi.trim() || undefined,
    };
    if (next.derivative !== e.derivative || next.phi !== e.phi) {
      try {
        if (next.derivative) compileExpression(next.derivative);
        if (next.phi) compileExpression(next.phi);
      } catch (error) {
        E((error as Error).message);
        return;
      }
      if (!update(next)) return;
    }
    location.hash = "/library/" + e.id + "/compare";
  }
  function open() {
    const next = {
      ...e,
      ...(id === "newton"
        ? { derivative: der.trim() }
        : id === "fixed"
          ? { phi: phi.trim() }
          : {}),
    };
    try {
      if (id === "newton" && !der.trim())
        throw Error("Введите производную для метода Ньютона.");
      if (id === "fixed" && !phi.trim())
        throw Error("Задайте функцию итерации.");
      if (methods.some((m) => m.id === id)) forClassic(next, id);
      else custom(e.t, +id, forLab(next, +id));
      if (
        (next.derivative !== e.derivative || next.phi !== e.phi) &&
        !update(next)
      )
        return;
      location.hash = "/saved/" + e.id + "/" + id;
    } catch (ex) {
      E((ex as Error).message);
    }
  }
  let formula = "";
  try {
    formula = notation(e.t, e.v);
  } catch {}
  const labels = fields(e.t, Number(e.origin) || 0);
  return (
    <article className="panel saved-card">
      <small>
        {topics[e.t][0]} · {choices(e.t).find((o) => o.id === e.origin)?.name}
      </small>
      <h3>{e.name}</h3>
      <div className="saved-preview">
        {formula ? (
          <>
            <Formula tex={formula} block />
            {e.t === 1 && (
              <small>
                Точки · {e.v.a} и {e.v.b}
              </small>
            )}
          </>
        ) : e.t === 2 ? (
          e.v.matrix
            .split("\n")
            .map((row, i) => row + "  │  " + e.v.rhs.trim().split(/[;\s]+/)[i])
            .join("\n")
        ) : e.t === 4 ? (
          "x   " + e.v.xs + "\ny   " + e.v.ys
        ) : (
          [e.v.number, e.v.f, e.v.g, e.v.a && "[" + e.v.a + " ; " + e.v.b + "]"]
            .filter(Boolean)
            .join("    ")
        )}
      </div>
      <details>
        <summary>Исходные данные</summary>
        {labels.map(([k, label]) => (
          <p key={k}>
            {e.t === 1 && k === "n" ? "Максимум итераций" : label} ·{" "}
            <strong>
              {k === "n" && e.input ? e.input.maxIterations : e.v[k]}
            </strong>
          </p>
        ))}
      </details>
      <label>
        Метод решения
        <select
          value={id}
          onChange={(ev) => {
            pick(ev.target.value);
            E("");
          }}
        >
          {choices(e.t).map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </label>
      {id === "newton" && (
        <label>
          Производная f′(x)
          <input
            value={der}
            placeholder="Введите производную"
            onChange={(ev) => D(ev.target.value)}
          />
        </label>
      )}
      {id === "fixed" && (
        <label>
          Функция φ(x) для x = φ(x)
          <input
            value={phi}
            placeholder="Введите функцию итерации"
            onChange={(ev) => P(ev.target.value)}
          />
        </label>
      )}
      {e.t === 3 && id === "4" && num(e.v.n) % 2 !== 0 && (
        <small>
          Для Симпсона возьмём чётное число отрезков · {num(e.v.n) + 1}
        </small>
      )}
      {e.t === 6 && id === "1" && e.origin === "0" && (
        <small>
          Итерации x − F и y − G имеют те же решения. Сходимость зависит от
          системы.
        </small>
      )}
      {e.t === 1 && id === "0" && e.input && e.input.maxIterations > 100 && (
        <small>У секущих предел в 100 итераций.</small>
      )}
      {err && (
        <p role="alert" className="notice error">
          {err}
        </p>
      )}
      <div className="saved-actions">
        {mode === "delete" ? (
          <>
            <b>Удалить эту задачу?</b>
            <button className="btn" onClick={() => update(e, true)}>
              Да, удалить
            </button>
          </>
        ) : mode === "edit" ? (
          <>
            <input
              aria-label="Новое название"
              maxLength={90}
              value={name}
              onChange={(ev) => N(ev.target.value)}
            />
            <button
              className="btn"
              disabled={!name.trim()}
              onClick={() => update({ ...e, name: name.trim() })}
            >
              Готово
            </button>
          </>
        ) : (
          <>
            <button className="btn btn-primary" onClick={open}>
              Решить
            </button>
            <button className="btn" onClick={compare}>
              Сравнить методы
            </button>
            <button
              className="text-button"
              onClick={() => {
                N(e.name);
                set("edit");
              }}
            >
              Переименовать
            </button>
            <button className="text-button" onClick={() => set("delete")}>
              Удалить
            </button>
          </>
        )}
        {mode && (
          <button className="text-button" onClick={() => set("")}>
            Отмена
          </button>
        )}
      </div>
    </article>
  );
}
export function Library({
  page,
  progress,
  toggle,
}: {
  page: string;
  progress: string[];
  toggle: (id: string) => void;
}) {
  const [rows, refresh] = useState(() => {
    try {
      return readShelf();
    } catch {
      return null;
    }
  });
  const [q, Q] = useState(""),
    [filter, F] = useState(-1);
  if (!rows) return <p>Не удалось прочитать библиотеку на этом устройстве.</p>;
  const focus = page.startsWith("library/") ? page.split("/")[1] : "";
  if (focus && page.endsWith("/compare")) {
    const task = isBank(focus)
      ? findBank(focus)
      : rows.find((x) => x.id === focus);
    if (task) return <CompareSaved e={task} />;
  }
  if (page.startsWith("saved/")) {
    const [, key, id] = page.split("/");
    const e = isBank(key) ? findBank(key) : rows.find((x) => x.id === key);
    const method = methods.find((m) => m.id === id);
    try {
      if (!e || !choices(e.t).some((x) => x.id === id))
        throw Error("Задача больше не доступна.");
      const draft = method ? undefined : forLab(e, +id);
      if (draft) custom(e.t, +id, draft);
      return (
        <>
          <div className="save-strip">
            {isBank(key) ? (
              <a href={bankLink(key)}>← Банк заданий</a>
            ) : (
              <a href="#/library">← Мои задачи</a>
            )}
            <b>{e.name}</b>
            {isBank(key) ? (
              <a href={"#/library/" + key + "/compare"}>Сравнить методы</a>
            ) : (
              <a href={"#/library/" + e.id}>Решить другим методом</a>
            )}
          </div>
          {method ? (
            <MethodWorkspace
              seed={forClassic(e, id)}
              method={method}
              done={progress.includes(id)}
              onDone={() => toggle(id)}
            />
          ) : (
            <Lab
              seed={draft}
              t={e.t}
              initial={+id}
              progress={progress}
              toggle={toggle}
              selectFit={() => {}}
            />
          )}
        </>
      );
    } catch (ex) {
      return (
        <p>
          {(ex as Error).message} <a href="#/library">Мои задачи</a>
        </p>
      );
    }
  }
  const visible = rows.filter(
    (e) =>
      (!focus || focus === e.id) &&
      (filter < 0 || group[e.t] === filter) &&
      [e.name, topics[e.t][0], ...Object.values(e.v)]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <div className="shelf">
      <h1>Мои задачи</h1>
      <p>
        Нажмите «Сравнить методы», чтобы решить задачу всеми подходящими
        способами. Изменённый вариант можно сохранить отдельно. Задачи хранятся
        на этом устройстве.
      </p>
      {focus ? (
        <a href="#/library">← Все задачи</a>
      ) : (
        <div className="saved-actions">
          <input
            aria-label="Поиск задач"
            placeholder="Название или формула"
            value={q}
            onChange={(ev) => Q(ev.target.value)}
          />
          <select
            aria-label="Тема"
            value={filter}
            onChange={(ev) => F(+ev.target.value)}
          >
            <option value={-1}>Все темы · {rows.length}</option>
            {short.map((name, i) => (
              <option key={i} value={i}>
                {i + 1}. {name} · {rows.filter((e) => group[e.t] === i).length}
              </option>
            ))}
          </select>
        </div>
      )}
      {!visible.length && (
        <div className="panel">
          {rows.length
            ? "Задач с такими условиями поиска нет."
            : "Откройте метод, примените свою задачу и нажмите «Сохранить в библиотеку»."}{" "}
          <a href="#/home">К обзору курса →</a>
        </div>
      )}
      {short.map((s, i) => {
        const items = visible.filter((e) => group[e.t] === i);
        return items.length ? (
          <section key={i}>
            <h2>
              Тема {i + 1} · {s}
            </h2>
            <div className="shelf-grid">
              {items.map((e) => (
                <Card key={e.id} e={e} refresh={refresh} />
              ))}
            </div>
          </section>
        ) : null;
      })}
    </div>
  );
}
