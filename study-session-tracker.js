/* NgocMinh English – transparent, page-local self-study activity. No content, keys or off-site activity collected. */
(function(){
'use strict';
const IDLE=180000,BEAT=60000,LIMIT=7200000;
function makeTracker(o){
 let rec=null,blocked='',retryAt=0,idleKey='',status='';
 const say=v=>{if(v!==status){status=v;o.status(v);}};
 function write(r,final,reason,at){
  const sec=Math.min(7200,Math.max(0,Math.floor((at-r.start)/1000)));
  if(!r.ready||!o.owner(r.ctx)||r.failed)return;
  if(!final&&r.pending)return;
  r.last=at;r.pending=true;
  Promise.resolve(o.progress(r.handle,sec,final,reason)).then(()=>{r.pending=false;if(rec===r)say('Đang ghi nhận thời gian tự học.');},()=>{
    r.pending=false;r.failed=true;if(rec===r){rec=null;blocked=r.key;retryAt=o.now()+300000;say('Chưa lưu được nhật ký tự học. Bài học vẫn mở bình thường.');}
  });
 }
 function stop(reason,at=o.now()){
  if(!rec)return;const r=rec;rec=null;
  const end=Math.min(at,r.lastTouch+IDLE,r.start+LIMIT);
  r.stopped={reason,at:end};
  if(r.ready)write(r,true,reason,end);
  say('');
 }
 function start(ctx,t){
  const r={ctx,key:ctx.key,start:t,last:t,lastTouch:t,ready:false,pending:false,failed:false,stopped:null};rec=r;
  say('Đang bắt đầu ghi nhận thời gian tự học…');
  Promise.resolve().then(()=>o.start(ctx)).then(handle=>{
   r.handle=handle;r.ready=true;
   if(r.stopped)write(r,true,r.stopped.reason,r.stopped.at);
   else if(rec===r)say('Đang ghi nhận thời gian tự học.');
  },()=>{r.failed=true;if(rec===r){rec=null;blocked=r.key;retryAt=o.now()+300000;say('Chưa lưu được nhật ký tự học. Bài học vẫn mở bình thường.');}});
 }
 function reconcile(ctx,visible=true,interaction=false,reason='navigation'){
  const t=o.now(),key=ctx?.key||'';
  if(rec&&(!visible||key!==rec.key||!o.owner(rec.ctx)))stop(visible?reason:'hidden',t);
  if(!key||!visible){if(!key){idleKey='';blocked='';say('');}return;}
  if(idleKey&&idleKey!==key)idleKey='';
  if(interaction){idleKey='';if(rec)rec.lastTouch=t;}
  if(rec){
   if(t-rec.start>=LIMIT){stop('limit',t);idleKey=key;say('Đã tạm dừng ghi nhận. Tương tác để tiếp tục.');return;}
   if(t-rec.lastTouch>=IDLE){stop('idle',t);idleKey=key;say('Đã tạm dừng sau 3 phút không tương tác.');return;}
   if(t-rec.last>=BEAT)write(rec,false,'',t);
   return;
  }
  if(idleKey===key||blocked===key&&t<retryAt)return;
  start(ctx,t);
 }
 return {reconcile,stop,get status(){return status;}};
}
if(window.NM_STUDY_TEST===true){window.NMStudyTrackerTest={makeTracker,context,IDLE,BEAT,LIMIT};return;}
function context(){
 try{
  if(!isStudent()||isStaff()||!api||!db||!auth?.currentUser||!auth.currentUser.isAnonymous||!enrollment?.classId||!enrollment?.studentId)return null;
  const e=enrollment,uid=auth.currentUser.uid;let panel,kind,topic;
  if(current==='flashcards'&&active?.flash&&!active.assigned&&!active.preview&&active.cat===e.cat){
   panel=app.querySelector('.flash-panel #flipCard,.opw-study,.as-study,.wl-study .wl-flip,.mt-demo #mtFlip,.mt-demo .mt-card');kind='vocab';topic=(active.unit?active.unit+' · ':'')+(active.asLesson||active.title||active.letters||'Flashcards');
  }else if(['startersWordlist','moversWordlist','flyersWordlist','ketWordlist','petWordlist'].includes(current)){
   panel=app.querySelector('.wl-study .wl-flip');kind='vocab';topic=({startersWordlist:'Starters',moversWordlist:'Movers',flyersWordlist:'Flyers',ketWordlist:'KET',petWordlist:'PET'}[current])+' Wordlist · '+(app.querySelector('.wl-toolbar strong,.wl-toolbar h2,.wl-head h2,h2')?.textContent||app.querySelector('h1')?.textContent||'Luyện từ vựng');
  }else if(current==='category'&&courseId===e.cat&&['grammar','vocab'].includes(selectedMode)){
   panel=app.querySelector('.g6-theory');kind=selectedMode;topic=(selectedMode==='vocab'?'Word Families · ':'')+(panel?.querySelector('h1')?.textContent||'');
  }else if(current==='category'&&courseId===e.cat&&courseId==='grade9'&&selectedMode==='grammarTopics'){
   panel=app.querySelector('#g9PracticeForm,#g9ReviewForm')||(g9Part==='theory'&&G9_TOPIC_LEARNING.has(g9Topic)?app.querySelector('.g9-topic-content'):null);
   kind='grammar';topic=panel?.querySelector('h2')?.textContent;
  }else if(current==='quiz'&&draft&&active&&!active.assigned&&!active.preview&&active.cat===e.cat&&['grammar','vocab'].includes(active.section)&&!isTask(active)){
   panel=app.querySelector('.question');kind=active.section;topic=active.title;
  }
  if(!panel||!kind)return null;
  topic=String(topic|| (kind==='vocab'?'Luyện từ vựng':'Luyện ngữ pháp')).trim().slice(0,180);
  return {key:[uid,e.classId,e.studentId,current,kind,topic].join('|'),cid:e.classId,sid:e.studentId,uid,program:e.cat,kind,topic};
 }catch(_){return null;}
}
const owner=c=>!!(isStudent()&&auth?.currentUser?.uid===c.uid&&enrollment?.studentId===c.sid&&enrollment?.classId===c.cid);
function banner(state){
 if(!context()){app.querySelector('#nmStudyNotice')?.remove();return;}
 let el=app.querySelector('#nmStudyNotice');
 if(!el){el=document.createElement('p');el.id='nmStudyNotice';el.style.cssText='font-size:.85rem;color:#365344;background:#edf3ea;padding:10px 13px;border-radius:9px;margin:0 0 12px';app.prepend(el);}
 const text='Nhật ký học tập: thời gian tự học trong trang được lưu cho giáo viên. Tạm dừng khi rời trang hoặc không tương tác 3 phút. '+state;
 if(el.textContent!==text)el.textContent=text;
}
const tr=makeTracker({
 now:()=>performance.now(),owner,status:banner,
 start:async c=>{if(!owner(c))throw Error('Phiên đã đổi');const ref=api.doc(api.collection(db,'classes',c.cid,'students',c.sid,'studySessions'));await api.setDoc(ref,{program:c.program,kind:c.kind,topic:c.topic,ownerUid:c.uid,startedAt:api.serverTimestamp(),lastSeenAt:api.serverTimestamp(),activeSeconds:0,status:'active',endedAt:null,reason:''});return ref;},
 progress:(ref,seconds,final,reason)=>api.updateDoc(ref,{activeSeconds:seconds,lastSeenAt:api.serverTimestamp(),status:final?'ended':'active',endedAt:final?api.serverTimestamp():null,reason:final?reason:''})
});
let suspended=false;
const visible=()=>!suspended&&!document.hidden&&(navigator.maxTouchPoints>0||document.hasFocus());
function sync(interaction=false){const c=context();tr.reconcile(c,visible(),interaction);banner(tr.status);}
let queued=false;
new MutationObserver(()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;sync();});}).observe(app,{childList:true,subtree:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)tr.stop('hidden');else sync();});
window.addEventListener('blur',()=>{if(navigator.maxTouchPoints===0)tr.stop('blur');});
window.addEventListener('focus',()=>sync());
window.addEventListener('pagehide',()=>{suspended=true;tr.stop('pagehide');});
window.addEventListener('pageshow',()=>{suspended=false;sync();});
for(const type of ['pointerdown','keydown','scroll','touchstart'])document.addEventListener(type,e=>{if(app.contains(e.target)||e.target===document)sync(true);},{capture:true,passive:true});
setInterval(()=>sync(),10000);sync();
})();
