import {describe,expect,it} from 'vitest'
import {solve,topics} from '../src/course'
describe('Практикум',()=>{
topics.forEach(([title,...names],t)=>names.forEach((name,m)=>it(title+' '+name,()=>{
 const {min,max,step}=solve(t,m,[3,2,-14,10,12,11,3,16,6][t])
 for(let n=min;n<=max;n+=step){
 const d=solve(t,m,n)
 expect([...d.rows,...d.line,...d.ref,...d.dots,...d.areas.flat()].flat().every(Number.isFinite)).toBe(true)
 }
})))
it('Общие варианты',()=>{
 expect(solve(2,0,-16).rows.map(r=>r[3])).toEqual([0,0,0])
 ;[7.90430457,7.78338331,7.84476215,7.84384394,7.84436953].forEach((v,m)=>expect(solve(3,m,10).rows.at(-1)![3]).toBeCloseTo(v,7))
 expect(solve(5,2,11).rows.at(-1)![1]).toBeCloseTo(2.48759719,7)
})
})
