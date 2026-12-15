import {it,expect} from 'vitest'
import {choices,forClassic,forLab} from '../src/Library'
import {classicTask} from '../src/Shelf'
import {defaultInput} from '../src/components/MethodWorkspace'
import {defaultDraft} from '../src/CustomEditor'
import {custom} from '../src/custom'
import {topics} from '../src/course'
const saved={name:"Пример",id:"1"}
it("34 метода в библиотеке",()=>expect(topics.flatMap((_,t)=>choices(t))).toHaveLength(34))
for(const [t,row] of topics.entries())for(const [m,title] of row.slice(1).entries()){
 it("Повторное открытие · "+title,()=>{
 const e={...saved,t,origin:String(m),v:defaultDraft(t,m)}
 const d=forLab(JSON.parse(JSON.stringify(e)),m)
 expect(d).toEqual(e.v)
 expect(custom(t,m,d).rows.length).toBeGreaterThan(0)
 })
}
it("Чётное разбиение не меняет исходный пример",()=>{
 const e={...saved,t:3,origin:"0",v:{n:"9"}}
 expect(forLab(e,4).n).toBe("10")
 expect(e.v.n).toBe("9")
})
it("Производная не подставляется из другого примера",()=>{
 const e={...saved,...classicTask("bisection",1,{...defaultInput,expression:"x^3-3"})}
 expect(()=>forClassic(e,"newton")).toThrow()
 expect(forClassic({...e,derivative:"3*x^2"},"newton").expression).toBe("x^3-3")
 expect(forClassic(e,"chord").fixedEnd).toBe(defaultInput.b)
})
it("Передача матрицы из проверки",()=>{
 const e={...saved,t:2,origin:"0",v:{matrix:"2 0\n1 3",rhs:"4 5",vector:"1 1"}}
 expect(forClassic(e,"seidel").matrix).toEqual([[2,0],[1,3]])
 expect(()=>forClassic({...e,v:{...e.v,matrix:"2 0"}},"gauss")).toThrow()
})
it("Система итераций переводится в нулевую форму",()=>{
 const e={...saved,t:6,origin:"1",v:{...defaultDraft(6,1),f:"(y+2)/2",g:"x/2"}}
 expect(custom(6,0,forLab(e,0)).result).toContain("1,333333")
})
