'use strict';
const {daily,zones}=window.DOCK_DATA;
const $=id=>document.getElementById(id);
const sum=(r,k)=>r.reduce((s,x)=>s+x[k],0), avg=(r,f)=>r.length?r.reduce((s,x)=>s+f(x),0)/r.length:0, div=(a,b)=>b?a/b:0;
const pct=n=>(n*100).toFixed(1)+'%', num=n=>Math.round(n).toLocaleString('en-US'), one=n=>n.toFixed(1);
function metrics(r){let s=k=>sum(r,k);return{occupancy:avg(r,x=>div(x.Occupied_Units,x.Capacity_Units)),dwell:div(s('Putaway_Dwell_Unit_Minutes'),s('Putaway_Completed_Units')),aged:avg(r,x=>x.Aged_Staging_Units),wait:div(s('Trailer_Wait_Minutes'),s('Trailer_Visits')),backlog:avg(r,x=>x.Closing_Putaway_Backlog),received:s('Received_Units'),putaway:s('Putaway_Completed_Units'),tx:div(s('Transaction_Compliant_Units'),s('Putaway_Completed_Units')),location:div(s('Location_Verified_Units'),s('Putaway_Completed_Units')),safety:div(s('Safety_Checks_Passed'),s('Safety_Checks_Required')),handoff:div(s('Handoffs_Documented'),s('Handoffs_Required'))}}
function selected(r){return r.filter(x=>($('building').value==='all'||x.Building_ID===$('building').value)&&($('phase').value==='all'||x.Phase===$('phase').value))}
const before=metrics(daily.filter(x=>x.Building_ID==='B01'&&x.Study_Day<=5)), after=metrics(daily.filter(x=>x.Building_ID==='B01'&&x.Study_Day>=21));
const defs=[['occupancy','Staging occupancy',pct,25],['dwell','Putaway dwell',v=>one(v/60)+' h',30],['aged','Aged staging',v=>one(v)+' units',50],['wait','Trailer wait',v=>one(v)+' min',20]];
$('comparison').innerHTML=defs.map(([k,label,fmt,target])=>{let ch=(1-div(after[k],before[k]))*100;return '<div class="compare-item"><div class="small">'+label+'</div><div class="change '+(ch>=target?'':'miss')+'">'+ch.toFixed(1)+'% reduction</div><div class="small">'+fmt(before[k])+' → '+fmt(after[k])+'</div><div class="target">Target ≥ '+target+'% · '+(ch>=target?'Met in simulation':'Below target')+'</div></div>'}).join('');
function card(label,value,unit){return '<article class="stat"><div class="label">'+label+'</div><div class="value">'+value+'</div><div class="unit">'+unit+'</div></article>'}
function group(r){let m=new Map;for(const x of r){if(!m.has(x.Study_Day))m.set(x.Study_Day,[]);m.get(x.Study_Day).push(x)}return [...m].sort((a,b)=>a[0]-b[0]).map(([d,rows])=>({d,m:metrics(rows)}))}
function draw(id,groups,series,{max,threshold=null}={}){
 const c=$(id),w=Math.max(220,c.clientWidth),h=c.clientHeight||205,dpr=Math.min(2,devicePixelRatio||1);c.width=w*dpr;c.height=h*dpr;let ctx=c.getContext('2d');ctx.scale(dpr,dpr);
 let p={l:42,r:12,t:12,b:28},iw=w-p.l-p.r,ih=h-p.t-p.b;
 let values=groups.flatMap(g=>series.map(s=>s.get(g.m)));let high=max||Math.max(10,Math.ceil(Math.max(...values,0)/10)*10);let x=i=>p.l+(groups.length<=1?iw/2:i*iw/(groups.length-1)),y=v=>p.t+ih*(1-v/high);
 ctx.font='11px system-ui';ctx.textBaseline='middle';ctx.fillStyle='#a0b4c8';ctx.strokeStyle='#2b4258';ctx.lineWidth=1;
 for(let i=0;i<=4;i++){let v=high*i/4,yy=y(v);ctx.beginPath();ctx.moveTo(p.l,yy);ctx.lineTo(w-p.r,yy);ctx.stroke();ctx.textAlign='right';ctx.fillText(Number(v.toFixed(1)).toString(),p.l-7,yy)}
 const step=Math.max(1,Math.ceil(groups.length/6));groups.forEach((g,i)=>{if(i%step===0||i===groups.length-1){ctx.textAlign='center';ctx.fillText('D'+g.d,x(i),h-10)}});
 if(threshold!==null){ctx.strokeStyle='#ffcc80';ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(p.l,y(threshold));ctx.lineTo(w-p.r,y(threshold));ctx.stroke();ctx.setLineDash([])}
 for(const s of series){ctx.strokeStyle=s.color;ctx.lineWidth=2.4;ctx.lineJoin='round';ctx.beginPath();groups.forEach((g,i)=>{let yy=y(s.get(g.m));i?ctx.lineTo(x(i),yy):ctx.moveTo(x(i),yy)});ctx.stroke();if(groups.length<=12){ctx.fillStyle=s.color;groups.forEach((g,i)=>{ctx.beginPath();ctx.arc(x(i),y(s.get(g.m)),2.8,0,Math.PI*2);ctx.fill()})}}
 c.setAttribute('aria-label',id+' chart; '+groups.map(g=>'Day '+g.d+': '+series.map(s=>s.get(g.m).toFixed(1)).join(', ')).join('; '));
}
function render(){
 const r=selected(daily),m=metrics(r),g=group(r);
 $('scope').textContent=r.length+' building-day records';
 $('kpis').innerHTML=[
 card('Staging occupancy',pct(m.occupancy),'Mean of daily building ratios'),
 card('Receiving → putaway',one(m.dwell/60)+' h','Unit-weighted average dwell'),
 card('Aged staging inventory',one(m.aged),'Mean units per building-day'),
 card('Trailer waiting',one(m.wait)+' min','Visit-weighted mean'),
 card('Pending putaway',one(m.backlog),'Mean closing backlog'),
 card('Transaction compliance',pct(m.tx),'Of completed putaway units'),
 card('Verified location accuracy',pct(m.location),'Of completed putaway units'),
 card('Safety / shift handoffs',pct(m.safety)+' / '+pct(m.handoff),'Required checks / handoffs')
 ].join('');
 draw('occupancy',g,[{color:'#57d9ee',get:m=>m.occupancy*100}],{max:100,threshold:75});
 draw('flow',g,[{color:'#57d9ee',get:m=>m.received},{color:'#5ce0ad',get:m=>m.putaway}]);
 draw('aging',g,[{color:'#57d9ee',get:m=>m.aged},{color:'#6b9efe',get:m=>m.wait}]);
 let zs=selected(zones);
 $('zones').innerHTML=['Receiving','Putaway','Priority','Exception'].map(z=>{let a=zs.filter(x=>x.Zone===z),v=div(sum(a,'Occupied_Units'),sum(a,'Capacity_Units'));return '<div class="zone-row"><div class="zone-label"><span>'+z+'</span><strong>'+pct(v)+'</strong></div><div class="track"><span class="'+(v>=.75?'over':'')+'" style="width:'+Math.min(v*100,100)+'%"></span></div></div>'}).join('');
 $('rows').innerHTML=[...r].sort((a,b)=>b.Study_Day-a.Study_Day||a.Building_ID.localeCompare(b.Building_ID)).slice(0,15).map(x=>'<tr><td>'+x.Study_Day+'</td><td>'+x.Building_ID+'</td><td>'+x.Phase+'</td><td>'+pct(div(x.Occupied_Units,x.Capacity_Units))+'</td><td>'+num(x.Received_Units)+'</td><td>'+num(x.Putaway_Completed_Units)+'</td><td>'+num(x.Closing_Putaway_Backlog)+'</td><td>'+x.Aged_Staging_Units+'</td><td class="'+(x.Safety_Checks_Passed===x.Safety_Checks_Required?'rate-pass':'rate-warn')+'">'+x.Safety_Checks_Passed+'/'+x.Safety_Checks_Required+'</td><td class="'+(x.Handoffs_Documented===x.Handoffs_Required?'rate-pass':'rate-warn')+'">'+x.Handoffs_Documented+'/'+x.Handoffs_Required+'</td></tr>').join('');
}
$('building').addEventListener('change',render);$('phase').addEventListener('change',render);$('reset').addEventListener('click',()=>{$('building').value='B01';$('phase').value='all';render()});
$('download').addEventListener('click',()=>{const r=selected(daily),keys=Object.keys(daily[0]);let esc=v=>'"'+String(v).replaceAll('"','""')+'"';let csv=[keys.join(','),...r.map(x=>keys.map(k=>esc(x[k])).join(','))].join('\r\n');let url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));let a=document.createElement('a');a.href=url;a.download='dock_filtered.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
let timer;window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(render,100)});render();
