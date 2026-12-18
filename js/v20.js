// V20.0 — 그래픽 및 대규모 세계관
// 지도 위 오버레이: 종족별 도시·인구 규모·성벽·도로·농장·항구, 이동 부대, 전쟁 연기·화재·폐허, 계절, 날씨
// 역사 탭: 연표, 영토 변화 재생, 군주·장군 초상화 / 설정: 종족 음악
(() => {
'use strict';
const cv=$('c'),map=$('map'),stage=map.parentElement;
const W=cv.width,H=cv.height;
const RACE_COL=['#d8b46a','#7fc28a','#b3a593','#c46b52','#d9a46a','#c45d82','#9c93c2','#9fd6cf','#b6be5c','#5ea9d6'];
const SEASONS=['겨울','겨울','봄','봄','봄','여름','여름','여름','가을','가을','가을','겨울'];
const season=()=>SEASONS[(turn-1)%12];
window.season20=season;
function S(){const s=extra.v20=extra.v20||{};s.hist=s.hist||[];s.base=s.base||null;s.weather=s.weather||'맑음';s.ruin=s.ruin||{};return s}
const low=()=>document.body.classList.contains('low15');
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---- 오버레이 캔버스 ----
const ov=document.createElement('canvas');ov.id='fx20';ov.setAttribute('aria-hidden','true');stage.append(ov);
const g=ov.getContext('2d');
function fit(){
 const box=map.getBoundingClientRect(),sb=stage.getBoundingClientRect(),px=Math.min(2,devicePixelRatio||1);
 ov.style.left=(box.left-sb.left)+'px';ov.style.top=(box.top-sb.top)+'px';ov.style.width=box.width+'px';ov.style.height=box.height+'px';
 const w=Math.round(box.width*px),h=Math.round(box.height*px);if(ov.width!==w||ov.height!==h){ov.width=w;ov.height=h}
 g.setTransform(px,0,0,px,0,0);return box;
}
// 종족별 도시 실루엣
function city(x,y,s,race,r){
 const c=RACE_COL[race%10];g.save();g.translate(x,y);g.scale(s,s);
 g.fillStyle=c;g.strokeStyle='#1b1410';g.lineWidth=1.2/s;
 const big=Math.min(4,1+Math.floor(Math.log10(Math.max(100,r.pop))-2)); // 인구 규모 1~4
 const shapes={
  0:()=>{for(let i=0;i<big+1;i++){const dx=(i-big/2)*7;g.fillRect(dx-3,-8-i%2*4,6,8+i%2*4);g.strokeRect(dx-3,-8-i%2*4,6,8+i%2*4)}g.beginPath();g.moveTo(-3,-14);g.lineTo(0,-20);g.lineTo(3,-14);g.fill();g.stroke()}, // 인간: 석조 성탑
  1:()=>{for(let i=0;i<big+1;i++){const dx=(i-big/2)*7;g.beginPath();g.arc(dx,-6,4+i%2,0,7);g.fill();g.stroke();g.fillRect(dx-1,-3,2,5)}}, // 엘프: 수목
  2:()=>{g.beginPath();g.moveTo(-6-big*3,2);g.lineTo(0,-10-big*2);g.lineTo(6+big*3,2);g.closePath();g.fill();g.stroke();g.fillStyle='#ffcf6a';g.fillRect(-2,-3,4,4)}, // 드워프: 산악 요새
  3:()=>{for(let i=0;i<big+2;i++){const dx=(i-(big+1)/2)*5;g.fillRect(dx-1,-9,2,11)}g.strokeRect(-(big+2)*2.5,-9,(big+2)*5,11)}, // 오크: 목책
  4:()=>{for(let i=0;i<big+1;i++){const dx=(i-big/2)*8;g.beginPath();g.moveTo(dx-4,2);g.lineTo(dx,-8);g.lineTo(dx+4,2);g.closePath();g.fill();g.stroke()}}, // 수인: 천막
  5:()=>{g.beginPath();g.moveTo(0,-16-big*2);g.lineTo(5+big,2);g.lineTo(-5-big,2);g.closePath();g.fill();g.stroke();g.fillStyle='#ff6b3a';g.beginPath();g.arc(0,-6,2,0,7);g.fill()}, // 드래곤족: 흑요석 첨탑
  6:()=>{for(let i=0;i<big+1;i++){const dx=(i-big/2)*6;g.beginPath();g.moveTo(dx-2.5,2);g.lineTo(dx-2.5,-8);g.lineTo(dx,-14-i%2*3);g.lineTo(dx+2.5,-8);g.lineTo(dx+2.5,2);g.fill();g.stroke()}}, // 언데드: 고딕
  7:()=>{for(let i=0;i<big+1;i++){const dx=(i-big/2)*6;g.fillRect(dx-1.5,-12-i*2,3,14+i*2);g.strokeRect(dx-1.5,-12-i*2,3,14+i*2)}}, // 하이엘프: 백색 첨탑
  8:()=>{g.fillRect(-4-big*2,-6,8+big*4,8);g.strokeRect(-4-big*2,-6,8+big*4,8);g.beginPath();g.arc(0,-6,3,0,7);g.stroke()}, // 고블린: 기계 목조
  9:()=>{for(let i=0;i<big+1;i++){const dx=(i-big/2)*7;g.beginPath();g.ellipse(dx,-4,3,6+i%2*2,0,0,7);g.fill();g.stroke()}} // 해양족: 산호
 };
 (shapes[race%10]||shapes[0])();
 // 성벽
 if(['성','성채','요새'].includes(r.type)){g.strokeStyle='#e8d9ad';g.lineWidth=1.6/s;g.beginPath();g.ellipse(0,-3,10+big*3,7+big*1.5,0,0,7);g.stroke()}
 // 항구
 if(r.type==='항만도시'){g.strokeStyle='#6b4a2a';g.lineWidth=2/s;g.beginPath();g.moveTo(8,4);g.lineTo(18,8);g.stroke();g.fillStyle='#f3ead2';g.beginPath();g.moveTo(17,4);g.lineTo(21,4);g.lineTo(19,-3);g.fill()}
 g.restore();
}
function farm(x,y,s){g.save();g.translate(x,y);g.globalAlpha=.55;const col=season()==='가을'?'#d8a43a':season()==='겨울'?'#e9eef2':'#a8c45a';
 for(let i=0;i<3;i++){g.fillStyle=i%2?col:'#8c7a44';g.fillRect(-9+i*6,4,5*s,4*s)}g.restore()}
function smoke(x,y,t,ruin){
 g.save();for(let i=0;i<(low()?2:5);i++){const k=(t*.6+i/5)%1;g.globalAlpha=(1-k)*.5;g.fillStyle=ruin?'#555':'#3a3a3a';g.beginPath();g.arc(x+Math.sin(i*2+t)*4,y-6-k*26,3+k*7,0,7);g.fill()}
 if(!ruin){g.globalAlpha=.85;g.fillStyle=`hsl(${25+Math.sin(t*9)*10},95%,55%)`;g.beginPath();g.moveTo(x-4,y);g.quadraticCurveTo(x,y-12-Math.sin(t*12)*3,x+4,y);g.fill()}
 else{g.globalAlpha=.8;g.strokeStyle='#2a2420';g.lineWidth=1.5;g.beginPath();g.moveTo(x-6,y+2);g.lineTo(x-3,y-5);g.lineTo(x,y+1);g.lineTo(x+4,y-6);g.lineTo(x+6,y+2);g.stroke()}
 g.restore();
}
function unitMark(x,y,sea,t,col,label){
 g.save();g.translate(x,y+(sea?Math.sin(t*3)*1.5:0));
 if(sea){g.fillStyle='#6b4a2a';g.beginPath();g.moveTo(-8,0);g.lineTo(8,0);g.lineTo(5,4);g.lineTo(-5,4);g.fill();g.fillStyle='#f3ead2';g.beginPath();g.moveTo(0,-11);g.lineTo(7,-1);g.lineTo(0,-1);g.fill();g.strokeStyle='#3a2a1a';g.beginPath();g.moveTo(0,-12);g.lineTo(0,0);g.stroke()}
 else{g.strokeStyle='#2a2018';g.lineWidth=1.4;g.beginPath();g.moveTo(0,4);g.lineTo(0,-12);g.stroke();g.fillStyle=col;g.beginPath();g.moveTo(0,-12);g.lineTo(10+Math.sin(t*5)*1.5,-9);g.lineTo(0,-6);g.fill();g.fillStyle='#e9dcc0';g.beginPath();g.arc(-4,2,3,0,7);g.arc(4,2,3,0,7);g.fill()}
 if(label){g.font='bold 10px sans-serif';g.fillStyle='#fff';g.strokeStyle='#000a';g.lineWidth=3;g.strokeText(label,-12,-15);g.fillText(label,-12,-15)}
 g.restore();
}
// 날씨 입자
let drops=[];function weatherInit(kind,box){const n=low()?0:kind==='비'||kind==='폭풍'?120:kind==='눈'?80:0;drops=Array.from({length:n},()=>({x:Math.random()*box.width,y:Math.random()*box.height,v:.5+Math.random()}))}
let lastKind='',flash=0;
function weather(box,t,dt){
 const k=S().weather;if(k!==lastKind||drops.length===0&&(k==='비'||k==='눈'||k==='폭풍')){weatherInit(k,box);lastKind=k}
 if(k==='안개'){const grd=g.createLinearGradient(0,0,0,box.height);grd.addColorStop(0,'#d9dde033');grd.addColorStop(1,'#d9dde066');g.fillStyle=grd;g.fillRect(0,0,box.width,box.height);return}
 if(k==='맑음')return;
 g.save();
 if(k==='눈'){g.fillStyle='#ffffffcc';for(const d of drops){d.y+=d.v*dt*.04;d.x+=Math.sin(t+d.v*7)*.3;if(d.y>box.height){d.y=-4;d.x=Math.random()*box.width}g.beginPath();g.arc(d.x,d.y,1.4+d.v,0,7);g.fill()}}
 else{g.strokeStyle=k==='폭풍'?'#bcd3ffaa':'#a9c3e699';g.lineWidth=1;g.beginPath();for(const d of drops){d.y+=d.v*dt*.5;d.x-=d.v*dt*.08;if(d.y>box.height){d.y=-10;d.x=Math.random()*(box.width+60)}g.moveTo(d.x,d.y);g.lineTo(d.x-3,d.y+10)}g.stroke();
  if(k==='폭풍'){g.fillStyle='#0c142233';g.fillRect(0,0,box.width,box.height);if(Math.random()<.004)flash=1;if(flash>0){g.fillStyle=`rgba(230,240,255,${flash*.5})`;g.fillRect(0,0,box.width,box.height);flash-=.08}}}
 g.restore();
}
function seasonTint(box){
 const tint={봄:'rgba(150,220,140,.07)',여름:null,가을:'rgba(230,140,40,.10)',겨울:'rgba(220,235,255,.18)'}[season()];
 if(tint){g.fillStyle=tint;g.fillRect(0,0,box.width,box.height)}
}

let last=0,raf=0,dirty=true;
function frame(ms){
 raf=0;
 const box=fit();if(!box.width)return;
 const dt=Math.min(100,ms-last||16);last=ms;const t=ms/1000;
 g.clearRect(0,0,box.width,box.height);
 const rect=cv.getBoundingClientRect(),sx=rect.width/W,sy=rect.height/H,ox=rect.left-box.left,oy=rect.top-box.top;
 const P=r=>[ox+r.x*sx,oy+r.y*sy];
 const vis=([x,y])=>x>-30&&y>-30&&x<box.width+30&&y<box.height+30;
 seasonTint(box);
 const zoom=sx*W/Math.max(1,box.width); // 1 = 전체
 // 도로
 g.save();g.strokeStyle='#c8a26acc';g.lineWidth=Math.max(1.2,2.2*sx*2);g.setLineDash([4,3]);g.beginPath();
 const adj=neighbors();
 for(const r of regions){if(!r.road18)continue;const a=P(r);if(!vis(a))continue;for(const j of adj[r.id]){if(j<r.id||!regions[j].road18)continue;const b=P(regions[j]);g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1])}}
 g.stroke();g.restore();
 // 도시·농장·폐허
 if(zoom>2.2){
  const s=Math.min(1.05,Math.max(.4,sx*1.7));
  for(const r of regions){
   const p=P(r);if(!vis(p))continue;
   if(r.owner===player&&!r.city&&(r.res==='곡물'||r.terrain==='평야'))farm(p[0],p[1],s);
   if(r.city&&r.owner>=0&&((r.level||0)>=2||r.pop>=2000)){g.globalAlpha=.92;city(p[0]+16*s,p[1]-14*s,s,nations[r.owner]?.race??0,r);g.globalAlpha=1}
  }
 }
 const sR=S().ruin;
 for(const r of regions){const p=P(r);if(!vis(p))continue;
  const fire=r.burn7>=turn||(extra.clash14?.id===r.id&&extra.clash14.turn===turn);
  if(fire)smoke(p[0],p[1],t,false);else if(sR[r.id]&&turn-sR[r.id]<8)smoke(p[0],p[1],t,true)}
 // 이동 중인 부대
 const col=/^#[0-9a-f]{6}$/i.test(extra.flagColor||'')?extra.flagColor:'#d7b65f';
 for(const [list,sea] of [[armies,false],[fleets,true]])for(const a of list){
  if(!(a.n>0))continue;const from=regions[a.loc];if(!from)continue;
  if(a.dest!=null){const to=regions[a.dest];if(!to)continue;const p1=P(from),p2=P(to);
   const k=still()?.5:(t*.35+a.loc*.13)%1;const x=p1[0]+(p2[0]-p1[0])*k,y=p1[1]+(p2[1]-p1[1])*k;
   g.save();g.strokeStyle=sea?'#7fd2ffaa':'#ffd27faa';g.setLineDash([5,4]);g.lineWidth=1.5;g.beginPath();g.moveTo(p1[0],p1[1]);g.lineTo(p2[0],p2[1]);g.stroke();g.restore();
   unitMark(x,y,sea,t,col,zoom>2?a.name:'');
  }else if(zoom>2.4){const p=P(from);if(vis(p))unitMark(p[0]+10,p[1]-4,sea,t,col,'')}
 }
 weather(box,t,dt);
 dirty=false;
 if(!low()&&!still()&&(typeof animated7==='undefined'||animated7))raf=requestAnimationFrame(frame);
}
function kick(){if(!raf)raf=requestAnimationFrame(frame)}
window.paint20=kick;
map.addEventListener('scroll',kick,{passive:true});addEventListener('resize',kick);
new ResizeObserver(kick).observe(map);

