import { useEffect, useRef, useState } from "react";
import { methods } from "./content/methods";
import { MethodWorkspace } from "./components/MethodWorkspace";
import { Modules } from "./modules/Modules";
import { Bank, Changes } from "./bank/Bank";
import { Library } from "./Library";
import { Lab } from "./Lab";
import {
  Catalog,
  Chapter,
  group,
  short,
  curriculum,
  units,
  allIds,
  count,
} from "./Chapters";

function read<T>(key: string, fallback: T): T {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    if (key === "nm-theme") return (value === "dark" ? "dark" : "light") as T;
    if (key === "nm-progress")
      return (
        Array.isArray(value)
          ? Array.from(
              new Set(
                value.filter(
                  (v): v is string =>
                    typeof v === "string" && allIds.includes(v),
                ),
              ),
            )
          : []
      ) as T;
    return value ?? fallback;
  } catch {
    return fallback;
  }
}
const extras = [
  ["library", "Мои задачи"],
  ["compare", "Сравнение методов"],
  ["convergence", "Сходимость и погрешность"],
  ["generator", "Генератор заданий"],
  ["defense", "Тренажёр защиты"],
  ["changes", "История изменений"],
  ["formulas", "Справочник формул"],
];
export default function App() {
  const [page, setPage] = useState(location.hash.slice(2) || "home");
  const [theme, setTheme] = useState(() => read<string>("nm-theme", "light"));
  const [progress, setProgress] = useState<string[]>(() =>
    read("nm-progress", []),
  );
  const [menu, setMenu] = useState(false);
  const [projectorMode, setProjectorMode] = useState(false);
  const wasFullscreen = useRef(false);
  useEffect(() => {
    const on = () => {
      setPage(location.hash.slice(2) || "home");
      setMenu(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("nm-theme", JSON.stringify(theme));
    } catch {}
  }, [theme]);
  useEffect(() => {
    const on = () => {
      if (document.fullscreenElement) {
        wasFullscreen.current = true;
        setProjectorMode(true);
      } else if (wasFullscreen.current) {
        wasFullscreen.current = false;
        setProjectorMode(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProjectorMode(false);
        if (document.fullscreenElement)
          document.exitFullscreen().catch(() => {});
      }
    };
    document.addEventListener("fullscreenchange", on);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", on);
      document.removeEventListener("keydown", onKey);
    };
  }, []);
  const navigate = (p: string) => {
    location.hash = "/" + p;
    setMenu(false);
  };
  const method = methods.find((m) => page === `method/${m.id}`);
  useEffect(() => {
    if (method)
      try {
        localStorage.setItem("nm-last-method", method.id);
      } catch {}
  }, [method?.id]);
  const chapter = method
    ? method.family === "scalar"
      ? 1
      : 2
    : page === "fit"
      ? 4
      : /^topic[1-6]$/.test(page)
        ? Number(page.slice(5)) - 1
        : /^lab[0-8]$/.test(page)
          ? group[Number(page.slice(3))]
          : -1;
  const [expanded, expand] = useState<number[]>(() => [chapter]);
  useEffect(() => {
    if (chapter >= 0)
      expand((old) => (old.includes(chapter) ? old : [...old, chapter]));
  }, [chapter, page]);
  const finished = units.filter(
    (ids) => count(ids, progress) === ids.length,
  ).length;
  const percent = Math.round((count(allIds, progress) * 100) / allIds.length);
  const selectFit = (i: number) => {
    const next = i >= 3 ? "fit" : "lab4";
    if (next !== page) {
      history.replaceState(null, "", "#/" + next);
      setPage(next);
    }
  };
  const toggleProgress = (id: string) =>
    setProgress((old) => {
      const next = old.includes(id)
        ? old.filter((x) => x !== id)
        : [...old, id];
      try {
        localStorage.setItem("nm-progress", JSON.stringify(next));
      } catch {}
      return next;
    });
  async function project() {
    if (projectorMode) {
      setProjectorMode(false);
      if (document.fullscreenElement)
        try {
          await document.exitFullscreen();
        } catch {}
      return;
    }
    setProjectorMode(true);
    setMenu(false);
    try {
      await document.documentElement.requestFullscreen?.();
    } catch {
      /* CSS-режим демонстрации доступен и без разрешения браузера на полный экран. */
    }
  }
  return (
    <div className={`app ${projectorMode ? "projector" : ""}`}>
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
          document.getElementById("main")?.scrollIntoView();
        }}
      >
        Перейти к содержанию
      </a>
      <aside
        className={`sidebar ${menu ? "is-open" : ""}`}
        aria-label="Навигация"
      >
        <a className="brand" href="#/home">
          <span className="brand-mark">∑</span>
          <span>
            Вычислительная
            <br />
            математика <em>наглядно</em>
          </span>
        </a>
        <div className="tree-scroll">
          <button
            className={`nav-home ${page === "home" ? "active" : ""}`}
            onClick={() => navigate("home")}
          >
            <span>▦</span> Обзор курса
          </button>
          <button
            className={
              "nav-home " + (/^(library|saved)/.test(page) ? "active" : "")
            }
            onClick={() => navigate("library")}
          >
            <span>☆</span> Мои задачи
          </button>
          <button
            className={"nav-home " + (page.startsWith("bank") ? "active" : "")}
            onClick={() => navigate("bank")}
          >
            <span>▤</span> Банк заданий
          </button>
          {short.map((title, i) => {
            const open = expanded.includes(i),
              n = count(units[i], progress);
            return (
              <div className="tree" key={title}>
                <div className={"tree-row " + (chapter === i ? "current" : "")}>
                  <button
                    className="tree-topic"
                    onClick={() => navigate("topic" + (i + 1))}
                  >
                    <span>
                      <b>0{i + 1}</b> {title}
                    </span>
                    <span className="tree-track">
                      <progress
                        value={n}
                        max={units[i].length}
                        aria-label={"Тема " + (i + 1)}
                      />
                      {n === units[i].length ? "✓ " : ""}
                      {n}/{units[i].length}
                    </span>
                  </button>
                  <button
                    className="fold"
                    aria-expanded={open}
                    aria-controls={"sub" + i}
                    aria-label={
                      (open ? "Свернуть" : "Развернуть") + " тему " + (i + 1)
                    }
                    onClick={() =>
                      expand((old) =>
                        open ? old.filter((v) => v !== i) : [...old, i],
                      )
                    }
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                    >
                      <path
                        d="M5 3l5 5-5 5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
                <div hidden={!open} className="branches" id={"sub" + i}>
                  {curriculum[i].map(({ route, title, ids }) => {
                    const done = count(ids, progress);
                    return (
                      <button
                        key={route}
                        className={
                          "nav-item " + (page === route ? "active" : "")
                        }
                        aria-current={page === route ? "page" : undefined}
                        onClick={() => navigate(route)}
                      >
                        <span>{title}</span>
                        <b>
                          {done === ids.length ? "✓" : done + "/" + ids.length}
                        </b>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <div className="nav-label">Инструменты</div>
          {extras.slice(1).filter(([id]) => id !== "changes").map(([id, label]) => (
            <button
              key={id}
              onClick={() => navigate(id)}
              className={`nav-item ${page === id ? "active" : ""}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="sidebar-bottom course-total">
          <span>Темы пройдены</span>
          <strong>{finished}/6</strong>
          <span>Прогресс курса</span>
          <strong>{percent}%</strong>
          <progress aria-label="Прогресс курса" value={percent} max={100} />
          <small>
            Изучено {progress.length} из {allIds.length} · Сохраняется
            автоматически
          </small>
          <button type="button" className="history-link"
            aria-current={page === "changes" ? "page" : undefined}
            onClick={() => navigate("changes")}>
            История изменений
          </button>
        </div>
      </aside>
      {menu && (
        <button
          className="nav-backdrop"
          aria-label="Закрыть меню"
          onClick={() => setMenu(false)}
        />
      )}
      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-btn menu-button"
              aria-label="Открыть меню"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              ☰
            </button>
            <span className="topbar-path">
              Численные методы <span>/</span>{" "}
              {(chapter >= 0 ? (
                <a href={"#/topic" + (chapter + 1)}>
                  Тема {chapter + 1} · {short[chapter]}
                </a>
              ) : null) ||
                (page.startsWith("bank")
                  ? "Банк заданий"
                  : /^(library|saved)/.test(page)
                    ? "Мои задачи"
                    : extras.find((x) => x[0] === page)?.[1]) ||
                "Обзор курса"}
            </span>
          </div>
          <div className="toolbar">
            <button
              className="icon-btn"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              title="Переключить тему"
              aria-label={
                theme === "light"
                  ? "Включить тёмную тему"
                  : "Включить светлую тему"
              }
            >
              {theme === "light" ? "◐" : "☀"}
            </button>
            <button
              className="btn btn-small projector-btn"
              aria-pressed={projectorMode}
              onClick={project}
            >
              {projectorMode ? "Выйти из демонстрации" : "На проектор"}
            </button>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          {page.startsWith("bank") ? (
            <Bank page={page} />
          ) : page === "changes" ? (
            <Changes />
          ) : page.startsWith("library") || page.startsWith("saved/") ? (
            <Library
              key={page}
              page={page}
              progress={progress}
              toggle={toggleProgress}
            />
          ) : method ? (
            <MethodWorkspace
              key={method.id}
              method={method}
              done={progress.includes(method.id)}
              onDone={() => toggleProgress(method.id)}
            />
          ) : page === "home" ? (
            <Catalog progress={progress} />
          ) : /^topic[1-6]$/.test(page) ? (
            <Chapter progress={progress} key={page} c={chapter} />
          ) : page === "fit" || /^lab[0-8]$/.test(page) ? (
            <Lab
              key={page === "fit" ? "lab4" : page}
              t={page === "fit" ? 4 : Number(page.slice(3))}
              initial={page === "fit" ? 3 : 0}
              progress={progress}
              toggle={toggleProgress}
              selectFit={selectFit}
            />
          ) : extras.some((e) => e[0] === page) ? (
            <Modules page={page} onNavigate={navigate} onProject={project} />
          ) : (
            <div className="panel">
              <h1>Страница не найдена</h1>
              <button className="btn" onClick={() => navigate("home")}>
                К обзору курса
              </button>
            </div>
          )}
        </main>
        <footer className="footer">
          Вычислительная математика наглядно
          <span>Настройки и прогресс сохраняются на этом устройстве</span>
        </footer>
      </div>
    </div>
  );
}
