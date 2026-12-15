import { pieces } from "./terms";
import { fmt, solve } from "./course";
type Data = ReturnType<typeof solve>;
export function Walk({
  t,
  m,
  d,
  idx,
}: {
  t: number;
  m: number;
  d: Data;
  idx: number;
}) {
  const r = d.rows[idx],
    prev = d.rows[idx - 1];
  if (!r) return null;
  const [x, y, z, w] = r;
  if (d.custom && (t !== 4 || m >= 3)) {
    const a = d.custom.trace[idx];
    return (
      <>
        <p>{d.custom.explain[idx]}</p>
        <p>
          {a.what} ≈ {fmt(a.value)}
        </p>
      </>
    );
  }
  if (t === 0)
    return (
      <p>
        Пишем {fmt(y)} вместо √2. Разница по модулю равна {fmt(z)}. Чтобы
        получить {fmt(w)} %, делим её на √2 и умножаем на 100.
      </p>
    );
  if (t === 1) {
    const a = idx > 1 ? d.rows[idx - 2][1] : idx === 1 ? 2 : 1,
      b = prev?.[1] ?? 2;
    return (
      <p>
        Проводим секущую через точки с x = {fmt(a)} и {fmt(b)}. Для x² − 2 новый
        x равен {fmt(b)} − ({fmt(b * b - 2)}) / ({fmt(a)} + {fmt(b)}) ≈ {fmt(y)}
        .
      </p>
    );
  }
  if (t === 2)
    return (
      <p>
        Подставляем числа в уравнение {idx + 1}. Разность {fmt(z)} − ({fmt(y)})
        = {fmt(w)}.{" "}
        {w === 0
          ? "Равенство выполнено."
          : "Поменяйте z, чтобы разность стала нулевой."}
      </p>
    );
  if (t === 3) {
    const f = (v: number) => fmt((2 * v + 2) / Math.hypot(1, v)),
      a = f(x),
      b = f(y),
      c = f((x + y) / 2);
    const avg = [
      a,
      b,
      c,
      "(" + a + " + " + b + ") / 2",
      "(" + a + " + 4 × " + c + " + " + b + ") / 6",
    ][m];
    return (
      <p>
        Ширина {fmt(y - x)}. Площадь ≈ {fmt(y - x)} × {avg} ≈ {fmt(z)}.
        Прибавляем её к {fmt(prev?.[3] ?? 0)} и получаем {fmt(w)}.
      </p>
    );
  }
  if (t === 4 && m >= 3)
    return (
      <p>
        При x = {fmt(x)} измерили {fmt(y)}, получили {fmt(z)}.{" "}
        {m === 3
          ? "Квадрат ошибки (" + fmt(w) + ")² ≈ " + fmt(w * w)
          : "Подбор ведётся в логарифмах. Здесь квадрат разности логарифмов равен " +
            fmt(Math.log(y / z) ** 2)}
        .
      </p>
    );
  if (t === 4) {
    const at = d.dots[0][0],
      parts = pieces(d.ref, at, m),
      part = parts[idx];
    return (
      <>
        <p>
          {m === 1
            ? "Берём коэффициент порядка " +
              idx +
              ". Умножаем его на произведение разностей с предыдущими узлами."
            : m === 2 && part.weight === 0
              ? "При x = " +
                fmt(at) +
                " этот узел не участвует. Для линейной интерполяции нужны только два соседа."
              : "Для x = " +
                fmt(at) +
                " берём значение в узле " +
                fmt(x) +
                " с его весом."}{" "}
          {fmt(part.value)} × ({fmt(part.weight)}) ≈ {fmt(part.term)}.
        </p>
        <div className="terms">
          {parts.map((p, j) => (
            <span
              key={j}
              className={j === idx ? "now" : j > idx ? "future" : ""}
            >
              <small>
                {m === 1 ? "Порядок " + j : "x = " + fmt(d.ref[j][0])}
              </small>
              <b>
                {p.term > 0 ? "+" : ""}
                {fmt(p.term)}
              </b>
            </span>
          ))}
        </div>
        <p>
          {idx === parts.length - 1
            ? "Сумма всех слагаемых даёт значение у ромба."
            : "Сложите выделенное слагаемое с предыдущими. Пока получили " +
              fmt(part.total) +
              "."}
        </p>
      </>
    );
  }
  if (t === 5 && prev) {
    const [u, v] = prev,
      h = x - u,
      f = (a: number, b: number) => h * (0.9 * a + Math.cos(b)),
      a = f(u, v),
      b = m === 1 ? f(x, v + a) : f(u + h / 2, v + a / 2),
      c = f(u + h / 2, v + b / 2),
      e = f(x, v + c);
    return (
      <p>
        {m === 0
          ? "Приращение h × (0,9 × " +
            fmt(u) +
            " + cos(" +
            fmt(v) +
            ")) ≈ " +
            fmt(a)
          : m === 1
            ? "Усредняем два приращения (" + fmt(a) + " + " + fmt(b) + ") / 2"
            : "Четыре приращения " +
              [a, b, c, e].map(fmt).join(" · ") +
              ". Умножаем их на 1, 2, 2, 1, складываем и делим на 6"}
        . Получаем {fmt(v)} + {fmt(y - v)} ≈ {fmt(y)}.
      </p>
    );
  }
  if (t === 6)
    return (
      <p>
        Проверяем оба равенства. Получаем x² + y² − 1 ≈ {fmt(y * y + z * z - 1)}{" "}
        и y − x² ≈ {fmt(z - y * y)}. Берём больший модуль.
      </p>
    );
  if (t === 7)
    return (
      <p>
        Расстояние от центра √(u² + v²) ≈ {fmt(w)}. Отклонение от единичной
        окружности равно {fmt(Math.abs(w - 1))}.
      </p>
    );
  if (t === 8)
    return (
      <p>
        Сравниваем с sin({fmt(x)}) ≈ {fmt(z)}. Расхождение в этом узле равно{" "}
        {fmt(w)}.
      </p>
    );
  return (
    <p>
      Это начальное условие. Нажмите «Далее», чтобы вычислить следующую точку.
    </p>
  );
}