// ---- 턴: 날씨·역사 기록 ----
function rollWeather(){const s=season(),r=rnd();return s==='겨울'?(r<.45?'눈':r<.6?'안개':'맑음'):s==='여름'?(r<.15?'폭풍':r<.35?'비':'맑음'):s==='가을'?(r<.3?'비':r<.5?'안개':'맑음'):(r<.35?'비':'맑음')}
function recordHistory(){
 const s=S(),own=regions.map(r=>r.owner);
 if(!s.base){s.base={turn,own:own.join(',')};s.prev=own;return}
 const prev=s.prev||s.base.own.split(',').map(Number),ch=[];own.forEach((o,i)=>{if(o!==prev[i])ch.push([i,o])});
 s.hist.push({turn,ch,top:topNations()});s.prev=own;
 if(s.hist.length>300){const first=s.hist.shift();const b=s.base.own.split(',').map(Number);for(const [i,o] of first.ch)b[i]=o;s.base={turn:first.turn,own:b.join(',')}}
}
function topNations(){const c={};for(const r of regions)if(r.owner>=0)c[r.owner]=(c[r.owner]||0)+1;return Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([i,n])=>[+i,n])}
const baseNext=next;
next=function(){const before=turn;const pol=regions.map(r=>r.policy16);baseNext.apply(this,arguments);if(turn<=before)return;
 const s=S();s.weather=rollWeather();regions.forEach((r,i)=>{if(r.policy16==='약탈'&&pol[i]!=='약탈')s.ruin[r.id]=turn});
 recordHistory();music.retune();kick()};
