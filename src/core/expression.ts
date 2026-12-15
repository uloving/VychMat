/** Bounded recursive descent parser. No JavaScript is evaluated. */
export function compileExpression(expression:string):(x:number)=>number {
 if(expression.length>1000) throw new Error('Выражение длиннее 1000 символов');
 const tokens=expression.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z]+|[^\s]/g)||[];
 let p=0,depth=0; type Node=(x:number)=>number;
 const functions:Record<string,(x:number)=>number>={sin:Math.sin,cos:Math.cos,tan:Math.tan,exp:Math.exp,log:Math.log,sqrt:Math.sqrt,abs:Math.abs};
 function primary():Node { if(++depth>64)throw new Error('Слишком глубокое выражение'); const t=tokens[p++]; let n:Node;
 if(t==='('){n=sum();if(tokens[p++]!==')')throw new Error('Ожидалась закрывающая скобка');}
 else if(t==='x') n=x=>x;
 else if(t==='pi'||t==='e'){const v=t==='pi'?Math.PI:Math.E;n=()=>v;}
 else if(t && Object.hasOwn(functions,t)){if(tokens[p++]!=='(')throw new Error('Функции требуют скобок');const a=sum();if(tokens[p++]!==')')throw new Error('Ожидалась закрывающая скобка');n=x=>functions[t](a(x));}
 else if(t && /^(?:\d|\.)/.test(t) && Number.isFinite(Number(t))){const v=Number(t);n=()=>v;}
 else throw new Error('Неизвестный символ или незавершённое выражение: '+(t??'')); depth--; return n; }
 function power():Node { if(++depth>64)throw new Error('Слишком глубокое выражение');const a=primary();if(tokens[p]==='^'){p++;const b=unary();depth--;return x=>a(x)**b(x);}depth--;return a; }
 function unary():Node { if(tokens[p]==='+'||tokens[p]==='-'){if(++depth>64)throw new Error('Слишком глубокое выражение');const s=tokens[p++];const a=unary();depth--;return x=>s==='-'?-a(x):a(x);}return power(); }
 function product():Node {let a=unary();while(tokens[p]==='*'||tokens[p]==='/'){const op=tokens[p++],left=a,right=unary();a=x=>op==='*'?left(x)*right(x):left(x)/right(x);}return a;}
 function sum():Node {let a=product();while(tokens[p]==='+'||tokens[p]==='-'){const op=tokens[p++],left=a,right=product();a=x=>op==='+'?left(x)+right(x):left(x)-right(x);}return a;}
 const root=sum();if(p!==tokens.length)throw new Error('Лишние символы в выражении');return x=>{if(!Number.isFinite(x))throw new Error('Аргумент не конечен');const y=root(x);if(!Number.isFinite(y))throw new Error('Функция не определена или переполнена');return y;};
}
