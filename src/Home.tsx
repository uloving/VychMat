import {useId,useState} from 'react';
import {methods} from './content/methods';
import {solve} from './core';
import type {MethodInfo,SolverInput,Step} from './types';
import './Home.css';

type HomeProps={onNavigate:(page:string)=>void;progress:string[]};
const demoInput:SolverInput={expression:'x^2-2',derivative:'2*x',phi:'(x+2)/(x+1)',a:1,b:2,x0:2,fixedEnd:2,tolerance:1e-3,maxIterations:20,subdivisions:20,matrix:[[4,1,0],[1,4,1],[0,1,4]],rhs:[6,12,14],initial:[0,0,0]};
export const homeDemoResult=solve('bisection',demoInput);
const number=(n:number)=>n.toLocaleString('ru-RU',{maximumFractionDigits:6});
const interval=(a:number,b:number)=>`[${number(a)}; ${number(b)}]`;
const extras=[
 {id:'compare',title:'Сравнение методов',description:'Одна задача, разные алгоритмы: действия, невязки и проверка ответа.'},
 {id:'convergence',title:'Сходимость и погрешности',description:'История приближений, округление и чувствительность к исходным данным.'},
 {id:'generator',title:'Индивидуальные задания',description:'Получить воспроизводимый вариант и перейти к его решению.'},
 {id:'defense',title:'Подготовка к защите',description:'Контрольные вопросы с опорными ответами и самооценкой.'},
 {id:'formulas',title:'Справочник формул',description:'Расчётные формулы и условия их применения.'},
 {id:'teacher',title:'Преподавателю',description:'План занятия, выбор методов и демонстрация на проекторе.'},
];

function continuation(progress:string[]):MethodInfo|undefined{
 try{const id=localStorage.getItem('nm-last-method');const previous=methods.find(m=>m.id===id);if(previous)return previous}catch{}
 return progress.length?methods.find(m=>!progress.includes(m.id)):undefined;
}
export default function Home({onNavigate,progress}:HomeProps){
 const next=continuation(progress),done=methods.filter(m=>progress.includes(m.id)).length;
 return <div className="home-page">
  <header className="home-heading"><div><p className="home-context">Материалы к лабораторным работам</p><h1>Вычислительная математика наглядно</h1><p className="home-intro">Выберите метод, задайте исходные данные и проследите вычисления по шагам. Для каждого метода есть условия применения, проверка решения и вопросы к защите.</p></div><div className="home-start-actions"><button className="btn btn-primary" onClick={()=>onNavigate(`method/${next?.id??'bisection'}`)}>{next?`Продолжить: ${next.shortTitle}`:'Начать с половинного деления'}</button><button className="btn" onClick={()=>document.getElementById('home-course-outline')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}>Выбрать метод</button></div>{done>0&&<p className="home-progress">Вы отметили изученными {done} из {methods.length} методов. Прогресс хранится на этом устройстве.</p>}</header>
  <BisectionDemo onOpen={()=>onNavigate('method/bisection')}/>
  <section className="home-course" id="home-course-outline" aria-labelledby="home-methods-heading"><div className="home-section-heading"><h2 id="home-methods-heading">Методы</h2><p>Выберите метод для изучения</p></div><div className="home-course-columns"><CourseGroup family="scalar" title="Нелинейные уравнения" description="Ищем корень уравнения f(x) = 0." progress={progress} onNavigate={onNavigate}/><CourseGroup family="linear" title="Системы линейных уравнений" description="Ищем вектор x, удовлетворяющий Ax = b." progress={progress} onNavigate={onNavigate}/></div></section>
  <section className="home-tools" aria-labelledby="home-tools-heading"><div className="home-section-heading"><h2 id="home-tools-heading">Практика и подготовка</h2></div><div className="home-tools-list">{extras.map(item=><button key={item.id} className="home-tool-row" onClick={()=>onNavigate(item.id)}><strong>{item.title}</strong><span>{item.description}</span></button>)}</div></section>
 </div>
}

function CourseGroup({family,title,description,progress,onNavigate}:{family:'scalar'|'linear';title:string;description:string;progress:string[];onNavigate:(page:string)=>void}){return <section className="home-course-group"><header className="home-category-heading"><span className="home-category-label">Раздел курса</span><h3>{title}</h3><p>{description}</p></header><ul>{methods.filter(m=>m.family===family).map(m=><li key={m.id}><button className="home-method-row" onClick={()=>onNavigate('method/'+m.id)}><span><strong>{m.title}</strong><span>{m.summary}</span></span>{progress.includes(m.id)&&<span className="home-studied" aria-label="Изучено">Изучено ✓</span>}</button></li>)}</ul></section>}

