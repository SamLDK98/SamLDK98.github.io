(() => {
'use strict';
const D=window.filterFamilyData,NS='http://www.w3.org/2000/svg',$=id=>document.getElementById(id);
const families={butter:{name:'Butterworth',colour:'#275ca8',dash:''},cheby1:{name:'Chebyshev I',colour:'#9a5b04',dash:'7 3'},cheby2:{name:'Chebyshev II',colour:'#28744b',dash:'2 3'},ellip:{name:'Elliptic',colour:'#a63d40',dash:'9 3 2 3'},bessel:{name:'Bessel',colour:'#71508e',dash:'5 4'}};
const fmt=(v,n=1)=>Number(v).toFixed(n);
function el(svg,tag,attrs,text){const node=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))node.setAttribute(k,v);if(text!==undefined)node.textContent=text;svg.appendChild(node);return node;}
function make(id,height){const svg=$(id),w=Math.max(245,svg.getBoundingClientRect().width);svg.replaceChildren();svg.setAttribute('viewBox',`0 0 ${w} ${height}`);return{svg,w,h:height,L:42,R:w-12,T:28,B:height-38};}
function text(p,x,y,s,anchor='middle',colour='#625c51'){el(p.svg,'text',{x,y,'text-anchor':anchor,fill:colour,'font-size':12,'font-family':'Georgia,serif'},s);}
function line(p,x1,y1,x2,y2,colour='#c1b5a0',dash=''){el(p.svg,'line',{x1,y1,x2,y2,stroke:colour,'stroke-width':1,'stroke-dasharray':dash});}
function magnitude(sos,f){const w=2*Math.PI*f/D.fs,c=Math.cos(w),s=Math.sin(w),c2=Math.cos(2*w),s2=Math.sin(2*w);let g=1;for(const[b0,b1,b2,a0,a1,a2]of sos){const nr=b0+b1*c+b2*c2,ni=-b1*s-b2*s2,dr=a0+a1*c+a2*c2,di=-a1*s-a2*s2;g*=Math.hypot(nr,ni)/Math.hypot(dr,di);}return g;}
function response(){
 const selected=$('family').value,n=$('family-order').value,zoom=document.querySelector('[name=family-view]:checked').value==='zoom',overlay=$('overlay').checked,f=10**+$('family-probe').value;
 const p=make('family-response',295),lo=zoom?.8:.05,hi=20,minDb=zoom?-4:-80,maxDb=0;
 const sx=x=>p.L+Math.log(x/lo)/Math.log(hi/lo)*(p.R-p.L),sy=db=>p.B-(Math.max(minDb,Math.min(maxDb,db))-minDb)/(maxDb-minDb)*(p.B-p.T);
 for(const y of zoom?[0,-1,-2,-3,-4]:[0,-20,-40,-60,-80]){line(p,p.L,sy(y),p.R,sy(y));text(p,p.L-6,sy(y)+4,String(y),'end');}
 const ticks=zoom?(p.w<400?[1,5,20]:[1,2,5,10,20]):(p.w<400?[.1,1,10]:[.1,.5,1,5,20]);
 ticks.forEach(t=>text(p,sx(t),p.B+18,String(t)));text(p,(p.L+p.R)/2,p.h-3,'Frequency (Hz, logarithmic)');text(p,p.L,14,'Amplitude response (dB)','start');
 line(p,sx(1),p.T,sx(1),p.B,'#875a12','3 3');
 const keys=overlay?Object.keys(families).filter(k=>k!==selected).concat(selected):[selected];
 for(const k of keys){const family=families[k],points=D.frequencies.map((x,i)=>[x,D.curves[n][k].db[i]]).filter(([x])=>x>=lo&&x<=hi);
  const d=points.map(([x,y],i)=>(i?'L':'M')+sx(x).toFixed(3)+' '+sy(y).toFixed(3)).join(' ');
  el(p.svg,'path',{d,fill:'none',stroke:family.colour,'stroke-width':k===selected?2.7:1.3,'stroke-opacity':k===selected?1:.65,'stroke-dasharray':family.dash});
 }
 const g=magnitude(D.curves[n][selected].sos,f),db=20*Math.log10(Math.max(g,1e-15));
 if(f>=lo&&f<=hi){line(p,sx(f),p.T,sx(f),p.B,'#1d1a16','2 4');if(db>=minDb)el(p.svg,'circle',{cx:sx(f),cy:sy(db),r:4,fill:families[selected].colour});}
 $('family-probe-value').textContent=fmt(f,2)+' Hz';
 $('family-read').textContent=`${families[selected].name}, order ${n}: ${fmt(db,2)} dB at ${fmt(f,2)} Hz (${fmt(g*100)}% amplitude remains).`+(zoom&&f<lo?' The inspected frequency is outside this zoomed view.':'');
 $('family-legend').replaceChildren(...keys.map(k=>{const span=document.createElement('span'),swatch=document.createElement('i');swatch.style.setProperty('--curve',families[k].colour);span.append(swatch,document.createTextNode(families[k].name+(k===selected?' (selected)':'')));return span;}));
 p.svg.setAttribute('aria-label',`${zoom?'Passband detail':'Full response'} of ${overlay?'five IIR families':'the '+families[selected].name+' family'}, order ${n}. All have −3.01 dB response at 1 Hz. Selected response at ${fmt(f,2)} Hz: ${fmt(db,2)} dB.`);
}
function orders(){
 const stop=$('suppression').value,designs=D.specs[stop],p=make('required-orders',245),L=p.w<400?104:120,R=p.w-25,max=8,bw=(R-L)/max;
 text(p,L,16,'Minimum order','start');
 Object.keys(designs).forEach((key,i)=>{const y=45+i*40,n=designs[key].order;text(p,L-8,y+15,families[key].name,'end');el(p.svg,'rect',{x:L,y,width:bw*n,height:22,fill:families[key].colour,'fill-opacity':.65,rx:2});text(p,L+bw*n+7,y+15,n,'start','#1d1a16');});
 line(p,L,210,R,210);for(let i=0;i<=max;i+=2)text(p,L+bw*i,228,i);
 $('order-read').textContent=Object.keys(designs).map(k=>`${families[k].name}: ${designs[k].order}`).join(' · ')+'.';
 p.svg.setAttribute('aria-label',`Orders meeting at most 1 dB loss above 2 Hz and at least ${stop} dB attenuation below 0.5 Hz: `+$('order-read').textContent);
}
for(const id of ['family','family-order','overlay'])$(id).addEventListener('change',response);
$('family-probe').addEventListener('input',response);document.querySelectorAll('[name=family-view]').forEach(e=>e.addEventListener('change',response));$('suppression').addEventListener('change',orders);
const redraw=()=>{response();orders();};new ResizeObserver(redraw).observe(document.querySelector('.sheet'));redraw();
window.filterFamilyDemo=Object.freeze({magnitude});
})();
