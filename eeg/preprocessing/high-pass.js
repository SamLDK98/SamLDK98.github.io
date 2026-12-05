/* Illustrative Butterworth high-pass responses at 500 Hz; all displayed values
   and curves use the same transfer functions. No recorded data are used. */
(() => {
'use strict';
const FS=500, NS='http://www.w3.org/2000/svg';
const $=id=>document.getElementById(id), number=(x,d=1)=>Number(x).toFixed(d);
function gain(f,fc,n,passes=1) {
  if(f<=0)return 0;
  const ratio=Math.tan(Math.PI*fc/FS)/Math.tan(Math.PI*f/FS);
  return Math.pow(1+Math.pow(ratio,2*n),-passes/2);
}
function element(svg,tag,attrs,text){const el=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;svg.appendChild(el);return el;}
function plot(id,h=240){const svg=$(id),w=Math.max(240,svg.getBoundingClientRect().width);svg.replaceChildren();svg.setAttribute('viewBox',`0 0 ${w} ${h}`);return{svg,w,h,L:40,R:w-12,T:25,B:h-35};}
function line(p,x1,y1,x2,y2,color='#c1b5a0',dash=''){return element(p.svg,'line',{x1,y1,x2,y2,stroke:color,'stroke-width':1,'stroke-dasharray':dash});}
function text(p,x,y,s,anchor='middle',color='#625c51'){return element(p.svg,'text',{x,y,'text-anchor':anchor,fill:color,'font-size':12,'font-family':'Georgia,serif'},s);}
function path(p,points,color,width=1.8,dash=''){return element(p.svg,'path',{d:points.map(([x,y],i)=>(i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)).join(' '),fill:'none',stroke:color,'stroke-width':width,'stroke-dasharray':dash});}
function waves(){
 const fc=+$('wave-cutoff').value,p=plot('waves',265),sx=t=>p.L+t/8*(p.R-p.L),sy=(y,c)=>c-y*30;
 $('wave-cutoff-value').textContent=number(fc)+' Hz';
 const gSlow=gain(.25,fc,2,2),gFast=gain(6,fc,2,2);
 for(const [centre,label,filtered]of [[85,'Before',false],[190,'After',true]]){
  line(p,p.L,centre,p.R,centre);text(p,p.L,centre-73,label,'start');
  const pts=[];for(let i=0;i<=1600;i++){const t=i/200;const y=1.7*Math.sin(2*Math.PI*.25*t)*(filtered?gSlow:1)+.55*Math.sin(2*Math.PI*6*t)*(filtered?gFast:1);pts.push([sx(t),sy(y,centre)]);}path(p,pts,filtered?'#275ca8':'#736c61');
 }
 const ticks=p.w<400?[0,4,8]:[0,2,4,6,8];ticks.forEach(t=>text(p,sx(t),245,t+' s'));
 $('wave-read').textContent=`Amplitude retained: ${number(100*gSlow)}% at 0.25 Hz; ${number(100*gFast)}% at 6 Hz.`;
 p.svg.setAttribute('aria-label',`Before and after zero-phase second-order high-pass filtering at ${fc} Hz. ${number(100*gSlow)} percent of the slow amplitude and ${number(100*gFast)} percent of the faster amplitude remain.`);
}
function response(){
 const fc=+$('response-cutoff').value,n=+$('response-order').value,passes=+document.querySelector('input[name=passes]:checked').value,f=10**(+$('probe').value);
 const p=plot('response',270),lo=Math.log10(.05),hi=Math.log10(20),sx=f=>p.L+(Math.log10(f)-lo)/(hi-lo)*(p.R-p.L),sy=g=>p.B-g*(p.B-p.T);
 for(const y of [0,.5,1]){line(p,p.L,sy(y),p.R,sy(y));text(p,p.L-6,sy(y)+4,Math.round(y*100)+'%','end');}
 (p.w<400?[.1,1,10]:[.1,.5,1,5,20]).forEach(f=>text(p,sx(f),p.B+18,String(f)));
 text(p,(p.L+p.R)/2,p.h-3,'Frequency (Hz)');text(p,p.L,14,'Amplitude retained','start');
 for(const [order,col,dash]of [[1,'#867d6c','4 4'],[n,'#275ca8','']]){const pts=[];for(let i=0;i<=400;i++){const f=10**(lo+(hi-lo)*i/400);pts.push([sx(f),sy(gain(f,fc,order,passes))]);}path(p,pts,col,order===n?2.3:1.4,dash);}
 line(p,sx(fc),p.T,sx(fc),p.B,'#875a12','3 4');line(p,sx(f),p.T,sx(f),p.B,'#28744b','2 3');element(p.svg,'circle',{cx:sx(f),cy:sy(gain(f,fc,n,passes)),r:4,fill:'#28744b'});
 $('probe-value').textContent=number(f,2)+' Hz';
 $('response-read').textContent=`At ${number(f,2)} Hz: ${number(gain(f,fc,n,passes)*100)}% amplitude retained. At the ${fc} Hz design cutoff: ${number(gain(fc,fc,n,passes)*100)}%.`;
 p.svg.setAttribute('aria-label',`${n}-order Butterworth high-pass, design cutoff ${fc} Hz, ${passes===1?'one pass':'forward and backward'}. At ${number(f,2)} Hz, ${number(gain(f,fc,n,passes)*100)} percent amplitude remains.`);
}
// Bilinear-transform Butterworth sections. Cascading biquads avoids the
// numerical sensitivity of one high-degree transfer-function polynomial.
function sections(n,fc){
 const w=2*Math.PI*fc/FS,c=Math.cos(w),s=Math.sin(w);
 if(n===1){const k=Math.tan(Math.PI*fc/FS);return[[1/(1+k),-1/(1+k),0,(k-1)/(k+1),0]];}
 return Array.from({length:n/2},(_,j)=>{const q=1/(2*Math.cos((2*j+1)*Math.PI/(2*n))),a=s/(2*q),d=1+a;return[(1+c)/2/d,-(1+c)/d,(1+c)/2/d,-2*c/d,(1-a)/d];});
}
function filter(xs,sos){let y=Float64Array.from(xs);for(const [b0,b1,b2,a1,a2]of sos){let z1=0,z2=0;for(let i=0;i<y.length;i++){const x=y[i],v=b0*x+z1;z1=b1*x-a1*v+z2;z2=b2*x-a2*v;y[i]=v;}}return y;}
const cache=new Map();
function stepData(n,passes){const key=n+':'+passes;if(cache.has(key))return cache.get(key);
 const input=Float64Array.from({length:FS*30},(_,i)=>i>=FS*15?1:0),sos=sections(n,1);let result=filter(input,sos);
 if(passes===2)result=filter(result.reverse(),sos).reverse();
 const points=[];for(let i=FS*12;i<=FS*18;i+=2)points.push([i/FS-15,input[i],result[i]]);cache.set(key,points);return points;
}
function step(){
 const n=+$('step-order').value,passes=+$('step-passes').value,p=plot('step',280),sx=t=>p.L+(t+3)/6*(p.R-p.L),sy=y=>p.B-(y+.65)/1.9*(p.B-p.T),data=stepData(n,passes);
 for(const v of [-.5,0,.5,1]){line(p,p.L,sy(v),p.R,sy(v));text(p,p.L-7,sy(v)+4,String(v),'end');}
 for(const t of [-3,0,3])text(p,sx(t),p.B+18,t+' s');text(p,(p.L+p.R)/2,p.h-3,'Time relative to the step');
 line(p,sx(0),p.T,sx(0),p.B,'#875a12','3 3');text(p,p.L,14,'Amplitude (arbitrary units)','start');
 path(p,data.map(([t,x])=>[sx(t),sy(x)]),'#736c61',1.4);path(p,data.map(([t,x,y])=>[sx(t),sy(y)]),'#275ca8',2);
 $('step-read').textContent=passes===2?'The response extends before and after the step. Zero phase cancels phase shifts, not waveform distortion.':'The causal one-pass response starts at the step. It removes the sustained offset and can overshoot as it settles.';
 p.svg.setAttribute('aria-label',`${n}-order Butterworth response to a unit step at zero seconds; ${passes===2?'forward and backward, with a response before the step':'causal one-pass response, zero before the step'}.`);
}
$('wave-cutoff').addEventListener('input',waves);
for(const id of ['response-cutoff','response-order'])$(id).addEventListener('change',response);
$('probe').addEventListener('input',response);document.querySelectorAll('[name=passes]').forEach(e=>e.addEventListener('change',response));
for(const id of ['step-order','step-passes'])$(id).addEventListener('change',step);
const resize=()=>{waves();response();step();};
new ResizeObserver(resize).observe(document.querySelector('.sheet'));resize();
// A small public numerical surface supports independent verification of the demos.
window.highPassDemo=Object.freeze({gain,sections,filter,stepData});
})();
