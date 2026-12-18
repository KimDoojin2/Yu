// 클라우드 저장 (Claude 앱 링크로 열었을 때만 동작)
// 앱 내부(iPhone Claude 앱 포함)에서는 브라우저 저장소가 지워지거나 막힐 수 있어 계정 저장소에 함께 보관한다.
(() => {
'use strict';
if(!window.claude?.use)return;
const CHUNK=180000;
let db=null,uid=null,dl=null,ready=null,busy=false,pending=null;
async function gz(str){
 if(!window.CompressionStream)return 'raw:'+str;
 const buf=await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
 let s='',b=new Uint8Array(buf);for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));
 return 'gz:'+btoa(s);
}
async function gunz(s){
 if(s.startsWith('raw:'))return s.slice(4);
 const bin=atob(s.slice(3)),b=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);
 return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
function init(){
 return ready=ready||(async()=>{
  try{
   const [d,u]=await Promise.all([claude.use('db'),claude.use('user')]);
   if(!d||!u)return false;db=d;uid=await u.id();if(!uid)return false;
   claude.use('downloads').then(x=>{dl=x}).catch(()=>{});
   return true;
  }catch(e){console.warn('cloud',e);return false}
 })();
}
const path=k=>'data/users/'+uid+'/save_'+k;
async function put(k,meta,data){
 const z=await gz(data),n=Math.ceil(z.length/CHUNK);
 for(let i=0;i<n;i++)await db.doc(path(k)+'_'+i).set({s:z.slice(i*CHUNK,(i+1)*CHUNK)});
 await db.doc(path(k)).set({...meta,parts:n,time:Date.now()});
}
async function get(k){
 const m=await db.doc(path(k)).get();if(!m.exists)return null;const meta=m.data();
 if(meta.parts==null)return null;
 return {...meta,data:async()=>{let z='';for(let i=0;i<meta.parts;i++){const c=await db.doc(path(k)+'_'+i).get();if(!c.exists)throw Error('조각 누락');z+=c.data().s}return gunz(z)}};
}
async function push(k){
 if(player<0)return;
 if(!(await init()))return;
 const job={k,meta:{turn,name:nations[player]?.name||''},data:snapshot75()};
 if(busy){pending=job;return}busy=true;
 try{await put(job.k,job.meta,job.data);window.cloudState20='ok'}catch(e){console.warn('cloud save',e);window.cloudState20='fail'}
 busy=false;if(pending){const p=pending;pending=null;busy=true;try{await put(p.k,p.meta,p.data)}catch{}busy=false}
}
window.cloudSave=push;

// 저장 연동: 수동 저장 → main, 턴 넘김 → auto
const baseSave=save;
save=function(k='main'){const r=baseSave.apply(this,arguments);if(k==='main')push('main').then(()=>window.cloudState20==='ok'&&note7?.('계정에 저장됨 · '+turn+'턴'));return r};
window.save=save;
const baseNext=next;
next=function(){const b=turn;baseNext.apply(this,arguments);if(turn>b)push('auto')};
window.next=next;

// 파일 백업: 앱 안에서는 downloads 기능 사용
if(window.download75){const base=window.download75;window.download75=async()=>{await init();if(!dl)return base();try{await dl.save({filename:'dominion-turn-'+turn+'.json',data:snapshot75()})}catch{note7?.('백업 저장이 취소되었습니다')}}}

// 시작 화면에 계정 저장 표시
async function offer(){
 if(!(await init()))return;
 const box=$('start15');if(!box||box.hidden)return;
 let list=[];try{list=(await Promise.all(['auto','main'].map(async k=>{const x=await get(k);return x&&{...x,k}}))).filter(Boolean)}catch(e){console.warn(e);return}
 if(!list.length||box.hidden)return;
 list.sort((a,b)=>b.time-a.time);
 const card=box.querySelector('.card'),wrap=document.createElement('div');wrap.id='cloud20';
 wrap.innerHTML=list.map((x,i)=>`<button data-i="${i}" ${i===0?'class="primary"':''}>계정 저장 이어하기 · ${x.k==='auto'?'자동':'수동'}</button><small></small>`).join('');
 list.forEach((x,i)=>{wrap.querySelectorAll('small')[i].textContent=`${x.name} · ${x.turn}턴 · ${new Date(x.time).toLocaleString('ko-KR')}`});
 wrap.onclick=async e=>{const b=e.target.closest('button');if(!b)return;b.disabled=true;b.textContent='불러오는 중…';
  try{const raw=await list[+b.dataset.i].data();if(load(raw)){box.hidden=true;window.paint20?.()}}catch(err){b.textContent='불러오기 실패';console.warn(err)}};
 card.insertBefore(wrap,card.querySelector('#cont15'));
 const local=$('cont15');if(local)local.classList.remove('primary');
}
offer();
})();
