'use strict';
const el=id=>document.getElementById(id);
const strategy=el('strategy'),cap=el('cap'),cash=el('cash'),fees=el('fees'),analyst=el('analyst'),chart=el('chart');
const money=n=>Number(n).toLocaleString('en-US',{style:'currency',currency:'USD'});
const descriptions=[
 'Equal capital across all four strategies.',
 'Graham gets two votes alongside Buffett and Munger. Long positions only.',
 'Trade earnings beats and misses. Analyst votes have no effect.',
 'Balance long and short exposure. Hold cash if either side is missing.',
 'Pair Lynch and Druckenmiller. Only Druckenmiller can initiate shorts.'
];
let engine,days=[],selected=1,download;
function compute(id,limit,costs,start,remove){
  const ptr=engine.run(id,limit,costs,start,remove);
  const bytes=new Uint8Array(engine.memory.buffer,ptr);
  const text=new TextDecoder().decode(bytes.subarray(0,bytes.indexOf(0)));
  const [,dd,cost]=text.match(/drawdown ([\d.]+) costs ([\d.]+)/);
  const results=text.split(/^session /m).slice(1).map(block=>{
    const [,a,b,nav,benchmark]=block.match(/shares \[(-?\d+), (-?\d+)\] NAV ([\d.]+) benchmark ([\d.]+)/);
    return {date:block.slice(0,8),nav:+nav,benchmark:+benchmark,a:+a,b:+b,
      trace:block.split('\ndrawdown')[0].trim().replace(/-?\d+\.\d{5,}/g,n=>Number(n).toFixed(4))};
  });
  return {results,dd,cost};
}
function selectDay(i){
  selected=i;
  el('trace').textContent=days[i].trace;
  el('rows').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
  draw();
}
function draw(){
  if(!days.length)return;
  const W=chart.clientWidth,H=chart.clientHeight;
  const values=days.flatMap(d=>[d.nav,d.benchmark]);
  const lo=Math.min(...values),hi=Math.max(...values);
  const x=i=>60+(W-88)*i/4,y=n=>24+(H-62)*(hi-n)/(hi-lo);
  let svg='<g font-family="system-ui" font-size="12" fill="#accac8">';
  for(let i=0;i<=4;i++){
    const value=lo+(hi-lo)*i/4;
    svg+='<path stroke="#274145" d="M60 '+y(value)+'H'+(W-28)+'"/><text x="0" y="'+(y(value)+4)+'">$'+(value/1000).toFixed(value<50000?2:1)+'k</text>';
  }
  svg+='<path stroke="#719290" stroke-dasharray="3 4" d="M'+x(selected)+' 18V'+(H-30)+'"/>';
  days.forEach((d,i)=>svg+='<text text-anchor="middle" x="'+x(i)+'" y="'+(H-6)+'">Jan '+d.date.slice(6)+'</text>');
  for(const key of ['benchmark','nav']){
    const color=key==='nav'?'#c5ff67':'#72dacc';
    svg+='<polyline points="'+days.map((d,i)=>x(i)+','+y(d[key])).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="3" stroke-dasharray="'+(key==='nav'?'none':'6 6')+'"/>';
    days.forEach((d,i)=>svg+='<circle cx="'+x(i)+'" cy="'+y(d[key])+'" r="'+(i===selected?6:4)+'" fill="'+color+'"><title>'+money(d[key])+'</title></circle>');
  }
  chart.innerHTML=svg+'</g>';
  chart.onclick=e=>selectDay(Math.max(0,Math.min(4,Math.round((e.clientX-chart.getBoundingClientRect().left-60)*4/(W-88)))));
}
function render(){
  if(!engine)return;
  const id=strategy.selectedIndex,limit=+cap.value,start=+cash.value,remove=analyst.selectedIndex;
  const {results,dd,cost}=compute(id,limit,+fees.checked,start,remove);
  days=results;
  const end=days.at(-1).nav;
  el('limit').textContent=limit+'%';
  el('explain').textContent=descriptions[id];
  el('metrics').innerHTML=[['Ending NAV',money(end)],['Total return',((end/start-1)*100).toFixed(2)+'%'],['Max drawdown',dd+'%'],['Trading costs',money(cost)]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('');
  const alt=limit===20?40:20;
  const difference=compute(id,alt,+fees.checked,start,remove).results.at(-1).nav-end;
  el('insight').textContent='With the same inputs and a '+alt+'% position cap, the fund would finish '+(Math.abs(difference)<0.005?'at the same value.':money(Math.abs(difference))+(difference>0?' higher.':' lower.'));
  el('rows').innerHTML=days.map(d=>'<tr><td><button class="link">Jan '+d.date.slice(6)+'</button></td><td>'+money(d.nav)+'</td><td>'+money(d.benchmark)+'</td><td>'+d.a+'</td><td>'+d.b+'</td></tr>').join('');
  el('rows').querySelectorAll('tr').forEach((row,i)=>row.onclick=()=>selectDay(i));
  selectDay(selected);
  const csv=['date,nav,benchmark,AAA_shares,BBB_shares',...days.map(d=>[d.date,d.nav,d.benchmark,d.a,d.b].join(','))].join('\n');
  if(download) URL.revokeObjectURL(download);
  download=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
  el('csv').href=download;
}
function restore(){
  const parts=location.hash.slice(1).split('-').map(Number);
  if(parts.length===5&&parts.every((n,i)=>Number.isInteger(n)&&n>=[0,5,0,0,0][i]&&n<=[4,100,1,2,5][i])){
    strategy.selectedIndex=parts[0];cap.value=parts[1];fees.checked=!!parts[2];cash.selectedIndex=parts[3];analyst.selectedIndex=parts[4];
  }else el('controls').reset();
  render();
}
el('share').onclick=async()=>{
  const url=location.href.split('#')[0]+'#'+[strategy.selectedIndex,cap.value,+fees.checked,cash.selectedIndex,analyst.selectedIndex].join('-');
  try{await navigator.clipboard.writeText(url);el('share').textContent='Link copied';setTimeout(()=>el('share').textContent='Share run ↗',1800)}
  catch{window.prompt('Copy this link',url)}
};
el('controls').oninput=render;
el('controls').onreset=()=>{selected=1;requestAnimationFrame(render)};
window.onresize=draw;
window.onhashchange=restore;
async function init(){
  const response=await fetch('engine.wasm');
  if(!response.ok)throw Error('Download failed');
  engine=(await WebAssembly.instantiate(await response.arrayBuffer())).instance.exports;
  restore();
  el('status').textContent='';
}
init().catch(()=>el('status').textContent='The simulator could not load. Enable WebAssembly and reload this page.');
