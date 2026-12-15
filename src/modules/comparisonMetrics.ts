import type {SolverInput,SolverResult,Step} from '../types';
import {compileExpression} from '../core/expression';

export type Substitution = {family:'scalar';x:number;fx:number;residual:number}|{family:'linear';rows:{lhs:number;rhs:number;difference:number}[];residual:number};
const finite=(v:number)=>Number.isFinite(v);
/** Values are substituted in the original task, never in the iteration map φ. */
export function substitution(input:SolverInput,solution:SolverResult['solution']):Substitution|undefined {
 try{
  if(typeof solution==='number'){
   if(!finite(solution))return undefined;
   const fx=compileExpression(input.expression)(solution);
   return finite(fx)?{family:'scalar',x:solution,fx,residual:Math.abs(fx)}:undefined;
  }
  if(!Array.isArray(solution)||solution.length===0||solution.some(v=>!finite(v)))return undefined;
  const n=solution.length;
  if(input.matrix.length!==n||input.rhs.length!==n||input.matrix.some(r=>r.length!==n||r.some(v=>!finite(v)))||input.rhs.some(v=>!finite(v)))return undefined;
  const rows=input.matrix.map((row,i)=>{const lhs=row.reduce((sum,a,j)=>sum+a*solution[j],0);return {lhs,rhs:input.rhs[i],difference:lhs-input.rhs[i]}});
  if(rows.some(r=>![r.lhs,r.rhs,r.difference].every(finite)))return undefined;
  return {family:'linear',rows,residual:Math.max(...rows.map(r=>Math.abs(r.difference)))};
 }catch{return undefined}
}
/** Normwise relative backward-error measure, not a forward-error guarantee. */
export function relativeBackwardError(input:SolverInput,solution:number[]):number|undefined {
 const checked=substitution(input,solution);
 if(!checked||checked.family!=='linear')return undefined;
 const normA=Math.max(...input.matrix.map(row=>row.reduce((sum,a)=>sum+Math.abs(a),0)));
 const normX=Math.max(...solution.map(Math.abs)),normB=Math.max(...input.rhs.map(Math.abs));
 const denominator=normA*normX+normB;
 if(!finite(denominator))return undefined;
 if(denominator===0)return checked.residual===0?0:undefined;
 const eta=checked.residual/denominator;
 return finite(eta)?eta:undefined;
}
export interface ResidualPoint {action:number;residual:number;final:boolean;}
/** No synthetic initial values or partial-solution residuals are manufactured. */
export function residualHistory(result:SolverResult):ResidualPoint[] {
 const points=result.steps.flatMap((step,i)=>typeof step.residual==='number'&&finite(step.residual)&&step.residual>=0?[{action:i+1,residual:step.residual,final:false}]:[]);
 if(result.solution!==undefined&&typeof result.residual==='number'&&finite(result.residual)&&result.residual>=0){
  const point={action:result.steps.length,residual:result.residual,final:true};
  if(points.at(-1)?.action===point.action)points[points.length-1]=point;else points.push(point);
 }
 return points;
}
export function snapshotAt(result:SolverResult,action:number):{step?:Step;completed:boolean;action:number;total:number} {
 const total=result.steps.length,clamped=Math.max(0,Math.min(total,Number.isFinite(action)?Math.floor(action):0));
 return {step:clamped>0?result.steps[clamped-1]:undefined,completed:clamped===total,action:clamped,total};
}
