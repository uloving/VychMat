import {compileExpression} from '../core/expression';
import type {SolverInput,SolverResult} from '../types';
export function intervalEvolution(input:SolverInput,result:SolverResult,index:number){
 const current=result.steps[index],previous=result.steps[index-1],next=result.steps[index+1];
 const a=current?.a,b=current?.b;if(a===undefined||b===undefined||!Number.isFinite(a)||!Number.isFinite(b)||b<=a)return null;
 const isolation=result.method==='isolation';
 let retained=!isolation&&next?.a!==undefined&&next.b!==undefined?{a:next.a,b:next.b}:null;
 if(!isolation&&!retained&&result.status==='maxIterations'&&current.x!==undefined&&current.x>a&&current.x<b&&current.fx!==undefined&&current.fx!==0){try{const fa=compileExpression(input.expression)(a);retained=Math.sign(fa)===Math.sign(current.fx)?{a:current.x,b}:{a,b:current.x};}catch{/* No safe derivation available. */}}
 const originA=Number.isFinite(input.a)?input.a:a,originB=Number.isFinite(input.b)&&input.b>originA?input.b:b;
 const localA=isolation&&previous?.a!==undefined?Math.min(a,previous.a):a;
 const localB=isolation&&previous?.b!==undefined?Math.max(b,previous.b):b;
 const position=(x:number,lo=originA,hi=originB)=>{if(!Number.isFinite(x)||!Number.isFinite(lo)||!Number.isFinite(hi)||hi<=lo)return 0;const width=hi-lo;const fraction=Number.isFinite(width)?(x-lo)/width:(x/2-lo/2)/(hi/2-lo/2);return Number.isNaN(fraction)?0:Math.min(100,Math.max(0,fraction*100));};
 const candidate=(s:typeof current)=>{const l=s?.values['f(a)'],r=s?.values['f(b)'];return typeof l==='number'&&typeof r==='number'&&Number.isFinite(l)&&Number.isFinite(r)&&(l===0||r===0||Math.sign(l)!==Math.sign(r))};
 return {a,b,length:b-a,isolation,retained,previous,originA,originB,localA,localB,position,candidate,visited:result.steps.slice(0,index+1),midpoint:current.x,changed:retained?retained.a!==a?`Левая граница: ${a} → ${retained.a}`:`Правая граница: ${b} → ${retained.b}`:'',stopped:!isolation&&!retained};
}
