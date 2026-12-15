import type {SolverInput,SolverResult} from '../types';
import {compileExpression} from '../core/expression';
export interface Camera {centerX:number;centerY:number;radiusX:number;radiusY:number;valid:boolean;machineLimited:boolean;points:{dx:number;y:number}[];value:(x:number)=>number;previous:number|undefined;xPixel:(x:number)=>number;yPixel:(y:number)=>number;}
export function automaticCamera(input:SolverInput,result:SolverResult,step:number,overview=false):Camera{
 if(overview)return staticCamera(input,result);
 const s=result.steps[step];const finite=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x);
 const centerX=finite(s?.x)?s.x:finite(input.x0)?input.x0:0;
 let fn:(x:number)=>number;try{fn=compileExpression(result.method==='fixed'?input.phi:input.expression)}catch{fn=()=>NaN}
 const value=(x:number)=>{try{return fn(x)}catch{return NaN}};const currentY=value(centerX),centerY=finite(currentY)?currentY:0;
 const floorX=Math.max(Number.MIN_VALUE*32,Math.abs(centerX)*Number.EPSILON*16);
 let radius=finite(s?.previous)?Math.abs(s.previous-centerX)*1.3:finite(s?.a)&&finite(s?.b)?Math.max(Math.abs(s.a-centerX),Math.abs(s.b-centerX))*1.25:Math.max(Math.abs(input.a-centerX),Math.abs(input.b-centerX))*1.25;
 if(!s&&(!finite(radius)||radius===0))radius=Math.max(1,Math.abs(centerX)*.1);
 const radiusX=Math.max(floorX,finite(radius)?radius:Math.max(1,Math.abs(centerX)*.1));
 const points=Array.from({length:201},(_,i)=>{const dx=radiusX*(i/100-1);return {dx,y:value(centerX+dx)}});
 const relevantY=[...(result.method==='fixed'?[]:[0]),...points.map(p=>p.y),finite(s?.previous)?value(s.previous):NaN];
 if(result.method==='fixed')relevantY.push(centerX-radiusX,centerX+radiusX,s?.previous??NaN);
 const distances=relevantY.filter(finite).map(y=>Math.abs(y-centerY)).filter(finite);
 const rawRadiusY=Math.max(Number.MIN_VALUE*32,Math.abs(centerY)*Number.EPSILON*16,...distances);const radiusY=rawRadiusY>Number.MAX_VALUE/1.12?Number.MAX_VALUE:rawRadiusY*1.12;
 const valid=finite(currentY)&&finite(radiusX)&&radiusX>0&&finite(radiusY)&&radiusY>0;
 const machineLimited=finite(s?.previous)&&Math.abs(s.previous-centerX)<=floorX/8;
 return {centerX,centerY,radiusX,radiusY,valid,machineLimited,points,value,previous:s?.previous,xPixel:(x:number)=>390+290*((x-centerX)/radiusX),yPixel:(y:number)=>200-140*((y-centerY)/radiusY)};
}
export interface Viewport {centerX:number;centerY:number;radiusX:number;radiusY:number;}
export function viewportCamera(base:Camera,view:Viewport):Camera{const {centerX,centerY,radiusX,radiusY}=view;return {...base,...view,points:Array.from({length:201},(_,i)=>{const dx=radiusX*(i/100-1);return {dx,y:base.value(centerX+dx)}}),xPixel:(x:number)=>390+290*((x/2-centerX/2)/(radiusX/2)),yPixel:(y:number)=>200-140*((y/2-centerY/2)/(radiusY/2))};}
export function staticCamera(input:SolverInput,result:SolverResult):Camera{
 const base=automaticCamera(input,result,0);const xs=[input.a,input.b,...(['newton','chord','fixed'].includes(result.method)?[input.x0]:[]),...result.steps.flatMap(s=>[s.a,s.b,s.previous,s.x]),...(result.method==='chord'?[input.fixedEnd]:[])].filter((x):x is number=>typeof x==='number'&&Number.isFinite(x));
 const lo=xs.length?Math.min(...xs):0,hi=xs.length?Math.max(...xs):1,centerX=lo/2+hi/2;const radiusX=Math.max(Number.MIN_VALUE*32,Math.abs(centerX)*Number.EPSILON*16,hi===lo?Math.max(1,Math.abs(centerX)*.1):Math.min(Number.MAX_VALUE,(hi/2-lo/2)*1.12));
 const samples=Array.from({length:201},(_,i)=>base.value(centerX+radiusX*(i/100-1)));const ys=[0,...samples,...xs.map(base.value),...(result.method==='fixed'?xs:[])].filter(Number.isFinite);const bottom=Math.min(...ys),top=Math.max(...ys),centerY=bottom/2+top/2;const radiusY=Math.max(1e-300,Math.abs(centerY)*Number.EPSILON*16,Math.min(Number.MAX_VALUE,(top/2-bottom/2)*1.12));
 return viewportCamera({...base,valid:samples.some(Number.isFinite)&&Number.isFinite(radiusX)&&Number.isFinite(radiusY),machineLimited:false},{centerX,centerY,radiusX:radiusX||1,radiusY:radiusY||1});
}
export function zoomViewport(view:Viewport,factor:number,nx=0,ny=0):Viewport{
 const rx=view.radiusX*factor,ry=view.radiusY*factor;const cx=view.centerX+nx*(view.radiusX-rx),cy=view.centerY+ny*(view.radiusY-ry);
 if(![rx,ry,cx,cy].every(Number.isFinite)||rx<=Math.max(Number.MIN_VALUE*32,Math.abs(cx)*Number.EPSILON*8)||ry<=Math.max(Number.MIN_VALUE*32,Math.abs(cy)*Number.EPSILON*8))return view;
 return {centerX:cx,centerY:cy,radiusX:rx,radiusY:ry};
}
