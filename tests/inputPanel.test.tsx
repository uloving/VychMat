import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {MethodInputPanel,buildEditorInput,normalizeMethodInput} from '../src/components/MethodInputPanel';
import type {TaskEditorDraft} from '../src/components/MethodInputPanel';
import {methods} from '../src/content/methods';
import {presets,presetLabel,presetMatches,expressionTex} from '../src/content/presets';
import {solve} from '../src/core';
import type {MethodId,SolverInput} from '../src/types';
const base:SolverInput={expression:'x^2-2',derivative:'2*x',phi:'(x+2)/(x+1)',a:1,b:2,x0:2,fixedEnd:2,tolerance:1e-8,maxIterations:200,subdivisions:20,matrix:[[4,1,0],[1,4,1],[0,1,4]],rhs:[6,12,14],initial:[0,0,0]};
const method=(id:MethodId)=>methods.find(m=>m.id===id)!;
const draft=(input=base):TaskEditorDraft=>({expression:input.expression,derivative:input.derivative,phi:input.phi,a:String(input.a),b:String(input.b),matrix:input.matrix.map(r=>r.join(' ')).join('\n'),rhs:input.rhs.join(' ')});
function render(id:MethodId){const callbacks={onChange:vi.fn(),onCalculate:vi.fn(),onTaskApply:vi.fn(),onReset:vi.fn()};const html=renderToStaticMarkup(<MethodInputPanel method={method(id)} input={base} {...callbacks} isDirty={false} error=""/>);return {html,callbacks}}
describe('SSR: только необходимые параметры метода',()=>{
 const counts:Record<MethodId,number>={isolation:3,bisection:4,newton:3,chord:4,fixed:3,inverse:1,cramer:1,gauss:1,thomas:1,jacobi:2,seidel:2};
 for(const id of Object.keys(counts) as MethodId[])it(`${id}: состав числовых полей и закрытый редактор`,()=>{const {html,callbacks}=render(id);expect((html.match(/<input[^>]*type="number"/g)??[]).length).toBe(counts[id]);expect(html).toContain('aria-expanded="false"');expect(html).not.toContain('class="task-editor"');expect(html).toContain('Редактор задачи');expect(html).not.toContain('<textarea');for(const callback of Object.values(callbacks))expect(callback).not.toHaveBeenCalled()});
 for(const id of ['inverse','cramer','gauss','thomas'] as MethodId[])it(`${id}: скрыты итерационные настройки`,()=>{const {html}=render(id);expect(html).not.toContain('Начальный вектор');expect(html).not.toContain('Лимит итераций');expect(html).toContain('Допуск проверки невязки')});
 it('отделение не просит допуск или лимит',()=>{const {html}=render('isolation');expect(html).not.toContain('Допуск');expect(html).not.toContain('Лимит итераций');expect(html).not.toContain('Начальное приближение')});
 for(const id of ['newton','chord','fixed'] as MethodId[])it(`${id}: диапазон графика не перегружает параметры`,()=>{const {html}=render(id);expect(html).not.toContain('Левая граница a');expect(html).not.toContain('Правая граница b')});
 for(const id of ['jacobi','seidel'] as MethodId[])it(`${id}: начальный вектор виден`,()=>expect(render(id).html).toContain('Начальный вектор x⁽⁰⁾'));
});
describe('Редактор: применение и независимость черновика',()=>{
 it('прямой метод принимает матрицу нового размера при старом начальном векторе',()=>{const result=buildEditorInput(method('gauss'),{...draft(),matrix:'2 0 0 0\n0 3 0 0\n0 0 4 0\n0 0 0 5',rhs:'2 6 12 20'},base);expect(result.initial).toEqual([0,0,0,0]);expect(solve('gauss',result).solution).toEqual([1,2,3,4]);expect(base.initial).toEqual([0,0,0])});
 it('смена размера итерационной задачи даёт явно подходящий старт',()=>{const result=buildEditorInput(method('jacobi'),{...draft(),matrix:'2 0\n0 3',rhs:'2 6'},base);expect(result.initial).toEqual([0,0]);expect(solve('jacobi',result).solution).toEqual([1,2])});
 it('некорректный черновик не изменяет текущую задачу',()=>{const before=JSON.stringify(base);expect(()=>buildEditorInput(method('gauss'),{...draft(),matrix:'1 2\n3 4',rhs:'1'},base)).toThrow();expect(JSON.stringify(base)).toBe(before)});
 it('успешная подготовка тоже не изменяет исходные данные до commit',()=>{const before=JSON.stringify(base);const result=buildEditorInput(method('newton'),{...draft(),expression:'x^3-8',derivative:'3*x^2'},base);expect(result.expression).toBe('x^3-8');expect(base.expression).toBe('x^2-2');expect(JSON.stringify(base)).toBe(before)});
 for(const text of ['process.exit()','x.constructor','1;2',''])it(`редактор отвергает небезопасную/незавершённую функцию ${text}`,()=>expect(()=>buildEditorInput(method('bisection'),{...draft(),expression:text},base)).toThrow());
 it('обе необязательные границы Ньютона могут быть очищены',()=>{const result=buildEditorInput(method('newton'),{...draft(),a:'',b:''},base);expect(result.a).toBe(0);expect(result.b).toBe(0);expect(solve('newton',result).status).toBe('converged')});
 it('границы бисекции не могут быть очищены',()=>expect(()=>buildEditorInput(method('bisection'),{...draft(),a:'',b:''},base)).toThrow());
 it('нечастичная область графика: только одна пустая граница отвергается',()=>expect(()=>buildEditorInput(method('newton'),{...draft(),a:'',b:'2'},base)).toThrow());
});
describe('Скрытые параметры не блокируют расчёт',()=>{
 const cases:{id:MethodId;overrides:Partial<SolverInput>}[]=[
 {id:'isolation',overrides:{x0:NaN,tolerance:NaN,maxIterations:NaN}},
 {id:'bisection',overrides:{x0:NaN}},
 {id:'newton',overrides:{a:NaN,b:NaN}},
 {id:'chord',overrides:{a:NaN,b:NaN,x0:1}},
 {id:'gauss',overrides:{maxIterations:NaN,initial:[NaN]}}
 ];
 for(const {id,overrides} of cases)it(`${id}: нормализация только скрытых данных`,()=>{const result=solve(id,normalizeMethodInput(method(id),{...base,...overrides}));expect(result.status).not.toBe('failed')});
 it('видимый неправильный параметр не заменяется молча',()=>{const input=normalizeMethodInput(method('bisection'),{...base,tolerance:NaN});expect(input.tolerance).toBeNaN();expect(solve('bisection',input).status).toBe('failed')});
});
describe('Понятные обозначения и ветви логарифмического примера',()=>{
 for(const preset of presets)it(`${preset.id}: подпись описывает задачу, а не источник`,()=>{const label=presetLabel(preset);expect(label).not.toMatch(/ЛР\d|Лекция|Карточк/);expect(label).toContain('=');expect(label).not.toContain('log(')});
 it('малый и большой корни подписаны различимо и совпадают только со своими данными',()=>{const small=presets.find(p=>p.id==='lab2-small')!,large=presets.find(p=>p.id==='lab2-large')!;const input={...base,...small.input};expect(presetLabel(small)).not.toBe(presetLabel(large));expect(presetLabel(small)).toContain('ln');expect(presetMatches(small,input)).toBe(true);expect(presetMatches(large,input)).toBe(false);expect(presetMatches(small,{...input,...large.input})).toBe(false);expect(presetMatches(large,{...input,...large.input})).toBe(true)});
 it('правило итерации другого корня не маскируется под выбранный пример',()=>{const small=presets.find(p=>p.id==='lab2-small')!,large=presets.find(p=>p.id==='lab2-large')!;expect(presetMatches(small,{...base,...small.input,phi:large.input.phi!})).toBe(false)});
 it('формула для отображения сохраняет смысл деления и логарифма',()=>{expect(expressionTex('x^2-log(x)-2')).toContain('\\ln');expect(expressionTex('(x+2)/(x+1)')).toContain('\\frac');expect(expressionTex('x^2')).toContain('^{2}')});
});