window.next=next;
const baseRender=render;
render=function(){baseRender.apply(this,arguments);kick();if(tab==='역사'){$('commandTitle').textContent='세계 역사 · 연표';$('panel').innerHTML=histPanel();setupReplay()}};
window.render=render;
if(typeof draw==='function'){const baseDraw=draw;draw=function(){baseDraw.apply(this,arguments);kick()};window.draw=draw}

// ---- 초상화 (절차 생성 SVG) ----
function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
function portrait(name,race,kind){
 const h=hash(name+race),pick=(n,o=0)=>((h>>>o)%n);
 const skin=[['#e8c39e','#c99a74'],['#f1dcc4','#d9b897'],['#d7a77c','#b27d55'],['#7fa06a','#5f7f4c'],['#c48a5a','#9a6a43'],['#a3524f','#7c3634'],['#b8c1c6','#8d989e'],['#f4e7d4','#dcc9ae'],['#9fb35a','#7a8c3e'],['#6aa3b8','#4b8296']][race%10];
 const hair=['#2b1d14','#6b4423','#c9a25a','#d8d8d8','#1c1c2a','#8a2a1a'][pick(6,3)],bg=RACE_COL[race%10];
 const crown=kind==='군주'?`<path d="M30 30 L36 18 L43 28 L50 14 L57 28 L64 18 L70 30Z" fill="#e9c15a" stroke="#7a5a1a"/>`:`<path d="M28 40 Q50 8 72 40 L70 46 H30Z" fill="#8d97a0" stroke="#3a3f44"/><rect x="47" y="12" width="6" height="12" fill="#b33"/>`;
 const ears=race%10===1||race%10===7?`<path d="M26 54 L16 40 L30 50Z M74 54 L84 40 L70 50Z" fill="${skin[0]}"/>`:race%10===3?`<path d="M38 74 l3 -6 l3 6Z M56 74 l3 -6 l3 6Z" fill="#f4f0e0"/>`:'';
 const beard=pick(3,5)===0&&race%10!==1&&race%10!==7?`<path d="M36 66 Q50 92 64 66 Q50 74 36 66Z" fill="${hair}"/>`:'';
 const horns=race%10===5?`<path d="M32 34 Q20 20 26 10 Q30 24 38 30Z M68 34 Q80 20 74 10 Q70 24 62 30Z" fill="#3b2b2b"/>`:'';
 return `<svg viewBox="0 0 100 110" width="64" height="70" role="img" aria-label="${esc(name)} 초상"><rect width="100" height="110" fill="${bg}" opacity=".35"/><path d="M14 110 Q50 72 86 110Z" fill="${['#5a2633','#24476a','#3d4a2a','#4a3360'][pick(4,7)]}"/>${ears}${horns}<ellipse cx="50" cy="56" rx="21" ry="25" fill="${skin[0]}" stroke="${skin[1]}"/><path d="M29 48 Q50 24 71 48 Q66 34 50 32 Q34 34 29 48Z" fill="${hair}"/><circle cx="42" cy="56" r="2.4" fill="#1a1410"/><circle cx="58" cy="56" r="2.4" fill="#1a1410"/><path d="M44 70 Q50 ${73+pick(3,9)} 56 70" stroke="${skin[1]}" fill="none" stroke-width="2"/>${beard}${crown}</svg>`;
}
window.portrait20=portrait;

