import {describe,it,expect} from 'vitest';
import {intervalEvolution} from '../src/components/intervalEvolutionGeometry';
import {solve} from '../src/core';
import type {SolverInput} from '../src/types';
const i:SolverInput={expression:'x^2-2',derivative:'2*x',phi:'(x+2)/(x+1)',a:1,b:2,x0:2,fixedEnd:2,tolerance:1e-6,maxIterations:100,subdivisions:25,matrix:[[1]],rhs:[1],initial:[0]};
describe('interval action geometry',()=>{it('isolation final cell remains scan not narrowing',()=>{const r=solve('isolation',i),e=intervalEvolution(i,r,24)!;expect(e.a).toBeCloseTo(1.96);expect(e.b).toBe(2);expect(e.retained).toBeNull();expect(e.visited.filter(e.candidate).length).toBe(1);expect(e.localB-e.localA).toBeCloseTo(.08)});it('shows actual next half and no fabricated terminal half',()=>{const r=solve('bisection',i),e=intervalEvolution(i,r,0)!;expect(e.retained).toEqual({a:1,b:1.5});expect(intervalEvolution(i,r,r.steps.length-1)!.retained).toBeNull();const limited=solve('bisection',{...i,maxIterations:1});expect(intervalEvolution(i,limited,0)!.retained).toEqual({a:1,b:1.5});expect(intervalEvolution(i,r,0)!.retained).toEqual(e.retained)});});
