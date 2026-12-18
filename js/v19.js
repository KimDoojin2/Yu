// V19.0 — 외교 및 세계 AI
(() => {
'use strict';
const AI={
 정복자:'약소국 침공 · 영토 확장',상업주의:'항만 확보 · 무역 독점',수호자:'요새 건설 · 방어동맹',제국주의:'종속국 확보 · 조공 요구',
 종교주의:'성지 확보 · 종교전쟁',기회주의:'전쟁 중인 국가의 빈틈 공략',해양주의:'함대 육성 · 해상 봉쇄',통합주의:'외교를 통한 국가 통합'
};
const KINDS=Object.keys(AI);
const N=60;
function S(){
 const s=extra.v19=extra.v19||{};
 s.vassal=s.vassal||{};s.npcVassal=s.npcVassal||{};s.sanction=s.sanction||{};s.married=s.married||{};s.intel=s.intel||{};
 s.req=s.req||[];s.news=s.news||[];s.congress=s.congress||null;s.sanctionedBy=s.sanctionedBy||0;
 return s;
}
function npc(i){return extra.npc[i]}
function ai(i){const n=npc(i);return n.ai19=n.ai19||KINDS[(i*7+3)%8]}
window.ai19=ai;
function lands(){const o=Array.from({length:nations.length},()=>[]);for(const r of regions)if(r.owner>=0&&o[r.owner])o[r.owner].push(r);return o}
function alive(i,L){return (L||lands())[i]?.length>0}
function power(i,L){if(i===player)return armies.reduce((v,a)=>v+armyPower(a),0)/4+(L||lands())[i].length*40;return (npc(i)?.troops||0)+(L||lands())[i].length*40}
function score(i,L){L=L||lands();const g=i===player?gold:npc(i)?.gold||0;return Math.round(L[i].length*10+power(i,L)/50+g/300)}
function atWar(a,b){if(a===player)return nations[b].status==='전쟁';if(b===player)return nations[a].status==='전쟁';return extra.wars.some(w=>w.a===a&&w.b===b||w.a===b&&w.b===a)}
function startWar(a,b,why){if(a===b||atWar(a,b))return;if(b===player){nations[a].status='전쟁';news(nations[a].name+' → 아군에 선전포고 ('+why+')')}else{extra.wars.push({a,b,age:0});news(nations[a].name+' → '+nations[b].name+' 선전포고 ('+why+')')}}
function news(t){const s=S();s.news.unshift(turn+'턴 · '+t);s.news.length=Math.min(40,s.news.length);extra.worldlog?.unshift(turn+'턴 · '+t)}
function neighborsOf(i,L){const set=new Set(),adj=neighbors();for(const r of L[i])for(const j of adj[r.id]){const o=regions[j].owner;if(o>=0&&o!==i)set.add(o)}return [...set]}
function transfer(list,to){for(const r of list){r.owner=to;r.guard=Math.max(r.guard||0,60)}}
function deadSlots(L){const d=[];for(let i=0;i<N;i++)if(!L[i].length)d.push(i);return d}

// ---- 세계 AI 턴 ----
function worldAI(){
 const s=S(),L=lands();
 for(let i=0;i<N;i++){
  if(!L[i].length)continue;
  const n=npc(i),k=ai(i),nb=neighborsOf(i,L);
  const weaker=nb.filter(j=>j!==player&&power(j,L)<power(i,L)*.6&&!s.npcVassal[j]);
  if(k==='상업주의')n.gold=Math.floor(n.gold*1.04)+40;
  if(k==='수호자')n.troops=Math.floor(n.troops*1.015);
  if(k==='해양주의'){n.troops=Math.floor(n.troops*1.01);if(nations[i].status==='전쟁'&&routes.length&&rnd()<.3){gold=Math.max(0,gold-routes.length*60);news(nations[i].name+' 함대 · 아군 항로 봉쇄')}}
  if(k==='정복자'&&weaker.length&&rnd()<.04)startWar(i,weaker[Math.floor(rnd()*weaker.length)],'영토 확장');
  if(k==='종교주의'){const inf=nb.filter(j=>j!==player&&nations[j].race!==nations[i].race);if(inf.length&&rnd()<.025)startWar(i,inf[0],'성전')}
  if(k==='기회주의'){const busy=nb.filter(j=>j!==player&&extra.wars.some(w=>w.a===j||w.b===j)&&!atWar(i,j));if(busy.length&&rnd()<.05)startWar(i,busy[0],'빈틈 공략')}
  if(k==='제국주의'&&weaker.length&&rnd()<.03){const j=weaker[0];s.npcVassal[j]=i;news(nations[j].name+' → '+nations[i].name+'의 속국')}
  if(k==='통합주의'){const small=nb.filter(j=>j!==player&&L[j].length<=3&&!atWar(i,j));if(small.length&&rnd()<.02){const j=small[0];transfer(L[j],i);npc(i).troops+=npc(j).troops;npc(j).troops=0;news(nations[j].name+' → '+nations[i].name+'에 평화 통합');L[i].push(...L[j]);L[j]=[]}}
  // 아군에 대한 AI 반응
  if(nb.includes(player)&&nations[i].status!=='전쟁'&&nations[i].status!=='동맹'){
   const ratio=power(player,L)/Math.max(1,power(i,L));
   if((k==='정복자'||k==='기회주의')&&ratio<.5&&rnd()<.03)startWar(i,player,'약체 공략');
   if(k==='제국주의'&&ratio<.35&&rnd()<.05&&!s.req.some(q=>q.i===i)){s.req.push({i,kind:'조공',amount:Math.max(300,Math.floor(gold*.1)),turn})}
  }
  // 동맹국의 공동 참전 요청
  if(nations[i].status==='동맹'){const foe=extra.wars.find(w=>w.a===i||w.b===i);if(foe&&rnd()<.15&&!s.req.some(q=>q.i===i)){const t=foe.a===i?foe.b:foe.a;if(t!==player&&nations[t].status!=='전쟁')s.req.push({i,kind:'참전',target:t,turn})}}
 }
 // NPC 속국 조공
 for(const [j,lord] of Object.entries(s.npcVassal)){if(!L[j]?.length||!L[lord]?.length){delete s.npcVassal[j];continue}const g=Math.floor(npc(j).gold*.05);npc(j).gold-=g;npc(lord).gold+=g}
 // 내전·독립전쟁 (대국 분열)
 const dead=deadSlots(L);
 for(let i=0;i<N;i++){
  if(L[i].length>=18&&rnd()<.015&&dead.length){
   const slot=dead.shift(),far=L[i].slice().sort((a,b)=>b.x-a.x).slice(0,Math.floor(L[i].length/3));
   transfer(far,slot);npc(slot).troops=Math.floor(npc(i).troops/3);npc(i).troops-=npc(slot).troops;npc(slot).gold=1500;
   nations[slot].status='중립';startWar(slot,i,'독립전쟁');news(nations[slot].name+' · '+nations[i].name+'에서 독립 (내전)');
  }
 }
 // 멸망 국가 부활: 과도 확장국의 변방에서
 if(dead.length&&rnd()<.03){
  const big=[...Array(N).keys()].concat(player).filter(i=>L[i]?.length>=10).sort((a,b)=>L[b].length-L[a].length)[0];
  if(big!=null){const slot=dead.shift(),pick=L[big].filter(r=>r.id!==expansionState().capital).slice(-3);
   if(pick.length){transfer(pick,slot);npc(slot).troops=400;npc(slot).gold=1000;nations[slot].status=big===player?'전쟁':'중립';if(big!==player)startWar(slot,big,'부활');news(nations[slot].name+' 부활 · '+pick.length+'개 영지 봉기')}}
 }
 // 국제회의 (10턴마다)
 if(turn%10===0)s.congress={turn,topic:['휴전 결의','무역 확대','침략국 제재'][Math.floor(turn/10)%3],votes:null};
 // 아군 속국 조공
 for(const [i,v] of Object.entries(s.vassal)){if(!L[i]?.length){delete s.vassal[i];continue}const g=Math.min(npc(i).gold,v.tribute);npc(i).gold-=g;gold+=g;nations[i].rel=Math.max(-100,(nations[i].rel||0)-1)}
 // 제재
 for(const i of Object.keys(s.sanction)){const n=npc(i);if(n)n.gold=Math.floor(n.gold*.9)}
 const wars=nations.filter((n,i)=>i<N&&n.status==='전쟁').length;
 s.sanctionedBy=wars>=4?Math.min(8,wars-2):0;if(s.sanctionedBy)gold=Math.floor(gold*(1-.01*s.sanctionedBy));
 // 왕실 결혼 → 계승 청구
 for(const i of Object.keys(s.married)){if(L[i]?.length&&!s.vassal[i]&&rnd()<.01){s.req.push({i:+i,kind:'계승',turn});news(nations[i].name+' 군주 서거 · 혼인 동맹으로 계승권 발생')}}
}
const baseNext=next;
next=function(){const before=turn;baseNext.apply(this,arguments);if(turn<=before||player<0)return;worldAI();render()};
window.next=next;

// ---- 명령 ----
const ok=(i)=>{if(!alive(i)){alert('멸망한 국가입니다.');return false}return true};
window.join19=(i,t)=>{if(!ok(i))return;t=+t;if(nations[i].status!=='동맹')return alert('동맹국에만 요청할 수 있습니다.');if(nations[t].status!=='전쟁')return alert('먼저 대상국과 전쟁 중이어야 합니다.');
 if((nations[i].rel||0)<20)return alert('관계 20 이상 필요');startWar(i,t,'아군 요청 공동 참전');nations[i].rel-=10;render()};
window.vassal19=i=>{if(!ok(i))return;const L=lands(),r=power(i,L)/Math.max(1,power(player,L));
 if(r>.3&&nations[i].status!=='전쟁')return alert('상대가 너무 강합니다 (전력비 '+r.toFixed(2)+' · 0.3 이하 또는 전쟁 중 0.5 이하)');
 if(nations[i].status==='전쟁'&&r>.5)return alert('전쟁 중이라도 전력비 0.5 이하여야 합니다.');
 S().vassal[i]={since:turn,tribute:Math.max(100,Math.floor(npc(i).gold*.05))};nations[i].status='동맹';record90(nations[i].name+' 종속국 편입');render()};
window.free19=i=>{delete S().vassal[i];nations[i].rel=(nations[i].rel||0)+20;record90(nations[i].name+' 독립 승인');render()};
window.tribute19=i=>{if(!ok(i))return;const L=lands(),r=power(i,L)/Math.max(1,power(player,L));
 if(r>.6)return alert('위협이 부족합니다.');const g=Math.floor(npc(i).gold*.2);npc(i).gold-=g;gold+=g;nations[i].rel=(nations[i].rel||0)-25;record90(nations[i].name+' 조공 '+g+' 금');render()};
window.marry19=i=>{if(!ok(i))return;const s=S();if(s.married[i])return;if((nations[i].rel||0)<30)return alert('관계 30 이상 필요');if(!spend(1500))return;
 s.married[i]=turn;nations[i].rel+=30;extra.pacts7=extra.pacts7||[];extra.pacts7.push({a:player,b:i,until:turn+30});record90(nations[i].name+' 왕실과 혼인');render()};
window.spy19=(i,kind)=>{if(!ok(i))return;if(!spend(800))return;const n=npc(i),chance={정보:.85,기술:.4,파괴:.5}[kind];
 if(rnd()<chance){
  if(kind==='정보'){S().intel[i]={turn,troops:n.troops,gold:n.gold,ai:ai(i)};record90(nations[i].name+' 정보 입수')}
  if(kind==='기술'){const keys=Object.keys(extra.tech).filter(k=>extra.tech[k]<7);if(keys.length){const k=keys[Math.floor(rnd()*keys.length)];extra.tech[k]++;record90(nations[i].name+'의 '+k+' 기술 탈취')}}
  if(kind==='파괴'){n.troops=Math.floor(n.troops*.85);record90(nations[i].name+' 병영 파괴공작 성공')}
 }else{nations[i].rel=(nations[i].rel||0)-25;record90('첩보원 체포 · '+nations[i].name+' 관계 −25')}render()};
window.sanction19=i=>{const s=S();if(s.sanction[i]){delete s.sanction[i];record90(nations[i].name+' 제재 해제')}else{s.sanction[i]=turn;nations[i].rel=(nations[i].rel||0)-20;routes=routes.filter(t=>t.i!==i);record90(nations[i].name+' 경제 제재 · 무역 금지')}render()};
window.buy19=i=>{const r=regions[sel];if(r.owner!==i)return alert('지도에서 이 국가의 영지를 선택하세요.');if(nations[i].status==='전쟁')return alert('전쟁 중에는 거래할 수 없습니다.');
 if(lands()[i].length<=1||r.city&&r.level>=2&&r.type==='성')return alert('수도·마지막 영지는 팔지 않습니다.');
 const price=r.pop*2+(r.level||0)*500+300;if((nations[i].rel||0)<0)return alert('관계 0 이상 필요');if(!spend(price))return;
 npc(i).gold+=price;r.owner=player;r.guard=0;record90(territoryName(r)+' 매입 · '+price+' 금');render()};
window.sell19=i=>{const r=regions[sel];if(r.owner!==player||r.id===expansionState().capital)return alert('수도가 아닌 자국 영지를 선택하세요.');
 if(!neighbors()[r.id].some(j=>regions[j].owner===i))return alert('이 국가와 맞닿은 영지만 팔 수 있습니다.');
 const price=r.pop*2+(r.level||0)*500+300,pay=Math.min(price,npc(i).gold);if(pay<price*.5)return alert('상대국 자금 부족');
 npc(i).gold-=pay;gold+=pay;r.owner=i;nations[i].rel=(nations[i].rel||0)+10;record90(territoryName(r)+' 매각 · '+pay+' 금');render()};
window.answer19=(k,yes)=>{const s=S(),q=s.req[k];if(!q)return;s.req.splice(k,1);const n=nations[q.i];
 if(q.kind==='조공'){if(yes){if(!spend(q.amount))return;n.rel+=15}else{n.rel-=20;if(rnd()<.4)startWar(q.i,player,'조공 거부')}}
 if(q.kind==='참전'){if(yes){nations[q.target].status='전쟁';n.rel+=20;record90(nations[q.target].name+'에 공동 참전')}else{n.rel-=15}}
 if(q.kind==='계승'){if(yes){s.vassal[q.i]={since:turn,tribute:Math.max(150,Math.floor(npc(q.i).gold*.08))};n.status='동맹';record90(n.name+' 왕위 계승 · 동군연합')}}
 render()};
window.vote19=yes=>{const s=S(),c=s.congress;if(!c||c.votes)return;
 const L=lands();let pro=yes?score(player,L):0,con=yes?0:score(player,L);
 for(let i=0;i<N;i++){if(!L[i].length)continue;const k=ai(i),w=score(i,L),like={'휴전 결의':['수호자','통합주의','상업주의'],'무역 확대':['상업주의','해양주의','통합주의'],'침략국 제재':['수호자','종교주의','통합주의']}[c.topic].includes(k);(like?(pro+=w):(con+=w))}
 c.votes={pro,con,passed:pro>con};
 if(c.votes.passed){
  if(c.topic==='휴전 결의'){extra.wars=extra.wars.filter(w=>w.age<2);news('국제회의 · 휴전 결의 채택')}
  if(c.topic==='무역 확대'){gold+=routes.length*150;for(let i=0;i<N;i++)if(npc(i))npc(i).gold+=200;news('국제회의 · 무역 확대 채택')}
  if(c.topic==='침략국 제재'){const top=[...Array(N).keys()].filter(i=>L[i].length).sort((a,b)=>extra.wars.filter(w=>w.a===b).length-extra.wars.filter(w=>w.a===a).length)[0];if(top!=null){S().sanction[top]=turn;news('국제회의 · '+nations[top].name+' 제재')}}
 }else news('국제회의 · '+c.topic+' 부결');
 render()};

// ---- 패널 ----
let target=null;
window.pick19=i=>{target=+i;render()};
function panel(){
 if(player<0)return '<p>건국 후 이용할 수 있습니다.</p>';
 const s=S(),L=lands();
 const ids=[...Array(N).keys()].filter(i=>L[i].length);
 const top=ids.concat(player).sort((a,b)=>score(b,L)-score(a,L)).slice(0,8);
 const nb=new Set(neighborsOf(player,L));
 if(target==null||!L[target]?.length)target=[...nb][0]??ids[0];
 const t=target,n=nations[t],it=s.intel[t];
 const war=ids.filter(i=>nations[i].status==='전쟁');
 const req=s.req.map((q,k)=>{const n=nations[q.i];const txt=q.kind==='조공'?`${esc(n.name)} · 조공 ${q.amount} 금 요구`:q.kind==='참전'?`동맹 ${esc(n.name)} · ${esc(nations[q.target].name)} 공동 참전 요청`:`${esc(n.name)} · 혼인 동맹 계승권 (동군연합)`;return `<article class="e18"><b>${txt}</b><div class="btn16"><button onclick="answer19(${k},true)">수락</button><button onclick="answer19(${k},false)">거절</button></div></article>`}).join('');
 return `${req?'<h3>요청</h3>'+req:''}
 <h3>패권 순위</h3><article class="e18"><table class="t16"><tr><th>#</th><th>국가</th><th>성향</th><th>영지</th><th>점수</th></tr>${top.map((i,k)=>`<tr ${i===player?'class="me19"':''}><td>${k+1}</td><td>${esc(nations[i].name)}</td><td>${i===player?'—':ai(i)}</td><td>${L[i].length}</td><td>${score(i,L)}</td></tr>`).join('')}</table></article>
 ${s.congress&&!s.congress.votes?`<h3>국제회의 (${s.congress.turn}턴)</h3><article class="e18"><b>안건: ${s.congress.topic}</b><div class="btn16"><button onclick="vote19(true)">찬성</button><button onclick="vote19(false)">반대</button></div></article>`:s.congress?.votes?`<article class="e18"><small>최근 국제회의: ${s.congress.topic} · ${s.congress.votes.passed?'채택':'부결'} (${s.congress.votes.pro}:${s.congress.votes.con})</small></article>`:''}
 ${s.sanctionedBy?`<p class="bad16">국제 제재 중: 세입 −${s.sanctionedBy}% (동시 전쟁 ${war.length}곳)</p>`:''}
 <h3>대상 국가</h3><article class="e18"><select onchange="pick19(this.value)">${ids.map(i=>`<option value="${i}" ${i===t?'selected':''}>${nb.has(i)?'◆ ':''}${esc(nations[i].name)} · ${nations[i].status}</option>`).join('')}</select>
 <p><b>${esc(n.name)}</b> · ${esc(races[n.race])} · 성향 <b>${ai(t)}</b> (${AI[ai(t)]})</p>
 <small>관계 ${n.rel||0} · 영지 ${L[t].length} · ${it?`첩보(${it.turn}턴): 병력 ${it.troops} · 금 ${it.gold}`:'병력 미상'}${s.vassal[t]?' · 아군 종속국':''}${s.npcVassal[t]!=null?' · '+esc(nations[s.npcVassal[t]].name)+'의 속국':''}${s.married[t]?' · 혼인 동맹':''}${s.sanction[t]?' · 제재 중':''}</small>
 <div class="btn16">${nations[t].status==='동맹'&&war.length?`<select id="j19">${war.map(w=>`<option value="${w}">${esc(nations[w].name)}</option>`).join('')}</select><button onclick="join19(${t},$('j19').value)">공동 참전 요청</button>`:''}</div>
 <div class="btn16">${s.vassal[t]?`<button onclick="free19(${t})">독립 승인</button>`:`<button onclick="vassal19(${t})">종속 요구</button>`}<button onclick="tribute19(${t})">조공 요구</button><button onclick="marry19(${t})">왕실 혼인 (1,500)</button></div>
 <div class="btn16"><button onclick="spy19(${t},'정보')">첩보: 정보</button><button onclick="spy19(${t},'기술')">첩보: 기술 탈취</button><button onclick="spy19(${t},'파괴')">첩보: 파괴공작</button></div>
 <div class="btn16"><button onclick="sanction19(${t})">${s.sanction[t]?'제재 해제':'경제 제재·무역 금지'}</button><button onclick="buy19(${t})">선택 영지 매입</button><button onclick="sell19(${t})">선택 영지 매각</button></div>
 <small>첩보 800 금 · 영지 매매가 = 인구×2 + 단계×500 + 300</small></article>
 <h3>세계 소식</h3><article class="e18">${s.news.slice(0,12).map(x=>`<p>${esc(x)}</p>`).join('')||'<p>소식 없음</p>'}</article>
 <h3>AI 성향</h3><article class="e18"><table class="t16">${KINDS.map(k=>`<tr><td>${k}</td><td>${AI[k]}</td><td>${ids.filter(i=>ai(i)===k).length}국</td></tr>`).join('')}</table></article>`;
}
const baseRender=render;
render=function(){baseRender.apply(this,arguments);if(tab==='국제'){$('commandTitle').textContent='국제 정세 · 첩보';$('panel').innerHTML=panel()}};
window.render=render;
const css=document.createElement('style');css.textContent='.me19 td{color:#ffda95;font-weight:700}';document.head.append(css);
})();