// ---- 역사 탭 ----
let replayT=null;
function owners(at){const s=S();if(!s.base)return regions.map(r=>r.owner);const o=s.base.own.split(',').map(Number);for(const h of s.hist){if(h.turn>at)break;for(const [i,v] of h.ch)o[i]=v}return o}
function histPanel(){
 const s=S(),turns=s.hist.map(h=>h.turn),first=s.base?.turn??turn;
 const events=[...(extra.v19?.news||[]),...(extra.v18?.events||[]),...(state90().events||[])].map(x=>{const m=/^(\d+)턴 · (.*)$/.exec(x);return m?[+m[1],m[2]]:null}).filter(Boolean).sort((a,b)=>b[0]-a[0]).slice(0,40);
 const rulers=topNations().map(([i])=>i).concat(player>=0?[player]:[]).filter((v,i,a)=>a.indexOf(v)===i);
 const team=people80().team.filter(h=>!h.dead).slice(0,6);
 return `<h3>영토 변화 재생</h3><article class="e18"><canvas id="replay20" width="720" height="450" style="width:100%;background:#102230;border:1px solid #74664d"></canvas>
 <div class="row18"><button id="play20">▶ 재생</button><input id="slide20" type="range" min="${first}" max="${turn}" value="${turn}" style="flex:1"><b id="tlab20">${turn}턴</b></div>
 <small>기록 ${turns.length}턴 · ${season()} · 날씨 ${s.weather}</small></article>
 <h3>군주</h3><article class="e18 gal20">${rulers.map(i=>`<figure>${portrait(nations[i].name,nations[i].race,'군주')}<figcaption>${esc(i===player?(extra.king||'군주'):nations[i].name+' 군주')}<small>${esc(nations[i].name)}</small></figcaption></figure>`).join('')}</article>
 <h3>장군</h3><article class="e18 gal20">${team.map(h=>`<figure>${portrait(h.name,nations[player]?.race??0,'장군')}<figcaption>${esc(h.name)}<small>${esc(h.title17||'')} 명성 ${h.honour}</small></figcaption></figure>`).join('')}</article>
 <h3>연표</h3><article class="e18 time20">${events.map(([t,x])=>`<p><b>${t}턴</b> ${esc(x)}</p>`).join('')||'<p>기록된 사건이 없습니다.</p>'}</article>`;
}
function drawReplay(at){
 const c=$('replay20');if(!c)return;const x=c.getContext('2d'),o=owners(at);
 x.fillStyle='#14324a';x.fillRect(0,0,c.width,c.height);const kx=c.width/W,ky=c.height/H;
 for(const r of regions){const w=o[r.id];x.fillStyle=w<0?'#5d6b4a':w===player?'#ffd76a':RACE_COL[(nations[w]?.race??0)%10];x.fillRect(r.x*kx-3,r.y*ky-3,6,6)}
 $('tlab20').textContent=at+'턴';
}
function setupReplay(){
 const sl=$('slide20');if(!sl)return;drawReplay(+sl.value);sl.oninput=()=>drawReplay(+sl.value);
 $('play20').onclick=()=>{clearInterval(replayT);let t=+sl.min;replayT=setInterval(()=>{if(!$('slide20')){clearInterval(replayT);return}sl.value=t;drawReplay(t);if(++t>+sl.max)clearInterval(replayT)},250)};
}

