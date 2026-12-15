import {describe,it,expect} from 'vitest';
import {relativeBackwardError,residualHistory,snapshotAt,substitution} from '../src/modules/comparisonMetrics';
import type {SolverInput,SolverResult} from '../src/types';
const input:SolverInput={expression:'x^2-2',derivative:'2*x',phi:'x',a:1,b:2,x0:2,fixedEnd:2,tolerance:1e-6,maxIterations:100,subdivisions:20,matrix:[[2,1],[0,3]],rhs:[4,6],initial:[0,0]};
const result:SolverResult={method:'gauss',status:'completed',message:'',warnings:[],steps:[{index:1,title:'Исключение',explanation:'',values:{},vector:[0,2]},{index:2,title:'Обратный ход',explanation:'',values:{},vector:[1,2]}],solution:[1,2],residual:0};
describe('comparison metrics',()=>{
 it('checks f, not the iteration map',()=>{expect(substitution(input,1)).toEqual({family:'scalar',x:1,fx:-1,residual:1})});
 it('substitutes every original matrix row',()=>{expect(substitution(input,[1,1])).toEqual({family:'linear',rows:[{lhs:3,rhs:4,difference:-1},{lhs:3,rhs:6,difference:-3}],residual:3})});
 it('uses the infinity norm denominator',()=>{expect(relativeBackwardError(input,[1,1])).toBeCloseTo(3/(3*1+6))});
 it('is invariant to common finite matrix/right-hand-side scaling',()=>{const scaled={...input,matrix:input.matrix.map(r=>r.map(v=>v*1e7)),rhs:input.rhs.map(v=>v*1e7)};expect(relativeBackwardError(scaled,[1,1])).toBeCloseTo(relativeBackwardError(input,[1,1])!)});
 it('guards zero and overflowing denominators',()=>{expect(relativeBackwardError({...input,matrix:[[0,0],[0,0]],rhs:[0,0]},[0,0])).toBe(0);expect(relativeBackwardError({...input,matrix:[[1e308,1e308],[0,1e308]],rhs:[0,0]},[1,0])).toBeUndefined()});
 it('rejects invalid dimensions and nonfinite values',()=>{expect(relativeBackwardError(input,[1])).toBeUndefined();expect(substitution(input,[NaN,1])).toBeUndefined();expect(substitution({...input,expression:'1/(x-1)'},1)).toBeUndefined()});
 it('adds only an actual final point for a direct method',()=>{expect(residualHistory(result)).toEqual([{action:2,residual:0,final:true}])});
 it('preserves actual intermediate values and replaces duplicate endpoint',()=>{const r={...result,steps:result.steps.map((s,i)=>({...s,residual:1-i}))};expect(residualHistory(r)).toEqual([{action:1,residual:1,final:false},{action:2,residual:0,final:true}])});
 it('does not fabricate a residual for failure or incomplete vectors',()=>{expect(residualHistory({...result,solution:undefined,residual:undefined})).toEqual([])});
 it('supports a terminal zero at an initial root with no actions',()=>{expect(residualHistory({...result,method:'newton',steps:[],solution:1,residual:0})).toEqual([{action:0,residual:0,final:true}])});
 it('clamps a shared action to each recorded history',()=>{expect(snapshotAt(result,1).step?.vector).toEqual([0,2]);expect(snapshotAt(result,100)).toMatchObject({action:2,total:2,completed:true});expect(snapshotAt(result,0)).toMatchObject({step:undefined,completed:false,action:0})});
});
