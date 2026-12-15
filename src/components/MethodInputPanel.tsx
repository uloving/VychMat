import {useState} from 'react';
import type {MethodInfo,SolverInput} from '../types';
import {compileExpression} from '../core/expression';
import {presets,presetLabel,presetMatches,expressionLabel,expressionTex} from '../content/presets';
import {Formula} from './Formula';
import './MethodInputPanel.css';

export interface TaskEditorDraft {expression:string;derivative:string;phi:string;a:string;b:string;matrix:string;rhs:string;}
const directMethods=['inverse','cramer','gauss','thomas'];
const iterativeMethods=['jacobi','seidel'];
function fromInput(input:SolverInput):TaskEditorDraft{return {expression:input.expression,derivative:input.derivative,phi:input.phi,a:String(input.a),b:String(input.b),matrix:input.matrix.map(r=>r.join(' ')).join('\n'),rhs:input.rhs.join(' ')}}
const number=(s:string)=>s.trim()===''?NaN:Number(s);
export function normalizeMethodInput(method:MethodInfo,input:SolverInput):SolverInput {
 const next={...input};
 if(method.family==='linear'&&directMethods.includes(method.id))next.initial=next.matrix.map(()=>0);
 return next;
}
/** Parse and validate the editor before committing; the current task is unchanged on failure. */
export function buildEditorInput(method:MethodInfo,draft:TaskEditorDraft,input:SolverInput):SolverInput {
 const next={...input};
 if(method.family==='scalar'){
  compileExpression(draft.expression);next.expression=draft.expression.trim();
  if(method.id==='newton'){compileExpression(draft.derivative);next.derivative=draft.derivative.trim()}
  if(method.id==='fixed'){compileExpression(draft.phi);next.phi=draft.phi.trim()}
  if(draft.a.trim()===''&&draft.b.trim()===''&&!['isolation','bisection'].includes(method.id)){next.a=0;next.b=0}
  else{const a=number(draft.a),b=number(draft.b);
  if(!Number.isFinite(a)||!Number.isFinite(b)||!(a<b))throw new Error('Для области графика и диагностики укажите конечные границы a < b либо очистите обе границы.');
  next.a=a;next.b=b;}
 }else{
  const parse=(s:string)=>s.trim().split(/[\s;]+/).filter(Boolean).map(Number);
  next.matrix=draft.matrix.trim().split(/\n/).map(parse);next.rhs=parse(draft.rhs);
  const n=next.matrix.length;
  if(n<2||n>8||next.matrix.some(row=>row.length!==n))throw new Error('Нужна квадратная матрица от 2×2 до 8×8. Каждая строка — с новой строки.');
  if(next.rhs.length!==n)throw new Error('В правой части b должно быть столько чисел, сколько строк в матрице.');
  if([...next.matrix.flat(),...next.rhs].some(v=>!Number.isFinite(v)))throw new Error('Коэффициенты должны быть конечными числами. Для дробей используйте точку.');
  if(directMethods.includes(method.id)||next.initial.length!==n)next.initial=Array(n).fill(0);
 }
 return normalizeMethodInput(method,next);
}
type Props={method:MethodInfo;input:SolverInput;onChange:(input:SolverInput)=>void;onCalculate:()=>void;onTaskApply:(input:SolverInput)=>void;onReset:()=>void;isDirty:boolean;error:string};
export function MethodInputPanel({method,input,onChange,onCalculate,onTaskApply,onReset,isDirty,error}:Props){
 const [editor,setEditor]=useState(false),[draft,setDraft]=useState(()=>fromInput(input)),[editorError,setEditorError]=useState('');
 const [initialText,setInitialText]=useState(input.initial.join(' '));
 const candidates=presets.filter(p=>p.family===method.family);
 const selected=candidates.find(p=>presetMatches(p,input));
 const linear=method.family==='linear',direct=directMethods.includes(method.id),iterative=iterativeMethods.includes(method.id);
 function field(key:keyof SolverInput,value:string){onChange({...input,[key]:number(value)})}
 function closeEditor(){setEditor(false);setEditorError('');setDraft(fromInput(input))}
 function applyPreset(id:string){const preset=candidates.find(p=>p.id===id);if(!preset)return;const next=normalizeMethodInput(method,{...input,...preset.input,...(preset.id.startsWith('guide-')?{tolerance:0.001}:{})});if(method.id==='chord'&&preset.chordStart!==undefined)next.x0=preset.chordStart;setInitialText(next.initial.join(' '));setDraft(fromInput(next));setEditor(false);setEditorError('');onTaskApply(next)}
 function applyEditor(){try{const next=buildEditorInput(method,draft,input);setInitialText(next.initial.join(' '));setEditor(false);setEditorError('');onTaskApply(next)}catch(e){setEditorError(e instanceof Error?e.message:'Проверьте исходные данные.')}}
 function reset(){setEditor(false);setEditorError('');setInitialText('0 0');onReset()}
 const systemTex=linear?'\\begin{cases}'+input.matrix.map((row,i)=>row.map((v,j)=>v===0?'':`${j>0&&v>0?'+':''}${v===-1?'-':v===1?'':v}x_{${j+1}}`).filter(Boolean).join('')+'='+input.rhs[i]).join('\\\\')+'\\end{cases}':'';
 return <form className="panel inputs-panel method-input-panel" onSubmit={e=>{e.preventDefault();onCalculate()}}>
  <div className="panel-title"><h2>Исходные данные</h2><button className="text-button" type="button" onClick={reset}>Сбросить</button></div>
  <label className="field task-select"><span>{linear?'Система уравнений':'Уравнение'}</span><select aria-label={linear?'Учебная система':'Учебное уравнение'} value={selected?.id??'custom'} onChange={e=>applyPreset(e.target.value)}>{!selected&&<option value="custom">{linear?`Своя система ${input.matrix.length}×${input.matrix.length}`:expressionLabel(input.expression)+' = 0'}</option>}{candidates.map(p=><option key={p.id} value={p.id}>{presetLabel(p)}</option>)}</select></label>
  <div className="task-formulas" aria-label="Выбранная задача">{linear?<Formula block tex={systemTex}/>:<><Formula block tex={`${expressionTex(input.expression)}=0`}/>{method.id==='newton'&&<div className="task-secondary-formula"><span>Производная</span><Formula tex={`f'(x)=${expressionTex(input.derivative)}`}/></div>}{method.id==='fixed'&&<div className="task-secondary-formula"><span>Правило пересчёта</span><Formula tex={`\\varphi(x)=${expressionTex(input.phi)}`}/></div>}</>}</div>
  <button className={`btn task-editor-button ${editor?'is-active':''}`} type="button" title="Редактор задачи" aria-expanded={editor} onClick={()=>{if(editor)closeEditor();else{setDraft(fromInput(input));setEditorError('');setEditor(true)}}}>{editor?'Закрыть редактор':'Своя задача'}</button>
  {editor&&<section className="task-editor" aria-label="Редактор задачи"><h3>Своя задача</h3><p className="muted small-text">Изменения вступят в силу после применения. Отмена сохранит текущую задачу.</p>{linear?<><label className="field"><span>Матрица A</span><textarea rows={Math.min(8,Math.max(3,draft.matrix.split('\n').length))} value={draft.matrix} onChange={e=>setDraft({...draft,matrix:e.target.value})} spellCheck={false}/><small>2–8 строк, числа через пробел, дроби с точкой.</small></label><label className="field"><span>Правая часть b</span><input value={draft.rhs} onChange={e=>setDraft({...draft,rhs:e.target.value})}/></label></>:<><label className="field"><span>Функция f(x)</span><input value={draft.expression} onChange={e=>setDraft({...draft,expression:e.target.value})} spellCheck={false}/><small>Степень ^, умножение *. В редакторе log(x) обозначает ln(x).</small></label>{method.id==='newton'&&<label className="field"><span>Производная f′(x)</span><input value={draft.derivative} onChange={e=>setDraft({...draft,derivative:e.target.value})} spellCheck={false}/></label>}{method.id==='fixed'&&<label className="field"><span>Итерационная функция φ(x)</span><input value={draft.phi} onChange={e=>setDraft({...draft,phi:e.target.value})} spellCheck={false}/><small>Эквивалентность x = φ(x) исходному уравнению обоснуйте аналитически.</small></label>}<details className="task-editor-details"><summary>Область графика и диагностики</summary><p className="muted small-text">Интервал для графика{method.id==='fixed'?' и сеточной проверки отображения φ':''}. Он не ограничивает шаги метода.</p><div className="grid-two"><label className="field"><span>Левая граница a</span><input type="number" step="any" value={draft.a} onChange={e=>setDraft({...draft,a:e.target.value})}/></label><label className="field"><span>Правая граница b</span><input type="number" step="any" value={draft.b} onChange={e=>setDraft({...draft,b:e.target.value})}/></label></div></details><p className="muted small-text">Доступны sin, cos, tan, exp, log, sqrt, abs; константы pi и e.</p></>}{editorError&&<p className="notice error" role="alert">{editorError}</p>}<div className="task-editor-actions"><button className="btn btn-primary" type="button" onClick={applyEditor}>Применить задачу</button><button className="btn" type="button" onClick={closeEditor}>Отмена</button></div></section>}
  <div className="method-parameters"><h3>Параметры метода</h3>
  {['isolation','bisection'].includes(method.id)&&<div className="grid-two"><NumberField label="Левая граница a" value={input.a} onChange={v=>field('a',v)}/><NumberField label="Правая граница b" value={input.b} onChange={v=>field('b',v)}/></div>}
  {['newton','chord','fixed'].includes(method.id)&&<NumberField label="Начальное приближение x₀" value={input.x0} onChange={v=>field('x0',v)}/>}
  {method.id==='chord'&&<NumberField label="Закреплённая точка c" value={input.fixedEnd} onChange={v=>field('fixedEnd',v)}/>}
  {method.id==='isolation'&&<NumberField label="Число участков сетки" value={input.subdivisions} onChange={v=>field('subdivisions',v)} min={1} max={10000} integer/>}
  {iterative&&<label className="field"><span>Начальный вектор x⁽⁰⁾</span><input value={initialText} onChange={e=>{setInitialText(e.target.value);const v=e.target.value.trim();onChange({...input,initial:v?v.split(/[\s;]+/).map(Number):[]})}}/><small>{input.matrix.length} чисел через пробел.</small></label>}
  {method.id!=='isolation'&&<div className={direct?'':'grid-two'}><NumberField label={direct?'Допуск проверки невязки':'Допуск ε'} value={input.tolerance} onChange={v=>field('tolerance',v)}/>{!direct&&<NumberField label="Лимит итераций" value={input.maxIterations} onChange={v=>field('maxIterations',v)} min={1} max={10000} integer/>}</div>}
  </div>
  {error&&<div className="notice error" role="alert">{error}</div>}
  <button className="btn btn-primary calculate-button" type="submit">Выполнить расчёт</button>{isDirty&&<p className="form-hint">Параметры изменены. Выполните расчёт, чтобы обновить результат.</p>}
  {selected&&<details className="task-source"><summary>О примере</summary><p><strong>{selected.source}</strong></p><p>{selected.note}</p></details>}
 </form>
}
function NumberField({label,value,onChange,min,max,integer=false}:{label:string;value:number;onChange:(v:string)=>void;min?:number;max?:number;integer?:boolean}){return <label className="field"><span>{label}</span><input type="number" step={integer?1:'any'} value={Number.isFinite(value)?value:''} onChange={e=>onChange(e.target.value)} min={min} max={max} required/></label>}
