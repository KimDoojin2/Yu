// V17.0 — 기사단 및 영웅 시스템
(() => {
'use strict';
const GRADES=[['신생 기사단',0,'기본 병력 모집'],['정규 기사단',200,'전용 훈련소 · 모집 기사 훈련 +2'],['정예 기사단',600,'특수 병종 성기사 모집'],['왕실 기사단',1500,'전용 성채 · 본거지 수비 +200'],['전설 기사단',3000,'고유 능력 공격 +15% · 전설 장비']];
const BANNERS=['단색','세로 분할','가로 띠','십자','사선','체크'];
const MISSIONS={
 토벌:{turns:2,power:300,desc:'도적 토벌 · 금·명성',ok:o=>{gold+=400;o.renown+=40}},
 순례:{turns:3,power:100,desc:'성지 순례 · 충성 +15',ok:o=>{o.loyal17=Math.min(100,o.loyal17+15);o.renown+=15}},
 국경수비:{turns:2,power:200,desc:'본거지 수비 +120',ok:o=>{const r=regions[o.home];if(r)r.guard=(r.guard||0)+120;o.renown+=20}},
 원정:{turns:4,power:900,desc:'원정 · 대금·명성 (실패 시 손실)',ok:o=>{gold+=1500;o.renown+=120}}
};
const GEAR={
 무기:['낡은 장검','강철 장검','명장의 대검','룬 각인 검','전설의 성검'],
 갑옷:['가죽 갑옷','사슬 갑옷','판금 갑옷','미스릴 갑옷','전설의 성갑'],
 군마:['짐말','군마','전투마','명마','전설의 백마'],
 유물:['없음','가문 인장','성인의 유골함','고대 군기','왕관의 파편']
};
const TRAITS={용맹:'공격 +6%',지략:'전술 효율 +5%',철벽:'손실 −8%',기병술:'기병 부대 공격 +8%',카리스마:'충성·사기 회복',냉혹:'공격 +4% · 충성 −'};
const TITLES=[['기사',100],['남작',300],['자작',600],['백작',1000],['후작',1600],['공작',2500]];

const team=()=>people80().team;
const alive=h=>h&&!h.dead;
function grade(o){let g=0;GRADES.forEach(([,need],i)=>{if((o.renown||0)>=need)g=i});return g}
window.grade17=grade;
function init(o,i){
 o.loyal17=o.loyal17??70;o.treasury17=o.treasury17??500;o.fiefs17=o.fiefs17||[];o.banner17=o.banner17||'단색';o.armour17=o.armour17||'#c9c9c9';
 o.rival17=o.rival17||0;o.mission17=o.mission17||null;
 if(o.master17!=null&&!alive(team()[o.master17]))o.master17=null;
 return o;
}
function traits(h){
 if(h.traits17)return h.traits17;
 const t=[];if(h.might>=75)t.push('용맹');if(h.mind>=75)t.push('지략');if(h.lead>=80)t.push('철벽');
 if(h.charm>=75)t.push('카리스마');if(h.ambition>=85)t.push('냉혹');if(!t.length)t.push(['용맹','지략','기병술'][h.id%3]);
 return h.traits17=t.slice(0,2);
}
function gear(h){return h.gear17=h.gear17||{무기:0,갑옷:0,군마:0,유물:0}}
function gearBonus(h){const g=gear(h);return (g.무기*.03)+(g.갑옷*.02)+(g.군마*.02)+(g.유물*.025)}
function titleOf(h){let t=null;for(const [n,need] of TITLES)if((h.honour||0)>=need)t=n;return t}
function orderOf(a){return orders.findIndex(o=>o.name===a.name)}

// ---- 전투 보정 ----
const baseBonus=bonus80;
bonus80=function(a){
 let m=baseBonus(a);const h=chief80(a);
 if(alive(h)&&!h.wound&&!h.captive){
  m*=1+gearBonus(h);const t=traits(h);
  if(t.includes('용맹'))m*=1.06;if(t.includes('지략'))m*=1.05;if(t.includes('냉혹'))m*=1.04;
  if(t.includes('기병술')&&composition(a).some(p=>p.branch==='기병'))m*=1.08;
 }
 const k=a.knight95?orderOf(a):-1;
 if(k>=0&&grade(orders[k])>=4)m*=1.15;
 return m;
};
window.bonus80=bonus80;
const baseLoss=loss85;
loss85=function(a,x){baseLoss(a,x);const h=chief80(a);if(alive(h)&&traits(h).includes('철벽'))x.loss=Math.round(x.loss*.92);return x};
window.loss85=loss85;
const baseHonour=honour80;
honour80=function(a,win){
 const h=chief80(a);baseHonour(a,win);
 if(alive(h)&&!win&&!h.captive&&rnd()<.05-gear(h).갑옷*.008){h.dead=true;a.chief80=null;story80(h,'전사했습니다.')}
 const k=a.knight95?orderOf(a):-1;if(k>=0){orders[k].renown=(orders[k].renown||0)+(win?25:5)}
};
window.honour80=honour80;

// ---- 턴 처리 ----
const baseNext=next;
next=function(){
 const before=turn;baseNext.apply(this,arguments);
 if(turn<=before||player<0)return;
 orders.forEach((o,i)=>{
  init(o,i);
  // 재정: 영지 수입 − 기사 유지비
  const income=o.fiefs17.filter(id=>regions[id]?.owner===player).reduce((s,id)=>s+Math.floor(regions[id].pop*.02),0)+60;
  const knights=armies.filter(a=>a.knight95&&a.name===o.name).reduce((s,a)=>s+a.n,0);
  o.treasury17+=income-knights*2;
  if(o.treasury17<0){o.loyal17=Math.max(0,o.loyal17-6);o.treasury17=0;log(o.name+' · 재정 적자 · 충성 하락')}
  else if(o.fiefs17.length)o.loyal17=Math.min(100,o.loyal17+1);
  // 기사단장 승계
  if(o.master17==null&&o.heir17!=null&&alive(team()[o.heir17])){o.master17=o.heir17;o.heir17=null;log(o.name+' · 새 기사단장 '+team()[o.master17].name+' 취임')}
  const m=team()[o.master17];if(alive(m)&&traits(m).includes('카리스마'))o.loyal17=Math.min(100,o.loyal17+1);
  // 경쟁
  if(orders.length>1&&rnd()<.15){o.rival17=Math.min(100,o.rival17+10)}
  // 임무
  if(o.mission17&&turn>=o.mission17.due){
   const M=MISSIONS[o.mission17.kind],strength=knights*5+(o.renown||0)+(alive(m)?m.might*3:0);
   const ok=rnd()<Math.min(.95,strength/(M.power*1.4)+.2);
   if(ok){M.ok(o);log(o.name+' · '+o.mission17.kind+' 임무 완료')}
   else{o.renown=Math.max(0,o.renown-20);o.loyal17=Math.max(0,o.loyal17-5);
    if(o.mission17.kind==='원정'){for(const a of armies.filter(a=>a.knight95&&a.name===o.name))casualties(a,Math.ceil(a.n*.25))}
    log(o.name+' · '+o.mission17.kind+' 임무 실패')}
   o.mission17=null;
  }
  // 등급 혜택: 왕실 → 전용 성채
  if(grade(o)>=3&&!o.castle17){const r=regions[o.home];if(r&&r.owner===player){r.type='성채';r.guard=(r.guard||0)+200;o.castle17=true;log(o.name+' · 전용 성채 하사')}}
  // 독립
  if(o.loyal17<20&&grade(o)>=2&&rnd()<.25){
   for(const id of o.fiefs17){const r=regions[id];if(r&&r.owner===player){r.owner=-1;r.guard=(r.guard||0)+150}}
   armies=armies.filter(a=>!(a.knight95&&a.name===o.name));
   o.independent17=true;log(o.name+' · 왕국에서 독립 선언!');
  }
 });
 orders=orders.filter(o=>!o.independent17);
 // 영웅: 영지 하사 수입
 for(const h of team())if(alive(h)&&h.fief17!=null&&regions[h.fief17]?.owner===player){gold+=Math.floor(h.rule*.5)}
 gold=Math.max(0,gold);
 render();
};
window.next=next;

// ---- 명령 ----
const O=i=>init(orders[i],i);
window.master17=(i,id)=>{const o=O(i);id=id===''?null:+id;if(id!=null&&orders.some((q,j)=>j!==i&&(q.master17===id)))return alert('다른 기사단장입니다.');o.master17=id;if(o.heir17===id)o.heir17=null;render()};
window.heir17=(i,id)=>{const o=O(i);o.heir17=id===''?null:+id;render()};
window.fund17=i=>{const o=O(i);if(spend(500)){o.treasury17+=500;o.loyal17=Math.min(100,o.loyal17+3);render()}};
window.fief17=i=>{const o=O(i),r=regions[sel];if(r.owner!==player)return alert('지도에서 하사할 자국 영지를 선택하세요.');if(orders.some(q=>q.fiefs17?.includes(r.id)))return alert('이미 기사단 영지입니다.');if(r.id===expansionState().capital)return alert('수도는 하사할 수 없습니다.');o.fiefs17.push(r.id);o.loyal17=Math.min(100,o.loyal17+10);log(territoryName(r)+' → '+o.name+' 영지');render()};
window.style17=(i,k,v)=>{const o=O(i);if(k==='banner')o.banner17=v;if(k==='color')o.color=v;if(k==='armour')o.armour17=v;render()};
window.mission17=(i,k)=>{const o=O(i);if(o.mission17)return;const M=MISSIONS[k];o.mission17={kind:k,due:turn+M.turns};log(o.name+' · '+k+' 임무 출발 ('+M.turns+'턴)');render()};
window.duel17=(i,j)=>{const a=O(i),b=O(+j);const ha=team()[a.master17],hb=team()[b.master17];
 if(!alive(ha)||!alive(hb)||ha.wound||hb.wound)return alert('두 기사단 모두 건강한 기사단장이 필요합니다.');
 const sa=ha.might+ha.lead/2+gear(ha).무기*8+rnd()*40,sb=hb.might+hb.lead/2+gear(hb).무기*8+rnd()*40;
 const [w,l,hw,hl]=sa>=sb?[a,b,ha,hb]:[b,a,hb,ha];
 w.renown+=30;l.renown=Math.max(0,l.renown-10);a.rival17=b.rival17=Math.max(0,a.rival17-30);
 hw.honour+=40;if(rnd()<.3){hl.wound=2}
 story80(hw,l.name+' 단장과의 결투 승리');desk75('결투 결과',`<p><b>${esc(hw.name)}</b> (${esc(w.name)}) 승리</p><p>${esc(hl.name)} ${hl.wound?'부상':'무사'}</p>`);render()};
window.special17=i=>{const o=O(i);if(grade(o)<2)return alert('정예 기사단부터 가능합니다.');const r=regions[o.home];
 if(!r||r.owner!==player)return alert('본거지가 자국 영지여야 합니다.');if(!spend(2000,100,0,200))return;
 armies.push({knight95:true,name:o.name,loc:r.id,n:40,t:5,branch:'기병',dest:null,eta:0,parts:[{branch:'기병',t:5,n:40}],morale:100,training:grade(o)>=1?5:3,stance:'돌격',supply85:100,fatigue85:0,elite17:'성기사'});
 o.renown+=10;log(o.name+' · 성기사 40명 모집');render()};
window.buyGear17=(id,k)=>{const h=team()[id];if(!alive(h))return;const g=gear(h);if(g[k]>=4)return alert('최고 등급');
 const lv=g[k]+1,cost=[0,600,1500,3500,8000][lv];if(lv===4){const o=orders.find(o=>o.master17===id);if(!o||grade(o)<4)return alert('전설 장비는 전설 기사단 단장만 착용할 수 있습니다.')}
 if(spend(cost,0,0,lv*80)){g[k]=lv;story80(h,GEAR[k][lv]+' 장착');render()}};
window.treat17=id=>{const h=team()[id];if(!alive(h)||!h.wound)return;if(spend(h.wound*300)){h.wound=0;story80(h,'치료 완료');render()}};
window.title17=id=>{const h=team()[id],t=titleOf(h);if(!t||h.title17===t)return;h.title17=t;h.loyal=Math.min(100,h.loyal+10);story80(h,t+' 작위 수여');render()};
window.grant17=id=>{const h=team()[id],r=regions[sel];if(!h.title17)return alert('작위가 있어야 영지를 하사할 수 있습니다.');
 if(r.owner!==player||r.id===expansionState().capital)return alert('지도에서 수도가 아닌 자국 영지를 선택하세요.');
 if(team().some(q=>q.fief17===r.id))return alert('이미 하사된 영지입니다.');h.fief17=r.id;h.loyal=Math.min(100,h.loyal+15);story80(h,territoryName(r)+' 영지 하사');render()};

// ---- 패널 ----
function bannerSvg(o){
 const c=/^#[0-9a-f]{6}$/i.test(o.color)?o.color:'#8e2638',a=/^#[0-9a-f]{6}$/i.test(o.armour17)?o.armour17:'#c9c9c9';
 const pat={단색:'',
  '세로 분할':`<rect x="20" width="20" height="56" fill="${a}"/>`,
  '가로 띠':`<rect y="20" width="40" height="12" fill="${a}"/>`,
  십자:`<rect x="16" width="8" height="56" fill="${a}"/><rect y="18" width="40" height="8" fill="${a}"/>`,
  사선:`<path d="M0 0L40 56H28L0 17Z" fill="${a}"/>`,
  체크:`<rect width="20" height="14" fill="${a}"/><rect x="20" y="14" width="20" height="14" fill="${a}"/><rect y="28" width="20" height="14" fill="${a}"/><rect x="20" y="42" width="20" height="14" fill="${a}"/>`}[o.banner17]||'';
 return `<svg viewBox="0 0 40 64" width="46" height="72"><path d="M0 0H40V56L20 64L0 56Z" fill="${c}"/>${pat}<text x="20" y="38" text-anchor="middle" font-size="18" fill="#fff4d0">${esc(o.crest||'♞')}</text></svg>`;
}
function heroOpts(sel,blank){return (blank?'<option value="">없음</option>':'')+team().filter(alive).map(h=>`<option value="${h.id}" ${h.id===sel?'selected':''}>${esc(h.name)}</option>`).join('')}
function orderCard(o,i){
 init(o,i);const g=grade(o),next=GRADES[g+1],m=team()[o.master17];
 const knights=armies.filter(a=>a.knight95&&a.name===o.name).reduce((s,a)=>s+a.n,0);
 return `<article class="ord17"><div class="head17">${bannerSvg(o)}<div><b>${esc(o.name)}</b><small>${GRADES[g][0]} · 명성 ${o.renown||0}${next?' / '+next[1]:''}</small><small>충성 <span class="${o.loyal17<35?'bad16':''}">${o.loyal17}</span> · 금고 ${o.treasury17} · 기사 ${knights}명 · 영지 ${o.fiefs17.length}</small></div></div>
 ${o.loyal17<35?'<p class="bad16">충성이 낮습니다. 정예 이상 기사단은 독립할 수 있습니다.</p>':''}
 <div class="grid17"><label>기사단장<select onchange="master17(${i},this.value)">${heroOpts(o.master17,true)}</select></label><label>후계자<select onchange="heir17(${i},this.value)">${heroOpts(o.heir17,true)}</select></label>
 <label>군기 문양<select onchange="style17(${i},'banner',this.value)">${BANNERS.map(b=>`<option ${b===o.banner17?'selected':''}>${b}</option>`).join('')}</select></label>
 <label>군기색 <input type="color" value="${/^#[0-9a-f]{6}$/i.test(o.color)?o.color:'#8e2638'}" onchange="style17(${i},'color',this.value)"></label><label>갑옷색 <input type="color" value="${o.armour17}" onchange="style17(${i},'armour',this.value)"></label></div>
 <small>등급 혜택: ${GRADES.slice(0,g+1).map(x=>x[2]).join(' · ')}</small>
 <div class="btn16"><button onclick="fund17(${i})">지원금 500</button><button onclick="fief17(${i})">선택 영지 하사</button>${g>=2?`<button onclick="special17(${i})">성기사 모집</button>`:''}</div>
 <div class="btn16">${o.mission17?`<span>${o.mission17.kind} 진행 중 · ${o.mission17.due-turn}턴 남음</span>`:Object.entries(MISSIONS).map(([k,M])=>`<button onclick="mission17(${i},'${k}')" title="${M.desc}">${k}</button>`).join('')}</div>
 ${orders.length>1?`<div class="btn16"><select id="duel17_${i}">${orders.map((q,j)=>j===i?'':`<option value="${j}">${esc(q.name)}</option>`).join('')}</select><button onclick="duel17(${i},$('duel17_${i}').value)">결투 (경쟁심 ${o.rival17})</button></div>`:''}
 ${alive(m)?'':'<small class="bad16">기사단장 공석</small>'}</article>`;
}
function heroCard(h){
 const g=gear(h),t=titleOf(h),a=assigned80(h.id),o=orders.find(o=>o.master17===h.id);
 const st=h.dead?'사망':h.captive?'포로':h.wound?'부상 '+h.wound+'턴':'건강';
 return `<article class="ord17 ${h.dead?'dead17':''}"><b>${esc(h.name)}</b> <small>${h.title17?esc(h.title17)+' · ':''}${h.age}세 · ${st}${a?' · '+esc(a.name)+' 지휘':''}${o?' · '+esc(o.name)+' 단장':''}</small>
 <small>통솔 ${h.lead} · 무력 ${h.might} · 지력 ${h.mind} · 정치 ${h.rule} · 충성 ${h.loyal} · 명성 ${h.honour} · 전공 ${h.wins}승</small>
 <small>특성: ${traits(h).map(x=>`<span title="${TRAITS[x]}">${x}</span>`).join(', ')}</small>
 ${h.dead?'':`<table class="t16">${Object.keys(GEAR).map(k=>`<tr><td>${k}</td><td>${GEAR[k][g[k]]}</td><td>${g[k]<4?`<button onclick="buyGear17(${h.id},'${k}')">${GEAR[k][g[k]+1]} · ${[0,600,1500,3500,8000][g[k]+1]}</button>`:''}</td></tr>`).join('')}</table>
 <div class="btn16">${h.wound?`<button onclick="treat17(${h.id})">치료 ${h.wound*300} 금</button>`:''}${t&&t!==h.title17?`<button onclick="title17(${h.id})">${t} 작위 수여</button>`:''}${h.title17?`<button onclick="grant17(${h.id})">${h.fief17!=null?'영지 변경':'선택 영지 하사'}</button>`:''}</div>
 ${h.fief17!=null?`<small>영지: ${esc(territoryName(regions[h.fief17]))} (+${Math.floor(h.rule*.5)} 금/턴)</small>`:''}`}</article>`;
}
function heroPanel(){
 if(player<0)return '<p>건국 후 이용할 수 있습니다.</p>';
 const list=team().slice().sort((a,b)=>(a.dead-b.dead)||b.honour-a.honour);
 return `<p>작위: ${TITLES.map(([n,v])=>n+' '+v).join(' · ')} (명성)</p>${list.map(heroCard).join('')}`;
}
function orderPanel(){
 if(!orders.length)return '';
 return `<h3>기사단 운영</h3><table class="t16"><tr><th>등급</th><th>명성</th><th>혜택</th></tr>${GRADES.map(g=>`<tr><td>${g[0]}</td><td>${g[1]}</td><td>${g[2]}</td></tr>`).join('')}</table>${orders.map(orderCard).join('')}`;
}
const baseRender=render;
render=function(){
 baseRender.apply(this,arguments);
 if(tab==='영웅'){$('commandTitle').textContent='영웅 · 작위';$('panel').innerHTML=heroPanel()}
 if(tab==='기사단'&&player>=0)$('panel').insertAdjacentHTML('beforeend',orderPanel());
};
window.render=render;

const css=document.createElement('style');css.textContent=`
.ord17{border:1px solid #74664d;background:#17242c;padding:10px;margin:8px 0;font-size:13px;display:grid;gap:5px}
.ord17 small{color:#b9b5a7;display:block}.ord17 b{color:#ffda95}.dead17{opacity:.5}
.head17{display:flex;gap:10px;align-items:center}
.grid17{display:grid;grid-template-columns:1fr 1fr;gap:6px}.grid17 label{font-size:12px;display:grid;gap:2px}.grid17 select{min-height:36px;max-width:100%}
`;document.head.append(css);
})();
