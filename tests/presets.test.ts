import {describe,it,expect} from 'vitest';
import {presets} from '../src/content/presets';
import {solve,compileExpression} from '../src/core';
import type {SolverInput,MethodId} from '../src/types';
const base:SolverInput={expression:'x^2-2',derivative:'2*x',phi:'(x+2)/(x+1)',a:1,b:2,x0:2,fixedEnd:2,tolerance:1e-8,maxIterations:1000,subdivisions:20,matrix:[[4,1,0],[1,4,1],[0,1,4]],rhs:[6,12,14],initial:[0,0,0]};
describe('Проверенные примеры из учебных материалов',()=>{
 for(const p of presets){const input={...base,...p.input};if(p.family==='scalar'){
 it(p.id+': отделённый корень',()=>{const f=compileExpression(input.expression);expect(Math.sign(f(input.a))).not.toBe(Math.sign(f(input.b)));expect(Math.abs(f(p.expected as number))).toBeLessThan(1e-9)});
 for(const method of ['bisection','newton','chord','fixed'] as MethodId[])it(p.id+': '+method,()=>{const r=solve(method,{...input,x0:method==='chord'?p.chordStart??input.x0:input.x0});expect(r.status).toBe('converged');expect(r.solution as number).toBeCloseTo(p.expected as number,6)});
 }else{
 it(p.id+': подстановка эталонного решения',()=>{const x=p.expected as number[];input.matrix.forEach((row,i)=>expect(row.reduce((s,v,j)=>s+v*x[j],0)).toBeCloseTo(input.rhs[i],10))});
 for(const method of ['gauss','inverse','cramer'] as MethodId[])it(p.id+': '+method,()=>{const r=solve(method,input);expect(['completed','warning']).toContain(r.status);expect(r.solution).toBeDefined();(r.solution as number[]).forEach((v,i)=>expect(v).toBeCloseTo((p.expected as number[])[i],6))});
 if(input.matrix.every((row,i)=>row.every((v,j)=>Math.abs(i-j)<=1||v===0)))it(p.id+': прогонка',()=>{const r=solve('thomas',input);expect(r.status).toBe('completed');(r.solution as number[]).forEach((v,i)=>expect(v).toBeCloseTo((p.expected as number[])[i],6))});
 }
 }
});