export function homeDemoFrame(step:Step){
 const a=step.a!,b=step.b!,c=step.x!,fc=step.fx!;
 const fa=a*a-2,fb=b*b-2;
 const keepLeft=fc===0||Math.sign(fa)!==Math.sign(fc);
 const stopped=fc===0||(step.errorBound!==undefined&&step.errorBound<=demoInput.tolerance);
 return {a,b,c,fa,fb,fc,left:stopped?a:keepLeft?a:c,right:stopped?b:keepLeft?c:b,keepLeft,stopped};
}
function BisectionDemo({onOpen}:{onOpen:()=>void}){
 const [index,setIndex]=useState(0),clipId=useId().replace(/:/g,'');
 const step=homeDemoResult.steps[index];
 if(!step)return null;
 const frame=homeDemoFrame(step),{a,b,c,fa,fb,fc,left,right,keepLeft,stopped}=frame;
 const width=b-a,xmin=a-width*.18,xmax=b+width*.18;
 const low=xmin*xmin-2,high=xmax*xmax-2,pad=(high-low)*.12;
 const ymin=Math.min(0,low)-pad,ymax=Math.max(0,high)+pad;
 const leftPx=110,rightPx=638,topPx=34,bottomPx=246;
 const X=(x:number)=>leftPx+(x-xmin)/(xmax-xmin)*(rightPx-leftPx),Y=(y:number)=>bottomPx-(y-ymin)/(ymax-ymin)*(bottomPx-topPx);
 const curve=Array.from({length:121},(_,i)=>{const x=xmin+(xmax-xmin)*i/120;return `${i?'L':'M'}${X(x)} ${Y(x*x-2)}`}).join(' ');
 const axisY=Y(0),yticks=[ymin,0,ymax].filter((v,i)=>i===1||Math.abs(Y(v)-Y(0))>22);
 const explanation=fc===0?`f(c) = 0. Середина ${number(c)} — найденный корень; делить отрезок дальше не нужно.`:stopped?`Радиус отрезка ${number((b-a)/2)} не превышает допуск ${number(demoInput.tolerance)}. Останавливаем расчёт: середина ${number(c)} — ответ с этой оценкой ошибки. Дальше отрезок не делим.`:keepLeft?`f(a) = ${number(fa)} и f(c) = ${number(fc)} имеют разные знаки. Оставляем левую половину ${interval(left,right)}.`:`f(c) = ${number(fc)} и f(b) = ${number(fb)} имеют разные знаки. Оставляем правую половину ${interval(left,right)}.`;
 return <section className="home-demo" aria-labelledby="home-demo-heading"><div className="home-demo-heading"><div><h2 id="home-demo-heading">Попробуйте одно деление отрезка</h2><p>Половинное деление для уравнения <strong>x² − 2 = 0</strong></p></div><button className="home-demo-open" onClick={onOpen}>Открыть разбор метода</button></div><div className="home-demo-introduction"><h3>Как работает половинное деление</h3><p>Нужно найти число x, при котором f(x) = 0: на графике это пересечение кривой с горизонтальной осью. Берём отрезок [a; b], на концах которого непрерывная функция имеет разные знаки. Тогда внутри есть хотя бы один корень.</p><ol><li><strong>Находим середину</strong> c = (a + b) / 2 и вычисляем f(c).</li><li><strong>Оставляем половину</strong>, на концах которой знаки функции различаются. Если f(c) = 0, корень найден.</li><li><strong>Повторяем деление</strong>. Останавливаемся, когда половина длины отрезка не превышает заданный допуск. Середину берём как приближённый ответ.</li></ol><p className="home-demo-prompt">В этом примере a = 1, b = 2. Нажмите «Следующее деление» и проследите, как меняются границы. a и b — концы текущего отрезка, c — его середина.</p></div><div className="home-demo-body"><div className="home-demo-figure"><svg viewBox="0 0 700 300" role="img" aria-label={`График f(x)=x²−2. До деления ${interval(a,b)}, середина ${number(c)}, сохраняемый отрезок ${interval(left,right)}.`}><title>{stopped?'Половинное деление: достигнут допуск, расчёт остановлен':'Половинное деление: функция, середина и сохраняемая половина'}</title><desc>Горизонтальная ось — x, вертикальная шкала — f(x). Пунктир отмечает середину c. {stopped?'Салатовая область отмечает отрезок при остановке.':'Салатовая область отмечает сохраняемую половину текущего отрезка.'}</desc><defs><clipPath id={clipId}><rect x={leftPx} y={topPx} width={rightPx-leftPx} height={bottomPx-topPx}/></clipPath></defs>{yticks.map(y=><g key={y}><line x1={leftPx} x2={rightPx} y1={Y(y)} y2={Y(y)} className="home-demo-gridline"/><text x={leftPx-11} y={Y(y)+4} textAnchor="end" className="home-demo-tick">{number(y)}</text></g>)}<g clipPath={`url(#${clipId})`}><rect x={X(left)} y={topPx} width={X(right)-X(left)} height={bottomPx-topPx} className="home-demo-kept"/><path d={curve} className="home-demo-curve"/><line x1={X(c)} x2={X(c)} y1={topPx} y2={bottomPx} className="home-demo-midline"/>{[a,b].map(x=><line key={x} x1={X(x)} x2={X(x)} y1={axisY} y2={Y(x*x-2)} className="home-demo-endline"/>)}<circle cx={X(c)} cy={Y(fc)} r="5" className="home-demo-point"/><circle cx={X(c)} cy={axisY} r="3" className="home-demo-axis-point"/></g><line x1={leftPx} x2={rightPx+12} y1={axisY} y2={axisY} className="home-demo-axis"/><line x1={leftPx} x2={leftPx} y1={topPx-8} y2={bottomPx} className="home-demo-axis"/><text x={leftPx} y="16" className="home-demo-axis-label">f(x)</text><text x={rightPx+22} y={axisY+5} className="home-demo-axis-label">x</text>{[{x:a,label:'a'},{x:c,label:'c'},{x:b,label:'b'}].map(t=><g key={t.label}><line x1={X(t.x)} x2={X(t.x)} y1={bottomPx} y2={bottomPx+5} className="home-demo-axis"/><text x={X(t.x)} y={bottomPx+24} textAnchor="middle" className="home-demo-tick">{number(t.x)}</text><text x={X(t.x)} y={bottomPx+44} textAnchor="middle" className="home-demo-variable">{t.label}</text></g>)}</svg><div className="home-demo-legend"><span><i className="home-legend-curve"/>f(x) = x² − 2</span><span><i className="home-legend-mid"/>Середина c</span><span><i className="home-legend-kept"/>{stopped?'Отрезок при остановке':'Оставляем этот отрезок'}</span></div><p className="home-demo-scale">Масштаб графика меняется вместе с отрезком. Числа и пояснение — под рисунком.</p></div><div className="home-demo-explanation"><p className="home-demo-step">Деление {index+1} из {homeDemoResult.steps.length}</p><div className="home-demo-intervals"><div><span>До деления</span><strong>{interval(a,b)}</strong><div className="home-interval-track home-interval-before"><span/></div></div><div><span>{stopped?'Отрезок при остановке':'Оставляем'}</span><strong>{interval(left,right)}</strong><div className="home-interval-track"><span style={{marginLeft:stopped||keepLeft?0:'50%',width:stopped?'100%':'50%'}}/></div></div></div><p className="home-demo-formula">c = (a + b) / 2 = <strong>{number(c)}</strong></p><p className="home-demo-action" aria-live="polite">{explanation}</p><div className="home-demo-controls"><button className="btn btn-small" aria-label="Предыдущее деление" disabled={index===0} onClick={()=>setIndex(v=>Math.max(0,v-1))}>Назад</button><button className="btn btn-primary btn-small" aria-label="Следующее деление" disabled={index===homeDemoResult.steps.length-1} onClick={()=>setIndex(v=>Math.min(homeDemoResult.steps.length-1,v+1))}>Следующее деление</button><button className="home-demo-reset" disabled={index===0} onClick={()=>setIndex(0)}>Сначала</button></div><p className="home-demo-condition">Почему корень остаётся внутри? Функция x² − 2 непрерывна, а на концах сохраняемого отрезка значения разных знаков.</p></div></div></section>
}
