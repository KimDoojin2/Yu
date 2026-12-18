// V18.0 — 국가 경영 및 경제
(() => {
'use strict';
const RANKS=[['백작령','백작',0],['공국','공작',5],['왕국','국왕',15],['제국','황제',40]];
const CLASSES=['농민','상인','귀족','성직자'];
const FACTIONS={왕당파:'귀족',귀족파:'귀족',상인파:'상인',성직파:'성직자'};
const GOODS=['철강','목재 부품','밀가루','가공 가죽','군마','화약'];
const RAW={철광석:'철',목재:'목재',곡물:'식량',가죽:'가죽',말:'말','유황·초석':'유황'};
const PLANTS={
 제철소:{cost:[1500,0,400,200],raw:'철',in:40,out:'철강',n:20,need:r=>r.res==='철'||r.terrain==='산지'},
 제재소:{cost:[800,0,200,50],raw:'목재',in:40,out:'목재 부품',n:20,need:r=>r.res==='목재'||r.terrain==='숲'},
 제분소:{cost:[700,0,200,0],raw:'식량',in:60,out:'밀가루',n:30,need:r=>r.res==='곡물'||r.terrain==='평야'},
 '무두질 공방':{cost:[700,0,150,0],raw:'가죽',in:20,out:'가공 가죽',n:15,need:()=>true},
 '군마 목장':{cost:[1200,200,200,0],raw:'말',in:0,out:'군마',n:8,need:r=>['평야','구릉'].includes(r.terrain)},
 '화약 공방':{cost:[2500,0,200,300],raw:'유황',in:20,out:'화약',n:10,need:r=>r.terrain==='산지'||r.res==='은'}
};
const BASEPRICE={식량:1,목재:2,철:3,석재:2,철강:9,'목재 부품':6,밀가루:3,'가공 가죽':7,군마:40,화약:25};

function S(){
 const s=extra.v18=extra.v18||{};
 s.sat=s.sat||{농민:60,상인:60,귀족:60,성직자:60};
 s.fac=s.fac||{왕당파:40,귀족파:25,상인파:20,성직파:15};
 s.pol=s.pol||{levy:'보통',trade:'자유',faith:'관용'};
 s.goods=s.goods||Object.fromEntries([...GOODS,'가죽','유황','말'].map(k=>[k,0]));
 s.price=s.price||{...BASEPRICE};
 s.gov=s.gov||{};s.plague=s.plague||null;s.events=s.events||[];
 return s;
}
function own(){return regions.filter(r=>r.owner===player)}
function rankOf(){const s=S(),n=own().length;let i=0;RANKS.forEach((x,j)=>{if(n>=x[2])i=j});if(i===3&&!s.empire)i=2;return i}
window.rank18=()=>RANKS[rankOf()];
function myRace(){return nations[player]?.race??0}
function unrest(r){
 const s=S();let u=0;
 if(r.race18!=null&&r.race18!==myRace())u+=s.pol.faith==='탄압'?10:s.pol.faith==='동화'?18:12;
 if(r.faith18!=null&&r.faith18!==myRace())u+=s.pol.faith==='관용'?4:s.pol.faith==='동화'?8:14;
 u+=Math.max(0,50-s.sat.농민)/4+Math.max(0,tax-15)*1.2;
 if(s.gov[r.k]!=null)u-=10;
 if(r.policy16==='자치령')u-=15;
 return Math.max(0,Math.round(u));
}
window.unrest18=unrest;
function roadNet(){
 const cap=expansionState().capital,seen=new Set([cap]),q=[cap];
 while(q.length){const id=q.shift();for(const j of neighbors()[id])if(!seen.has(j)&&regions[j].owner===player&&(regions[j].road18||regions[id].road18&&regions[j].road18))if(regions[j].road18){seen.add(j);q.push(j)}}
 return seen;
}
window.roadNet18=roadNet;
function log18(t){const s=S();s.events.unshift(turn+'턴 · '+t);s.events.length=Math.min(30,s.events.length);log(t)}

// 점령 시 원래 종족·종교 기록
const baseResolve=resolve7;
resolve7=function(a,r,sea){const o=r.owner;const ok=baseResolve(a,r,sea);if(ok&&o>=0&&o<nations.length){r.race18=r.race18??nations[o].race;r.faith18=r.faith18??(nations[o].faith?.race??nations[o].race)}return ok};
window.resolve7=resolve7;

// 업그레이드 시 군수품 요구
if(window.upgrade16){const base=window.upgrade16;window.upgrade16=(i,j)=>{const a=armies[i],p=a&&composition(a)[j];if(!p)return;const s=S();
 let need=null;if(p.branch==='기병')need=['군마',Math.ceil(p.n/10)];if((p.branch==='궁병'||p.branch==='공성병')&&p.t===4)need=['화약',Math.ceil(p.n/5)];
 if(need&&s.goods[need[0]]<need[1])return alert(need[0]+' '+need[1]+' 필요 (보유 '+s.goods[need[0]]+')');
 const t0=p.t;base(i,j);if(need&&p.t>t0){s.goods[need[0]]-=need[1]}}}

// ---- 턴 처리 ----
const baseNext=next;
next=function(){
 const before=turn;baseNext.apply(this,arguments);
 if(turn<=before||player<0)return;
 const s=S(),mine=own(),net=roadNet();
 // 원자재 채취
 for(const r of mine){
  if(r.res==='곡물'||r.terrain==='평야')s.goods.가죽+=2;
  if(['평야','구릉'].includes(r.terrain))s.goods.말+=1;
  if(r.terrain==='산지')s.goods.유황+=2;
 }
 // 가공 생산
 for(const r of mine)for(const k of r.ind18||[]){
  const P=PLANTS[k];let stock={철:()=>iron,목재:()=>wood,식량:()=>food,가죽:()=>s.goods.가죽,말:()=>s.goods.말,유황:()=>s.goods.유황}[P.raw]();
  if(stock<P.in)continue;
  if(P.raw==='철')iron-=P.in;else if(P.raw==='목재')wood-=P.in;else if(P.raw==='식량')food-=P.in;else s.goods[P.raw]-=P.in;
  s.goods[P.out]+=P.n*(net.has(r.id)?1.2:1)|0;
 }
 // 밀가루 → 식량 보정
 if(s.goods.밀가루>0){const use=Math.min(s.goods.밀가루,50);s.goods.밀가루-=use;food+=use*3}
 // 도로망 수입
 const roadGold=[...net].filter(id=>regions[id].owner===player).reduce((v,id)=>v+Math.floor(regions[id].pop*tax/100*.05),0);gold+=roadGold;
 // 정책 효과
 const levyRate={낮음:0,보통:.002,높음:.006}[s.pol.levy];
 for(const r of mine){r.pop=Math.max(50,Math.floor(r.pop*(1-levyRate)))}
 if(s.pol.trade==='보호')gold+=Math.floor(routes.length*20);if(s.pol.trade==='금지')gold-=routes.length*90;
 // 계층 만족도
 const sat=s.sat,mv=(k,d)=>sat[k]=Math.max(0,Math.min(100,sat[k]+d));
 mv('농민',(tax<=10?2:tax<=15?0:-3)+(s.pol.levy==='높음'?-3:s.pol.levy==='낮음'?1:0)+(food<500?-4:0));
 mv('상인',(s.pol.trade==='자유'?2:s.pol.trade==='보호'?0:-4)+(net.size>5?1:0)-(tax>18?2:0));
 mv('귀족',(s.pol.levy==='높음'?2:0)+(extra.houses?.reduce((v,h)=>v+h.loyal,0)/(extra.houses?.length||1)>50?1:-1));
 mv('성직자',(s.pol.faith==='관용'?-1:s.pol.faith==='탄압'?2:1)+(extra.prestige>500?1:0));
 for(const k of CLASSES)sat[k]+=(60-sat[k])*.05;
 if(sat.농민<35)food=Math.floor(food*.95);if(sat.상인<35)gold=Math.floor(gold*.97);
 if(sat.귀족<30&&extra.houses)extra.houses.forEach(h=>h.loyal=Math.max(0,h.loyal-2));
 // 정치 세력
 const f=s.fac;f.왕당파+=(sat.귀족>55?1:0)+(extra.prestige>300?1:-1);f.귀족파+=sat.귀족<45?2:-1;f.상인파+=sat.상인>55?1:sat.상인<40?2:-1;f.성직파+=sat.성직자<45?2:0;
 const tot=Object.values(f).reduce((a,b)=>a+Math.max(1,b),0);for(const k in f)f[k]=Math.max(3,Math.round(Math.max(1,f[k])/tot*100));
 // 총독 자동 관리
 for(const [k,id] of Object.entries(s.gov)){
  const h=people80().team[id];if(!h||h.dead){delete s.gov[k];continue}
  const list=mine.filter(r=>r.k===+k);for(const r of list)r.pop=Math.floor(r.pop*(1+h.rule/20000));
  if(s.auto18?.[k]&&gold>3000){const w=list.sort((a,b)=>(a.guard||0)-(b.guard||0))[0];if(w){gold-=100;w.guard=(w.guard||0)+20}}
 }
 // 시세 변동
 for(const k in s.price){const b=BASEPRICE[k];s.price[k]=Math.max(b*.4,Math.min(b*2.5,+(s.price[k]*(1+(rnd()-.5)*.16)+(b-s.price[k])*.08).toFixed(2)))}
 // 재해
 if(!s.plague&&rnd()<.03){s.plague={k:Math.floor(rnd()*4),until:turn+4};log18('전염병 발생 · '+lands[s.plague.k]+' 대륙')}
 if(s.plague){for(const r of mine.filter(r=>r.k===s.plague.k))r.pop=Math.floor(r.pop*(sat.성직자>55?.985:.97));if(turn>=s.plague.until){log18('전염병 종식');s.plague=null}}
 if(food<=0||rnd()<.02){const lost=mine.reduce((v,r)=>{const d=Math.floor(r.pop*.03);r.pop-=d;return v+d},0);mv('농민',-8);log18('기근 · 인구 −'+lost)}
 if(rnd()<.025&&mine.length){const r=mine[Math.floor(rnd()*mine.length)];const kind=rnd()<.5?'지진':'홍수';r.guard=Math.floor((r.guard||0)*.6);r.pop=Math.floor(r.pop*.93);log18(kind+' 피해 · '+territoryName(r))}
 // 반란
 for(const r of mine){const u=unrest(r);r.unrest18=u;if(u>=35&&r.id!==expansionState().capital&&rnd()<(u-30)/200){r.owner=-1;r.guard=Math.max(80,Math.floor(r.pop*.03));log18('반란 · '+territoryName(r)+' 이탈 (불안 '+u+')')}}
 gold=Math.max(0,Math.floor(gold));food=Math.max(0,Math.floor(food));
 render();
};
window.next=next;

// ---- 명령 ----
window.pol18=(k,v)=>{S().pol[k]=v;render()};
window.crown18=()=>{const s=S();if(own().length<40)return alert('영지 40개 이상 필요 (현재 '+own().length+')');if(s.empire)return;if(!spend(10000,0,0,0))return;s.empire=true;extra.prestige=(extra.prestige||0)+500;
 const n=nations[player];n.name=n.name.replace(/( 왕국| 공국| 연맹| 자유국)$/,'')+' 제국';log18(n.name+' 선포 · 황제 즉위');render()};
window.gov18=(k,id)=>{const s=S();if(id===''){delete s.gov[k]}else s.gov[k]=+id;render()};
window.auto18=(k,v)=>{const s=S();s.auto18=s.auto18||{};s.auto18[k]=v;render()};
window.plant18=k=>{const r=regions[sel],P=PLANTS[k];if(r.owner!==player||!r.city)return alert('자국 도시를 선택하세요.');
 if(!P.need(r))return alert(k+' 입지 조건이 맞지 않습니다.');r.ind18=r.ind18||[];if(r.ind18.includes(k))return alert('이미 있습니다.');if(r.ind18.length>=2)return alert('도시당 가공 시설 2개');
 if(spend(...P.cost)){r.ind18.push(k);log(territoryName(r)+' · '+k+' 건설');render()}};
window.road18=()=>{const r=regions[sel];if(r.owner!==player)return alert('자국 영지를 선택하세요.');if(r.road18)return alert('이미 도로가 있습니다.');
 const st=extra.stone||0;if(st<60)return alert('석재 60 필요');if(!spend(150,0,40))return;extra.stone=st-60;r.road18=true;log(territoryName(r)+' · 도로 개통');render()};
window.trade18=(k,d)=>{const s=S(),p=s.price[k],lot=k==='군마'||k==='화약'?5:50,val=Math.round(p*lot);
 const get=()=>({식량:food,목재:wood,철:iron,석재:extra.stone}[k]??s.goods[k]),put=v=>{if(k==='식량')food+=v;else if(k==='목재')wood+=v;else if(k==='철')iron+=v;else if(k==='석재')extra.stone+=v;else s.goods[k]+=v};
 if(d>0){if(!spend(val))return;put(lot);s.price[k]=+(p*1.03).toFixed(2)}else{if(get()<lot)return alert('재고 부족');put(-lot);gold+=Math.round(val*.9);s.price[k]=+(p*.97).toFixed(2)}render()};
window.equip18=(i,k)=>{const a=armies[i],s=S();if(!a)return;const need=Math.max(1,Math.ceil(a.n/10));
 if(k==='무기'){if(s.goods.철강<need)return alert('철강 '+need+' 필요');if((a.weapon85||0)>=5)return;s.goods.철강-=need;a.weapon85=(a.weapon85||0)+1}
 else{if(s.goods['가공 가죽']<need)return alert('가공 가죽 '+need+' 필요');if((a.armour85||0)>=5)return;s.goods['가공 가죽']-=need;a.armour85=(a.armour85||0)+1}
 log(a.name+' · '+k+' 보급');render()};

// ---- 패널 ----
const bar=(v,c='#d9ad62')=>`<div class="bar18"><i style="width:${Math.max(0,Math.min(100,v))}%;background:${c}"></i></div>`;
function panel(){
 if(player<0)return '<p>건국 후 이용할 수 있습니다.</p>';
 const s=S(),ri=rankOf(),R=RANKS[ri],n=own().length,net=roadNet();
 const hot=own().map(r=>[r,unrest(r)]).filter(x=>x[1]>=15).sort((a,b)=>b[1]-a[1]).slice(0,6);
 const team=people80().team.filter(h=>!h.dead&&!h.captive);
 const seg=(k,list)=>`<div class="seg18">${list.map(v=>`<button aria-pressed="${s.pol[k]===v}" onclick="pol18('${k}','${v}')">${v}</button>`).join('')}</div>`;
 const selR=regions[sel];
 return `<article class="e18"><b>${esc(nations[player].name)}</b> · ${R[0]} · 군주 칭호 <b>${R[1]}</b><small>영지 ${n}개 · 다음 단계 ${RANKS[ri+1]?RANKS[ri+1][0]+' ('+RANKS[ri+1][2]+'개)':'최고'}</small>
 ${ri===2&&n>=40&&!s.empire?'<button onclick="crown18()">제국 선포 (10,000 금)</button>':''}${ri<2?'':''}</article>
 <h3>계층 만족도</h3><article class="e18">${CLASSES.map(k=>`<div class="row18"><span>${k}</span>${bar(s.sat[k],s.sat[k]<35?'#c9473b':'#d9ad62')}<b>${Math.round(s.sat[k])}</b></div>`).join('')}<small>농민↓ 식량 감소 · 상인↓ 세수 감소 · 귀족↓ 가문 충성 하락 · 성직자↓ 전염병 피해 증가</small></article>
 <h3>정치 세력</h3><article class="e18">${Object.entries(s.fac).map(([k,v])=>`<div class="row18"><span>${k}</span>${bar(v,'#7aa3c9')}<b>${v}%</b></div>`).join('')}</article>
 <h3>국가 정책</h3><article class="e18"><label>세율 ${tax}% <input type="range" min="0" max="30" value="${tax}" oninput="tax=+this.value;this.previousSibling.textContent='세율 '+tax+'% '" onchange="render()"></label>
 <label>징병</label>${seg('levy',['낮음','보통','높음'])}<label>무역</label>${seg('trade',['자유','보호','금지'])}<label>종족·종교</label>${seg('faith',['관용','동화','탄압'])}</article>
 <h3>불안 지역</h3><article class="e18">${hot.length?`<table class="t16">${hot.map(([r,u])=>`<tr><td>${esc(territoryName(r))}</td><td>${r.race18!=null&&r.race18!==myRace()?esc(races[r.race18]):''}</td><td class="${u>=35?'bad16':''}">불안 ${u}</td></tr>`).join('')}</table>`:'<p>안정적입니다.</p>'}<small>불안 35 이상: 반란 위험</small></article>
 <h3>지방 총독</h3><article class="e18">${lands.map((l,k)=>{const cnt=own().filter(r=>r.k===k).length;return cnt?`<div class="row18"><span>${l} (${cnt})</span><select onchange="gov18(${k},this.value)"><option value="">없음</option>${team.map(h=>`<option value="${h.id}" ${s.gov[k]===h.id?'selected':''}>${esc(h.name)} 정치 ${h.rule}</option>`).join('')}</select><label class="chk18"><input type="checkbox" ${s.auto18?.[k]?'checked':''} onchange="auto18(${k},this.checked)">자동</label></div>`:''}).join('')}<small>총독: 인구 성장·불안 −10 · 자동: 금 3,000 이상일 때 약한 영지 수비 보강</small></article>
 <h3>도로·물류망</h3><article class="e18"><p>수도 연결 영지 ${net.size}곳 · 연결 영지 세수 +5% · 가공 생산 +20%</p><button onclick="road18()">선택 영지 도로 개통 (금 150 · 목재 40 · 석재 60)</button><small>선택: ${esc(territoryName(selR))} ${selR.road18?'· 도로 있음':''}</small></article>
 <h3>생산 시설</h3><article class="e18"><table class="t16"><tr><th>시설</th><th>원료→생산</th><th></th></tr>${Object.entries(PLANTS).map(([k,P])=>`<tr><td>${k}</td><td>${P.raw} ${P.in}→${P.out} ${P.n}</td><td><button onclick="plant18('${k}')" title="금 ${P.cost[0]}">건설</button></td></tr>`).join('')}</table>
 <small>선택 도시: ${esc(territoryName(selR))} · ${(selR.ind18||[]).join(', ')||'시설 없음'}</small>
 <p>${Object.entries(s.goods).map(([k,v])=>`${k} <b>${v}</b>`).join(' · ')}</p></article>
 <h3>시장 시세</h3><article class="e18"><table class="t16"><tr><th>품목</th><th>시세</th><th></th></tr>${Object.keys(BASEPRICE).map(k=>{const p=s.price[k],b=BASEPRICE[k],lot=k==='군마'||k==='화약'?5:50;return `<tr><td>${k}</td><td class="${p>b?'up18':'down18'}">${p.toFixed(1)} ${p>b?'▲':'▼'}</td><td><button onclick="trade18('${k}',1)">구매 ${lot}</button><button onclick="trade18('${k}',-1)">판매</button></td></tr>`}).join('')}</table></article>
 <h3>군수 보급</h3><article class="e18">${armies.filter(a=>a.n>0).map(a=>{const i=armies.indexOf(a);return `<div class="row18"><span>${esc(a.name)} 무기 ${Math.floor(a.weapon85||0)} · 방어구 ${Math.floor(a.armour85||0)}</span><button onclick="equip18(${i},'무기')">철강 무장</button><button onclick="equip18(${i},'방어구')">가죽 갑옷</button></div>`}).join('')||'<p>군단 없음</p>'}<small>기병 승급: 군마 · 머스킷병·공성포 승급: 화약 필요</small></article>
 <h3>재해·사건</h3><article class="e18">${s.plague?`<p class="bad16">전염병: ${lands[s.plague.k]} · ${s.plague.until-turn}턴 남음</p>`:''}${s.events.slice(0,8).map(e=>`<p>${esc(e)}</p>`).join('')||'<p>기록 없음</p>'}</article>`;
}
function sel_(){return sel}
const baseRender=render;
render=function(){baseRender.apply(this,arguments);if(tab==='경제'){$('commandTitle').textContent='국가 경영 · 경제';$('panel').innerHTML=panel()}};
window.render=render;

const css=document.createElement('style');css.textContent=`
.e18{border:1px solid #74664d;background:#17242c;padding:10px;margin:8px 0;font-size:13px;display:grid;gap:6px}
.e18 small{color:#b9b5a7}.e18 p{margin:2px 0}
.row18{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.row18>span{min-width:72px}.row18 select{min-height:36px;max-width:60%}
.bar18{flex:1;min-width:80px;height:9px;background:#0d151b;border:1px solid #4a4a3a}.bar18 i{display:block;height:100%}
.seg18{display:flex;gap:5px}.seg18 button{flex:1;min-height:40px}.seg18 button[aria-pressed=true]{background:linear-gradient(#853c4d,#531f2f);border-color:#dead67;color:#ffe7aa}
.up18{color:#ff9c8f}.down18{color:#9fe3b8}.chk18{display:flex;align-items:center;gap:4px}
.e18 input[type=range]{width:100%}
`;document.head.append(css);
})();
