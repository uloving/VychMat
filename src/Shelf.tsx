import { useState } from "react";
import { group, short } from "./Chapters";
import { topics } from "./course";
import type { SolverInput } from "./types";
import type { Draft } from "./custom";
import "./Shelf.css";

export type Task = {
  t: number;
  origin: string;
  v: Draft;
  input?: SolverInput;
  derivative?: string;
  phi?: string;
};
export type Entry = Task & { id: string; name: string };
const key = "nm-library-v1";
export function readShelf(): Entry[] {
  const data = JSON.parse(localStorage.getItem(key) ?? "[]");
  if (
    !Array.isArray(data) ||
    !data.every(
      (e) =>
        e &&
        typeof e.name === "string" &&
        typeof e.id === "string" &&
        Number.isInteger(e.t) &&
        topics[e.t] &&
        e.v &&
        Object.values(e.v).every((x) => typeof x === "string"),
    )
  )
    throw Error("Библиотека недоступна");
  return data;
}
export function storeEntry(e: Entry, remove = false) {
  const all = readShelf().filter((x) => x.id !== e.id);
  if (!remove) all.unshift(e);
  localStorage.setItem(key, JSON.stringify(all));
  return all;
}
export function classicTask(
  origin: string,
  t: number,
  input: SolverInput,
  answer?: number[],
): Task {
  const { expression, a, b, tolerance, maxIterations, matrix, rhs, initial } =
    input;
  const v: Draft =
    t === 1
      ? {
          f: expression,
          a: String(a),
          b: String(b),
          eps: String(tolerance),
          n: String(Math.min(100, maxIterations)),
        }
      : {
          matrix: matrix.map((r) => r.join(" ")).join("\n"),
          rhs: rhs.join(" "),
          vector: (answer ?? initial).join(" "),
        };
  return {
    origin,
    t,
    v,
    input,
    derivative: origin === "newton" ? input.derivative : undefined,
    phi: origin === "fixed" ? input.phi : undefined,
  };
}
export function SaveTask({ task }: { task: Task }) {
  const [open, set] = useState(false),
    [name, N] = useState(""),
    [msg, M] = useState("");
  const chapter = group[task.t];
  return (
    <div className="save-strip">
      {!open ? (
        <button
          className="btn btn-small"
          onClick={() => {
            set(true);
            M("");
          }}
        >
          Сохранить в библиотеку
        </button>
      ) : (
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            if (!name.trim()) {
              M("Введите название задачи");
              return;
            }
            try {
              const e = { ...task, id: crypto.randomUUID(), name: name.trim() };
              storeEntry(e);
              set(false);
              N("");
              M("Сохранено · " + e.name);
            } catch {
              M(
                "Не удалось сохранить. Проверьте свободное место и доступ к хранилищу.",
              );
            }
          }}
        >
          <label>
            Тема {chapter + 1} · {short[chapter]}
            <input
              autoFocus
              aria-label="Название задачи"
              placeholder="Например, вариант 12"
              maxLength={90}
              required
              value={name}
              onChange={(e) => N(e.target.value)}
            />
          </label>
          <button className="btn btn-primary">Сохранить</button>
          <button
            type="button"
            className="text-button"
            onClick={() => {
              set(false);
              M("");
            }}
          >
            Отмена
          </button>
        </form>
      )}
      <span role="status">{msg}</span>
      <a href="#/library">Мои задачи</a>
    </div>
  );
}
