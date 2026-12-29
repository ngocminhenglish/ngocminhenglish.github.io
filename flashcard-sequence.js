/* NgocMinh English: ordered flashcard practice, scoped to the current student and class.
   Local browser progress only. No changes to Firebase rules, assignments, or study-session data. */
(function(){
'use strict';
const prefix='ngocminh-english-flash-order-v1:',memory=new Map(),storageFailures=new Set();
const isGrade=s=>/^grade[1-9]$/.test(s||'');
const normal=v=>String(v??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('en');
const hash=s=>{let h=2166136261,g=5381;for(const ch of s){const c=ch.codePointAt(0);h=Math.imul(h^c,16777619);g=Math.imul(g,33)^c}return (h>>>0).toString(36)+'-'+(g>>>0).toString(36)};
const wordKey=c=>hash([normal(c.word),normal(c.vi??c.meaning),normal(c.pos)].join('\u001f'));
function unitOf(w){
 for(const name of ['gs3VocabUnit','gs4VocabUnit','g6Unit','g7Unit','g8Unit','g9Unit','asUnit'])if(typeof w[name]==='number'&&Number.isInteger(w[name])&&w[name]>=0)return w[name];
 const m=String(w.unit||'').match(/^\s*(?:Unit|Bài)\s*(\d+)\b/i);
 return m?Number(m[1]):null;
}
function gradeGroups(decks){
 const groups=[],by=new Map(),lookup=new Map();
 for(const w of decks){
  if(!w?.id||!Array.isArray(w.flash)||!w.flash.length||lookup.has(w.id))continue;
  const u=w.nmSupplement?null:unitOf(w),id=u===null?'deck:'+w.id:'unit:'+u;
  let group=by.get(id);
  if(!group){group={id,unit:u,title:u===null?(w.unit||w.title||'Bộ thẻ bổ sung'):'Unit '+u,keys:new Set(),decks:[]};by.set(id,group);groups.push(group)}
  const keys=w.flash.map(wordKey);
  keys.forEach(k=>group.keys.add(k));group.decks.push({id:w.id,keys});lookup.set(w.id,{group,keys});
 }
 groups.sort((a,b)=>(a.unit??1e9)-(b.unit??1e9));
 return {groups,lookup};
}
function topicGroups(topics){
 const groups=[],lookup=new Map();
 for(let i=0;i<topics.length;i++){
  const t=topics[i],id='topic:'+i,keys=t.cards.map((c,j)=>String(c.id||j)),group={id,title:t.title,keys:new Set(keys),decks:[{id,keys}]};
  groups.push(group);lookup.set(id,{group,keys});
 }
 return {groups,lookup};
}
function makePlan({scope,groups,lookup,store,getIdentity}){
 const initial=getIdentity();const initialKey=initial?.classId&&initial?.studentId?prefix+[initial.classId,initial.studentId,scope].map(encodeURIComponent).join(':'):null;
 function currentKey(){const e=getIdentity(),key=e?.classId&&e?.studentId?prefix+[e.classId,e.studentId,scope].map(encodeURIComponent).join(':'):null;return key===initialKey?key:null}
 function read(){
  const key=currentKey();if(!key)return {key:null,data:{},persistent:false};
  let data=memory.get(key)||{},persistent=!storageFailures.has(key);
  try{const raw=store.getItem(key);if(raw){const value=JSON.parse(raw);if(value&&typeof value==='object'&&!Array.isArray(value)){const merged={};for(const group of groups){const saved=Array.isArray(value[group.id])?value[group.id]:[],cached=Array.isArray(data[group.id])?data[group.id]:[];const keys=[...new Set([...saved,...cached])].filter(k=>group.keys.has(k));if(keys.length)merged[group.id]=keys}data=merged;}}}catch(_){persistent=false}
  return {key,data,persistent};
 }
 function info(group,state=read()){
  const saved=new Set(Array.isArray(state.data[group.id])?state.data[group.id]:[]);
  let done=0;for(const k of group.keys)if(saved.has(k))done++;
  return {done,total:group.keys.size,complete:group.keys.size>0&&done===group.keys.size,saved};
 }
 function allowed(id,state=read()){
  if(!state.key)return false;const item=lookup.get(id);if(!item)return false;
  const i=groups.indexOf(item.group);return i>=0&&groups.slice(0,i).every(g=>info(g,state).complete);
 }
 function status(id){
  const state=read(),item=lookup.get(id);if(!item)return {allowed:false,done:0,total:0,complete:false};
  return {...info(item.group,state),allowed:allowed(id,state),persistent:state.persistent};
 }
 function seen(id,index){const item=lookup.get(id);return !!item&&status(id).saved.has(item.keys[index])}
 function firstMissing(id){const item=lookup.get(id);if(!item)return 0;const st=status(id);const i=item.keys.findIndex(k=>!st.saved?.has(k));return i<0?0:i}
 function mark(id,index){
  const state=read(),item=lookup.get(id);
  if(!item||!allowed(id,state)||!Number.isInteger(index)||index<0||index>=item.keys.length)return false;
  const st=info(item.group,state);
  if(item.keys.slice(0,index).some(k=>!st.saved.has(k)))return false;
  if(st.saved.has(item.keys[index]))return true;
  st.saved.add(item.keys[index]);const data={...state.data,[item.group.id]:[...st.saved]};memory.set(state.key,data);
  try{store.setItem(state.key,JSON.stringify(data));storageFailures.delete(state.key);return true}catch(_){storageFailures.add(state.key);return true}
 }
 function overall(){const state=read();return {done:groups.filter(g=>info(g,state).complete).length,total:groups.length,persistent:state.persistent}}
 return {groups,lookup,status,allowed,seen,firstMissing,mark,overall};
}
function ident(){return isStudent()&&!isStaff()&&enrollment?.classId&&enrollment?.studentId?{classId:enrollment.classId,studentId:enrollment.studentId}:null}
const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)};
function wordlist(level,version,topics){
 const {groups,lookup}=topicGroups(topics);return makePlan({scope:'wordlist:'+level+':'+version,groups,lookup,store:storage,getIdentity:ident});
}
function gradePlan(cat){
 if(!isGrade(cat)||!ident()||enrollment.cat!==cat)return null;
 let decks=modeItems(cat,'vocab').filter(w=>w.cat===cat&&Array.isArray(w.flash)&&w.flash.length&&!w.assigned&&!w.preview);
 const n=+cat.slice(5);
 // The THCS catalogs only render the dedicated unit flashcard decks; do not require invisible placeholder content.
 if(n>=6)decks=decks.filter(w=>w['g'+n+'Flash']&&Number.isInteger(w['g'+n+'Unit'])&&w['g'+n+'Unit']>=1&&w['g'+n+'Unit']<=12);
 if(n===2){const visible=new Set(decks.filter(w=>w.asFlash&&w.asAll&&w.asUnit>=0&&w.asUnit<=10).map(w=>w.asUnit));decks=decks.filter(w=>!w.asFlash||visible.has(w.asUnit))}
 const core=n===1?'opw':n===2?'asFlash':n===3?'gs3Vocab':null;
 if(core&&decks.some(w=>w[core]))decks=decks.map(w=>w[core]?w:{...w,nmSupplement:true});
 const {groups,lookup}=gradeGroups(decks);
 return makePlan({scope:'grade:'+cat,groups,lookup,store:storage,getIdentity:ident});
}
function el(tag,cls,txt){const n=document.createElement(tag);n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
function summary(plan,label){
 const p=plan.overall();return 'Tiến độ: '+p.done+'/'+p.total+' '+label+' đã hoàn thành. Lật đủ hai mặt từng thẻ để mở '+label+' tiếp theo. '+(p.persistent?'Tiến độ được lưu trên trình duyệt này.':'Trình duyệt đang chặn lưu tiến độ; chỉ giữ trong phiên hiện tại.');
}
function statusText(st){return !st.allowed?'🔒 Chưa mở · hoàn thành phần trước':st.complete?'✓ Đã hoàn thành · '+st.done+'/'+st.total+' thẻ':'Đang mở · '+st.done+'/'+st.total+' thẻ'}
function cardStatus(plan,id,index){
 const st=plan.status(id);
 return (st.complete?'✓ Đã hoàn thành! ':plan.seen(id,index)?'✓ Đã xem hai mặt. ':'Lật thẻ để xem đủ hai mặt trước khi tiếp tục. ')+st.done+'/'+st.total+' thẻ của phần này.'+(st.persistent?'':' Tiến độ chỉ lưu trong phiên hiện tại.');
}
const api=Object.freeze({wordlist,summary,statusText,cardStatus});
if(window.NM_FLASH_ORDER_TEST===true){window.NMFlashOrderTest={makePlan,gradeGroups,topicGroups,unitOf};return}
window.NMFlashOrder=api;
const style=el('style','');style.textContent='.nm-order-summary,.nm-order-card{font-size:.88rem;color:#355744;background:#edf3e9;border:1px solid #dce8d8;border-radius:10px;padding:10px 12px;margin:10px 0}.nm-order-status{display:block!important;font-size:.78rem!important;line-height:1.35;color:#365744;margin-top:3px}.nm-order-locked{opacity:.65!important;cursor:not-allowed!important}.nm-order-locked .nm-order-status{color:#725b48}.nm-order-done{border-color:#7d9d83!important}.wl-topic:disabled{cursor:not-allowed}.nm-order-card{margin:8px auto;max-width:690px;text-align:center}';document.head.append(style);
let pendingDeck='',lastDeck='',lastCat='';
function forGrade(w){return !!w&&isGrade(w.cat)&&current==='flashcards'&&ident()&&enrollment.cat===w.cat&&!w.assigned&&!w.preview&&Array.isArray(w.flash)&&w.flash.length}
function deny(){toast('Em cần học xong Unit trước mới được mở Unit này.');route('category');}
function guard(w){
 if(!forGrade(w))return true;
 const plan=gradePlan(w.cat);if(!plan||!plan.allowed(w.id)){deny();return false}
 if(pendingDeck===w.id||lastDeck!==w.id||lastCat!==w.cat){
  vocabIndex=plan.firstMissing(w.id);vocabOpen=false;pendingDeck='';lastDeck=w.id;lastCat=w.cat;
 }else{
  const item=plan.lookup.get(w.id),pstate=plan.status(w.id);if(!item||vocabIndex<0||vocabIndex>=item.keys.length||item.keys.slice(0,vocabIndex).some(k=>!pstate.saved?.has(k))){vocabIndex=plan.firstMissing(w.id);vocabOpen=false}
 }
 return true;
}
function gradeControls(w){
 if(!forGrade(w))return;
 const plan=gradePlan(w.cat);if(!plan?.allowed(w.id))return;
 const panel=app.querySelector('.flash-panel,.opw-study,.as-study,.wl-study');
 const flip=panel?.querySelector('#flipCard,#opwFlip,#asFlip,.wl-flip');
 const next=panel?.querySelector('#nextFlash,#opwNext,#asNext,.wl-toolbar button:last-child');
 if(!panel||!flip||!next)return;
 const idx=vocabIndex,token=w.id+':'+idx,last=idx===w.flash.length-1;
 const refresh=()=>{
  if(!panel.isConnected)return;const p=gradePlan(w.cat);if(!p)return;
  let note=panel.querySelector('.nm-order-card');if(!note){note=el('p','nm-order-card');note.setAttribute('role','status');panel.append(note)}
  const st=cardStatus(p,w.id,idx);if(note.textContent!==st)note.textContent=st;
  next.disabled=!p.allowed(w.id)||!p.seen(w.id,idx);
  if(last)next.textContent=p.status(w.id).complete?'✓ Hoàn thành · Về danh sách':'Về Unit · tiếp tục các bộ thẻ';
 };
 if(panel.dataset.nmOrderBound!==token){
  panel.dataset.nmOrderBound=token;
  const originalFlip=flip.onclick,originalNext=next.onclick;
  if(typeof originalFlip==='function')flip.onclick=function(e){
   const before=vocabOpen;const out=originalFlip.call(this,e);
   if(!before&&vocabOpen&&active===w&&vocabIndex===idx){const p=gradePlan(w.cat);if(p?.allowed(w.id))p.mark(w.id,idx)}
   gradeControls(w);return out;
  };
  if(typeof originalNext==='function')next.onclick=function(e){
   const p=gradePlan(w.cat);if(!p?.allowed(w.id)||!p.seen(w.id,idx)||active!==w||vocabIndex!==idx)return;
   if(last)return route('category');return originalNext.call(this,e);
  };
 }
 refresh();
}
function wrap(original,getWorksheet){return function(...args){const w=getWorksheet(args);if(!guard(w))return;const out=original.apply(this,args);gradeControls(w);return out}}
const oldFlash=flashcards,oldOpw=opwFlashcards,oldAs=asFlashcards;
flashcards=wrap(oldFlash,()=>active);opwFlashcards=wrap(oldOpw,a=>a[0]);asFlashcards=wrap(oldAs,a=>a[0]);
function updateCatalog(){
 if(current!=='flashcards'){lastDeck='';lastCat=''}
 if(current!=='category'||selectedMode!=='vocab'||!isGrade(courseId)||!ident()||enrollment.cat!==courseId)return;
 const plan=gradePlan(courseId);if(!plan?.groups.length)return;
 const buttons=[...app.querySelectorAll('[data-flash]')];if(!buttons.length)return;
 let top=app.querySelector('#nmFlashOrderSummary');if(!top){top=el('p','nm-order-summary');top.id='nmFlashOrderSummary';const anchor=app.querySelector('.section-head,.course-heading');if(anchor)anchor.after(top);else app.prepend(top)}
 const txt=summary(plan,'Unit / bộ thẻ');if(top.textContent!==txt)top.textContent=txt;
 for(const b of buttons){
  const id=b.dataset.flash;if(!plan.lookup.has(id))continue;
  const st=plan.status(id);let label=b.querySelector('.nm-order-status');if(!label){label=el('small','nm-order-status');b.append(label)}
  const txt=statusText(st);if(label.textContent!==txt)label.textContent=txt;
  b.classList.toggle('nm-order-locked',!st.allowed);b.classList.toggle('nm-order-done',st.complete);
  if(!st.allowed){b.disabled=true;b.dataset.nmOrderLock='1'}
  else if(b.dataset.nmOrderLock==='1'){b.disabled=false;delete b.dataset.nmOrderLock}
 }
}
window.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-flash]');if(!b||!ident())return;
 const w=worksheets.find(x=>x.id===b.dataset.flash);if(!w||!isGrade(w.cat)||enrollment.cat!==w.cat)return;
 const plan=gradePlan(w.cat);if(!plan?.allowed(w.id)){e.preventDefault();e.stopImmediatePropagation();toast('Em cần hoàn thành Unit trước để mở bộ thẻ này.');return}
 pendingDeck=w.id;
},true);
let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;updateCatalog()})}).observe(app,{childList:true,subtree:true});
window.addEventListener('storage',updateCatalog);updateCatalog();
})();
