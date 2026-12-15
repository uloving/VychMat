export type Tree = { op: string; args: Tree[] };
const fun: Record<string, (x: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  exp: Math.exp,
  log: Math.log,
  ln: Math.log,
  sqrt: Math.sqrt,
  abs: Math.abs,
  round: Math.round,
  trunc: Math.trunc,
};
export const clean = (s: string) =>
  s
    .toLowerCase()
    .replace(/,/g, ".")
    .replace(/[−–]/g, "-")
    .replace(/[·×]/g, "*")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/π/g, "pi")
    .replace(/√/g, "sqrt");
export function parse(s: string, vars: string) {
  if (s.length > 240) throw Error("Сократите выражение до 240 знаков.");
  const ts =
    clean(s).match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[^\s]/g) ?? [];
  let p = 0;
  const node = (op: string, ...args: Tree[]): Tree => ({ op, args });
  function atom(): Tree {
    const a = ts[p++];
    if (!a) throw Error("Ожидалось число или выражение.");
    if (a === "(" || Object.hasOwn(fun, a)) {
      if (a !== "(" && ts[p++] !== "(")
        throw Error("После " + a + " нужны скобки.");
      const v = sum();
      if (ts[p++] !== ")") throw Error("Проверьте закрывающую скобку.");
      return a === "(" ? v : node(a, v);
    }
    if (
      a === "pi" ||
      a === "e" ||
      (a.length === 1 && vars.includes(a)) ||
      Number.isFinite(Number(a))
    )
      return node(a);
    throw Error(
      "Неизвестный символ «" +
        a +
        "». " +
        (vars
          ? "Переменные — " + vars.split("").join(", ") + "."
          : "Введите число."),
    );
  }
  function power(): Tree {
    if (ts[p] === "-" || ts[p] === "+") {
      const a = ts[p++],
        v = power();
      return a === "-" ? node("neg", v) : v;
    }
    let v = atom();
    if (ts[p] === "^") {
      p++;
      v = node("^", v, power());
    }
    return v;
  }
  function product() {
    let v = power();
    while (ts[p] === "*" || ts[p] === "/") v = node(ts[p++], v, power());
    return v;
  }
  function sum() {
    let v = product();
    while (ts[p] === "+" || ts[p] === "-") v = node(ts[p++], v, product());
    return v;
  }
  const a = sum();
  if (p !== ts.length)
    throw Error(
      "Перед «" + ts[p] + "» нужен знак операции. Для умножения используйте *.",
    );
  return a;
}
export function evaluate(t: Tree, env: Record<string, number>): number {
  const { op, args } = t;
  if (!args.length)
    return op === "pi"
      ? Math.PI
      : op === "e"
        ? Math.E
        : (env[op] ?? Number(op));
  const a = evaluate(args[0], env),
    b = args.length === 2 ? evaluate(args[1], env) : 0;
  const v =
    op === "neg"
      ? -a
      : op === "+"
        ? a + b
        : op === "-"
          ? a - b
          : op === "*"
            ? a * b
            : op === "/"
              ? a / b
              : op === "^"
                ? a ** b
                : fun[op](a);
  if (!Number.isFinite(v))
    throw Error(
      "Выражение не определено. Проверьте деление, логарифм и подкоренное выражение.",
    );
  return v;
}
export function render(t: Tree, refs?: Record<string, string>): string {
  const { op, args } = t;
  if (!args.length)
    return refs
      ? op === "pi"
        ? "PI()"
        : op === "e"
          ? "EXP(1)"
          : (refs[op] ?? op)
      : op === "pi"
        ? "\\pi"
        : op.replace(".", "{,}").replace(/e([+-]?\d+)$/, "\\cdot 10^{$1}");
  const a = render(args[0], refs),
    b = args[1] ? render(args[1], refs) : "";
  if (refs)
    return op === "neg"
      ? "(-" + a + ")"
      : op === "^"
        ? "POWER(" + a + "," + b + ")"
        : b
          ? "(" + a + op + b + ")"
          : (op === "log" ? "LN" : op.toUpperCase()) +
            "(" +
            a +
            (op === "round" ? ",0" : "") +
            ")";
  const group = (s: string) => "\\left(" + s + "\\right)",
    wrap = (v: string, k: number) =>
      ["+", "-", "neg"].includes(args[k].op) ? group(v) : v;
  if (op === "neg") return "-" + wrap(a, 0);
  if (op === "/") return "\\frac{" + a + "}{" + b + "}";
  if (op === "^") return (args[0].args.length ? group(a) : a) + "^{" + b + "}";
  if (op === "sqrt") return "\\sqrt{" + a + "}";
  if (op === "abs") return "\\left|" + a + "\\right|";
  if (op === "*") return wrap(a, 0) + "\\cdot " + wrap(b, 1);
  if (b) return a + op + wrap(b, 1);
  return "\\operatorname{" + (op === "log" ? "ln" : op) + "}" + group(a);
}
export const tex = (s: string, vars = "x") => render(parse(s, vars));
export const num = (s: string) => evaluate(parse(s, ""), {});