// ---- 종족별 음악 (Web Audio, 절차 생성) ----
const MODES=[[0,2,4,7,9],[0,2,3,7,9],[0,3,5,7,10],[0,1,5,7,8],[0,2,4,5,7],[0,1,4,5,7],[0,2,3,6,7],[0,4,7,11,14],[0,2,5,7,9],[0,3,5,8,10]];
const music={ctx:null,on:false,timer:0,battle:false,
 start(){if(!this.ctx){try{this.ctx=new (window.AudioContext||window.webkitAudioContext)()}catch{return}}this.ctx.resume?.();this.on=true;this.loop()},
 stop(){this.on=false;clearTimeout(this.timer)},
 retune(){},
 note(f,t,d,vol,type){const c=this.ctx,o=c.createOscillator(),v=c.createGain();o.type=type;o.frequency.value=f;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(vol,t+.03);v.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(v).connect(c.destination);o.start(t);o.stop(t+d+.05)},
 loop(){if(!this.on||!this.ctx)return;const c=this.ctx,race=nations[player]?.race??0,mode=MODES[race%10],battle=!!document.querySelector('#fx16:not([hidden])');
  const root=battle?110:[146.8,164.8,130.8,110,123.5,98,116.5,174.6,138.6,155.6][race%10],step=battle?.18:.42,t0=c.currentTime+.05;
  for(let i=0;i<8;i++){const deg=mode[(i*3+(turn%5))%mode.length]+(i%4===3?12:0);this.note(root*2**(deg/12),t0+i*step,step*1.6,battle?.05:.035,battle?'sawtooth':'triangle')}
  this.note(root/2,t0,step*8,.04,'sine');
  this.timer=setTimeout(()=>this.loop(),step*8*1000)}
};
window.music20=music;
const drawer=document.querySelector('#systemMenu .system-drawer');
if(drawer){const b=document.createElement('button');b.type='button';b.id='music20';b.textContent='종족 음악 꺼짐';b.onclick=()=>{if(music.on){music.stop();b.textContent='종족 음악 꺼짐'}else{music.start();b.textContent='종족 음악 켜짐'}};drawer.append(b)}

// 날씨·계절 표시
const realmTurn=$('realmTurn');
const baseRender2=render;render=function(){baseRender2.apply(this,arguments);if(realmTurn&&!realmTurn.querySelector('.wx20'))realmTurn.insertAdjacentHTML('beforeend',` <small class="wx20">${season()} · ${S().weather}</small>`)};window.render=render;

const css=document.createElement('style');css.textContent=`
#fx20{position:absolute;pointer-events:none;z-index:2}
.gal20{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}.gal20 figure{margin:0;text-align:center}.gal20 figcaption{font-size:12px;color:#ffda95}.gal20 small{display:block;color:#aab;font-size:11px}
.time20{max-height:340px;overflow:auto}.time20 p{margin:3px 0;font-size:13px}.time20 b{color:#ffda95;margin-right:6px}
.wx20{display:block;font-size:11px;color:#bcd}
`;document.head.append(css);
S();kick();
})();
