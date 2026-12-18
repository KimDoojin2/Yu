// V16.0 — 군사 및 전쟁 시스템
// 군단 편성 · 전투 전술 · 병종 상성 · 사기 연승 · 부상병 치료 · 포로 · 공성 장비 · 보급 고립 · 전투 연출 · 점령 정책 · 병종 진화
(() => {
'use strict';
const SLOTS=['전위','중앙','후위','좌익','우익'];
const FIT={ // 병종별 배치 적합도
 보병:{전위:1,중앙:.9,후위:.3,좌익:.5,우익:.5},
 창병:{전위:1,중앙:.8,후위:.3,좌익:.6,우익:.6},
 궁병:{전위:.2,중앙:.6,후위:1,좌익:.4,우익:.4},
 기병:{전위:.5,중앙:.4,후위:.2,좌익:1,우익:1},
 공성병:{전위:.1,중앙:.4,후위:1,좌익:.2,우익:.2},
 마법병:{전위:.2,중앙:.8,후위:1,좌익:.4,우익:.4}
};
const AUTO={보병:'전위',창병:'전위',궁병:'후위',기병:'좌익',공성병:'후위',마법병:'중앙'};
const TACTICS={
 자동:'기존 태세 유지',
 돌격:'공격 +20% · 아군 손실 +25%',
 방어:'공격 −10% · 아군 손실 −30%',
 포위:'좌·우익 기병 + 수적 우위 시 공격 +25% (조건 미달 −10%)',
 매복:'숲·구릉·산지 공격 +30% (평지 −10%)',
 후퇴:'공격 −15% · 패배 시 손실 절반'
};
// 병종 진화 (1~5티어)
const TREE={
 보병:['민병대','검병','중검병','근위검병','황실근위대'],
 창병:['징집창병','창병','장창병','중장창병','제국창병'],
 궁병:['사냥꾼','궁병','장궁병','석궁병','머스킷병'],
 기병:['정찰기병','경기병','중기병','기사','황실기사'],
 공성병:['공병','충차','투석기','대형투석기','공성포'],
 마법병:['견습마법사','마법병','전투마법사','대마법사','현자'],
 해병:['수병','해병','상륙병','정예해병','황실해병'],
 전투함:['정찰선','갤리선','전투선','대형범선','전열함'],
 수송함:['나룻배','수송선','대형 수송선','호송선','제국 수송함'],
 무역함:['상선','코그 상선','카라크','갤리온','동인도 상선']
};
const tierName=(b,t)=>{const l=TREE[b];return l?l[Math.max(0,Math.min(4,(t||1)-1))]:b+' T'+t};
window.tierName16=tierName;

function st(){return extra.v16=extra.v16||{pow:[],fx:[]}}
function slotOf(a,b){a.form16=a.form16||{};return a.form16[b]||AUTO[b]||'중앙'}
function formation(a){
 const parts=composition(a),total=parts.reduce((s,u)=>s+u.n,0)||1;
 let fit=0;for(const u of parts)fit+=(FIT[u.branch]?.[slotOf(a,u.branch)]??.6)*u.n;
 fit/=total;
 const wings=parts.filter(u=>u.branch==='기병'&&['좌익','우익'].includes(slotOf(a,u.branch))).length;
 return {mult:.85+.3*fit,fit,wings};
}
window.formation16=formation;
function rough(r){return ['숲','구릉','산지'].includes(r.terrain)}
function tacticMult(a,r,v){
 const t=a.tac16||'자동',f=formation(a);
 if(t==='돌격')return 1.2;if(t==='방어')return .9;if(t==='후퇴')return .85;
 if(t==='매복')return rough(r)?1.3:.9;
 if(t==='포위')return (f.wings>0&&a.n>=Math.max(1,r.guard)*1.5)?1.25:.9;
 return 1;
}
function engines(a){return a.engines16=a.engines16||{탑:0,투석기:0}}

// ---- 전투력 보정 ----
const baseBattle=battle14;
battle14=function(a,r,sea){
 const v=baseBattle(a,r,sea);
 if(sea||!a)return v;
 const f=formation(a);
 v.attack*=f.mult*tacticMult(a,r,v)*(1+Math.min(5,a.streak16||0)*.03);
 const w=wall14(r);
 if(w>0){const e=engines(a);v.defense=Math.max(0,v.defense-Math.min(w,60*e.투석기));v.defense*=Math.max(.7,1-.1*e.탑)}
 if(a.iso16)v.attack*=.8;
 return v;
};
window.battle14=battle14;
const baseLoss=loss85;
loss85=function(a,x){
 baseLoss(a,x);
 const t=a.tac16;
 if(t==='돌격')x.loss=Math.round(x.loss*1.25);
 if(t==='방어')x.loss=Math.round(x.loss*.7);
 if(t==='후퇴'&&!x.ok)x.loss=Math.round(x.loss*.5);
 x.loss=Math.min(x.loss,Math.max(0,a.n-1));
 return x;
};
window.loss85=loss85;

// ---- 전투 결과: 사기·포로·연출·점령 정책 ----
const baseResolve=resolve7;
resolve7=function(a,r,sea){
 const owner=r.owner,guard=r.guard,n0=a.n,isPlayer=armies.includes(a)||fleets.includes(a);
 const ok=baseResolve(a,r,sea);
 if(!isPlayer||owner<0)return ok;
 const s=st();
 if(ok){a.streak16=(a.streak16||0)+1;a.morale=Math.min(100,(a.morale??100)+5)}
 else{a.streak16=0;a.morale=Math.max(20,(a.morale??100)-12)}
 if(ok&&!sea&&guard>0&&owner<60){
  const n=Math.max(1,Math.floor(guard*.25));
  s.seq=(s.seq||0)+1;s.pow.push({id:s.seq,from:owner,n,turn,place:territoryName(r)});
  log(territoryName(r)+' · 포로 '+n+'명 확보');
 }
 if(ok&&!sea)r.policy16=r.policy16||'미정';
 queueFx({name:a.name,place:territoryName(r),ours:n0,theirs:guard,lost:n0-a.n,ok,sea});
 if(ok&&engines(a).탑)engines(a).탑=Math.max(0,engines(a).탑-1); // 공성탑은 소모
 return ok;
};
window.resolve7=resolve7;

// ---- 전투 연출 ----
const fxQ=[];let fxBusy=false;
function queueFx(b){if(document.body.classList.contains('fast15'))return;fxQ.push(b);if(!fxBusy)playFx()}
function playFx(){
 const b=fxQ.shift();if(!b){fxBusy=false;return}fxBusy=true;
 let el=document.getElementById('fx16');
 if(!el){el=document.createElement('div');el.id='fx16';document.body.append(el);el.onclick=()=>{el.hidden=true}}
 const ours=Math.max(1,b.ours),them=Math.max(1,b.theirs),tot=ours+them;
 el.hidden=false;
 el.innerHTML=`<div class="fx16card"><b>${esc(b.place)}${b.sea?' 해전':' 전투'}</b>
 <div class="fx16field"><div class="fx16side us" style="--w:${Math.max(18,ours/tot*100)}%"><span>${esc(b.name)}<br>${b.ours.toLocaleString('ko-KR')}</span></div><div class="fx16clash"></div><div class="fx16side them" style="--w:${Math.max(18,them/tot*100)}%"><span>수비대<br>${b.theirs.toLocaleString('ko-KR')}</span></div></div>
 <p class="fx16res ${b.ok?'win':'lose'}">${b.ok?'승리':'패배'} · 아군 손실 ${b.lost.toLocaleString('ko-KR')}</p></div>`;
 setTimeout(()=>{el.hidden=true;setTimeout(playFx,150)},2100);
}

// ---- 턴 처리: 보급 고립 · 점령 정책 ----
function isolated(a){
 const r=regions[a.loc];if(!r||r.owner===player)return false;
 const ally=i=>i===player||nations[i]?.status==='동맹';
 if(ally(r.owner))return false;
 return !neighbors()[r.id].some(j=>ally(regions[j].owner));
}
const baseNext=next;
next=function(){
 const before=turn;
 baseNext.apply(this,arguments);
 if(turn<=before||player<0)return;
 for(const a of armies){
  a.iso16=a.dest==null&&a.n>0&&isolated(a);
  if(a.iso16){const lost=Math.max(1,Math.ceil(a.n*.05));casualties(a,lost);a.morale=Math.max(20,(a.morale??100)-8);log(a.name+' · 보급로 차단 · 고립 손실 '+lost)}
 }
 for(const r of regions){
  if(r.owner!==player||!r.policy16)continue;
  if(r.policy16==='보호'){r.pop=Math.floor(r.pop*1.01);if(r.civic14)r.civic14.loyal=Math.min(100,(r.civic14.loyal||50)+2)}
  if(r.policy16==='자치령'){r.guard=Math.min(400,(r.guard||0)+5);gold-=Math.floor(r.pop*tax/200);if(r.civic14)r.civic14.loyal=Math.max(70,r.civic14.loyal||0)}
 }
 gold=Math.max(0,gold);
 render();
};
window.next=next;

// ---- 명령 ----
const army=i=>armies[i];
window.setSlot16=(i,b,v)=>{const a=army(i);if(!a)return;a.form16=a.form16||{};a.form16[b]=v;render()};
window.setTac16=(i,v)=>{const a=army(i);if(!a)return;a.tac16=v;
 if(v==='돌격'||v==='방어')a.stance=v;else if(v==='자동')a.stance='균형';
 if(v==='매복')a.manoeuvre85='매복';else if(a.manoeuvre85==='매복')a.manoeuvre85='정규전';
 render()};
window.engine16=(i,k)=>{const a=army(i);if(!a)return;const r=regions[a.loc];
 if(r.owner!==player||!r.city)return alert('자국 도시에 주둔한 부대만 공성 장비를 제작할 수 있습니다.');
 const cost=k==='탑'?[400,0,300,0]:[300,0,200,100];
 if(engines(a)[k]>=3)return alert('부대당 최대 3기');
 if(spend(...cost)){engines(a)[k]++;log(a.name+' · '+(k==='탑'?'공성탑':'투석기')+' 제작');render()}};
window.heal16=i=>{const a=army(i);if(!a||!a.injured85)return;const r=regions[a.loc];
 if(r.owner!==player)return alert('자국 영지에서만 치료할 수 있습니다.');
 const n=a.injured85,cost=n*2;if(!spend(cost))return;
 const p=composition(a)[0]||{branch:'보병',t:1,n:0};p.n+=n;a.n+=n;a.injured85=0;log(a.name+' · 부상병 '+n+'명 복귀');render()};
window.upgrade16=(i,j)=>{const a=army(i),p=a&&composition(a)[j];if(!p)return;
 const r=regions[a.loc];if(r.owner!==player||!r.city)return alert('자국 도시에서만 승급할 수 있습니다.');
 if(p.t>=5)return alert('최고 티어입니다.');
 const need=p.t-1;if((extra.tech.군사||0)<need)return alert('군사 연구 '+need+'단계 필요');
 if(!spend(p.n*p.t*4,0,0,p.n*p.t)){return}
 p.t++;a.t=Math.max(...composition(a).map(u=>u.t));log(a.name+' · '+tierName(p.branch,p.t-1)+' → '+tierName(p.branch,p.t));render()};
window.pow16=(id,act)=>{const s=st(),k=s.pow.findIndex(p=>p.id===id);if(k<0)return;const p=s.pow[k],n=nations[p.from];
 if(act==='석방'){if(n)n.rel=(n.rel||0)+Math.min(30,Math.ceil(p.n/10));log(p.n+'명 포로 석방 · '+(n?.name||''))}
 if(act==='몸값'){const npc=extra.npc?.[p.from],ask=p.n*4;
  if(n?.status==='전쟁')return alert('전쟁 중인 국가는 몸값 협상에 응하지 않습니다. 강화 후 시도하세요.');
  const pay=Math.min(ask,npc?.gold??ask);if(pay<=0)return alert('상대국 국고가 비었습니다.');
  if(npc)npc.gold-=pay;gold+=pay;log((n?.name||'')+' · 포로 몸값 '+pay+' 금')}
 if(act==='편입'){const r=regions.find(q=>q.owner===player&&q.city);if(!r)return;
  armies.push({name:'포로 편입대',loc:r.id,n:p.n,t:1,branch:'보병',parts:[{branch:'보병',t:1,n:p.n}],dest:null,eta:0,morale:55,training:0,stance:'균형',supply85:100,fatigue85:0,commander:'무명 지휘관'});
  log('포로 '+p.n+'명 편입 · '+territoryName(r))}
 s.pow.splice(k,1);render()};
window.policy16=(id,v)=>{const r=regions[id];if(!r||r.owner!==player)return;
 if(v==='약탈'&&r.policy16!=='약탈'){const g=Math.floor(r.pop*.4);gold+=g;r.pop=Math.floor(r.pop*.7);if(r.civic14)r.civic14.loyal=Math.max(0,(r.civic14.loyal||50)-30);log(territoryName(r)+' · 약탈 · 금 +'+g)}
 r.policy16=v;render()};

// ---- 패널 ----
function armyCard(a,i){
 const f=formation(a),e=engines(a),parts=composition(a);
 const opts=(sel,list)=>list.map(v=>`<option ${v===sel?'selected':''}>${v}</option>`).join('');
 return `<article class="war16"><header><b>${esc(a.name)}</b><small>${esc(territoryName(regions[a.loc]))} · ${a.n.toLocaleString('ko-KR')}명 · 사기 ${a.morale??100}${a.streak16?' · '+a.streak16+'연승':''}${a.iso16?' · <em class="bad16">고립</em>':''}</small></header>
 <div class="row16"><label>전술 <select onchange="setTac16(${i},this.value)">${opts(a.tac16||'자동',Object.keys(TACTICS))}</select></label><small>${TACTICS[a.tac16||'자동']}</small></div>
 <table class="t16"><tr><th>병종</th><th>배치</th><th>병력</th><th></th></tr>${parts.map((p,j)=>`<tr><td>${tierName(p.branch,p.t)}<small> T${p.t}</small></td><td><select onchange="setSlot16(${i},'${p.branch}',this.value)">${opts(slotOf(a,p.branch),SLOTS)}</select></td><td>${p.n}</td><td>${p.t<5?`<button onclick="upgrade16(${i},${j})" title="금 ${p.n*p.t*4} · 철 ${p.n*p.t}">승급</button>`:''}</td></tr>`).join('')}</table>
 <div class="row16"><span>편성 효율 <b>${Math.round(f.mult*100)}%</b></span><span>공성탑 ${e.탑} · 투석기 ${e.투석기}</span></div>
 <div class="row16 btn16"><button onclick="engine16(${i},'탑')">공성탑 제작</button><button onclick="engine16(${i},'투석기')">투석기 제작</button>${a.injured85?`<button onclick="heal16(${i})">부상병 ${a.injured85} 치료 (${a.injured85*2} 금)</button>`:''}</div></article>`;
}
function panel(){
 if(player<0)return '<p>건국 후 이용할 수 있습니다.</p>';
 const s=st();
 const list=armies.map((a,i)=>[a,i]).filter(([a])=>a.n>0);
 const occ=regions.filter(r=>r.owner===player&&r.policy16);
 return `<h3>군단 편성 · 전술</h3>${list.length?list.map(([a,i])=>armyCard(a,i)).join(''):'<p>보유 군단이 없습니다. 육군 탭에서 모집하세요.</p>'}
 <h3>포로 (${s.pow.reduce((v,p)=>v+p.n,0)}명)</h3>${s.pow.length?s.pow.map(p=>`<article class="war16"><b>${esc(nations[p.from]?.name||'?')} 포로 ${p.n}명</b><small> · ${esc(p.place)} · ${p.turn}턴</small><div class="btn16"><button onclick="pow16(${p.id},'석방')">석방 (관계↑)</button><button onclick="pow16(${p.id},'몸값')">몸값 ${p.n*4} 금</button><button onclick="pow16(${p.id},'편입')">병력 편입</button></div></article>`).join(''):'<p>포로가 없습니다.</p>'}
 <h3>점령지 정책</h3>${occ.length?`<table class="t16">${occ.map(r=>`<tr><td>${esc(territoryName(r))}</td><td><select onchange="policy16(${r.id},this.value)">${['미정','직할','보호','약탈','자치령'].map(v=>`<option ${v===r.policy16?'selected':''}>${v}</option>`).join('')}</select></td></tr>`).join('')}</table><small>약탈: 즉시 금(인구 40%) · 인구 −30% · 충성 급락 / 보호: 인구·충성 증가 / 직할: 기본 / 자치령: 세수 절반 · 수비대 자동 · 반란 없음</small>`:'<p>점령한 영지가 없습니다.</p>'}
 <h3>병종 진화표</h3><table class="t16 tree16"><tr><th>계열</th>${[1,2,3,4,5].map(t=>`<th>${t}티어</th>`).join('')}</tr>${['보병','창병','궁병','기병','공성병','해병','전투함'].map(b=>`<tr><td>${b==='보병'?'검병':b==='전투함'?'해군':b}</td>${TREE[b].map(n=>`<td>${n}</td>`).join('')}</tr>`).join('')}</table>
 <small>승급: 자국 도시 · 군사 연구 (현재 티어−1) 단계 필요</small>`;
}
const baseRender=render;
render=function(){baseRender.apply(this,arguments);if(tab==='전쟁술'){$('commandTitle').textContent='전쟁술 · 군단 사령부';$('panel').innerHTML=panel()}};
window.render=render;

const css=document.createElement('style');css.textContent=`
.war16{border:1px solid #74664d;background:#17242c;padding:10px;margin:8px 0;font-size:13px}
.war16 header{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:baseline}.war16 header b{color:#ffda95}
.row16{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:6px 0}.row16 small{color:#aab}
.btn16{display:flex;flex-wrap:wrap;gap:5px}.btn16 button{flex:1 1 auto;min-height:40px}
.t16{width:100%;border-collapse:collapse;font-size:12px}.t16 td,.t16 th{padding:4px;border-bottom:1px solid #ffffff18;text-align:left}
.t16 select{max-width:100%;min-height:34px}.tree16 td,.tree16 th{font-size:11px}
.bad16{color:#ff9a8a;font-style:normal}
#fx16{position:fixed;inset:0;z-index:40;display:grid;place-items:center;background:#0008;pointer-events:auto}
#fx16[hidden]{display:none}
.fx16card{width:min(440px,92vw);background:#121d25;border:2px solid #c9a364;padding:14px;text-align:center;color:#f3e4c2}
.fx16card b{font-size:16px;color:#ffda95}
.fx16field{display:flex;align-items:stretch;height:70px;margin:12px 0;position:relative;overflow:hidden}
.fx16side{width:var(--w);display:grid;place-items:center;font-size:12px;color:#fff;animation:push16 1.2s ease-in forwards}
.fx16side.us{background:repeating-linear-gradient(90deg,#3b6fa8 0 6px,#2a5182 6px 9px);transform-origin:left}
.fx16side.them{background:repeating-linear-gradient(90deg,#a8423b 0 6px,#7f2b26 6px 9px);margin-left:auto;transform-origin:right}
.fx16clash{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px;border-radius:50%;background:radial-gradient(#fff6c8,#ffb54a 40%,transparent 70%);animation:boom16 1.2s ease-out .7s both}
@keyframes push16{0%{transform:scaleX(.55)}70%{transform:scaleX(1)}100%{transform:scaleX(1)}}
@keyframes boom16{0%{transform:scale(0);opacity:0}40%{transform:scale(1.4);opacity:1}100%{transform:scale(2.2);opacity:0}}
.fx16res{font-size:17px;margin:4px 0 0;animation:in15 .3s ease-out 1.1s both}.fx16res.win{color:#9fe3b8}.fx16res.lose{color:#ff9c8f}
`;document.head.append(css);
})();
