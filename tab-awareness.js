/* NgocMinh English: report-only tab and window awareness.
   For receiving classes 6–9, switching away never mutates attempts, answers, integrity.running or routes. Other classes keep the pre-existing lock.
   A fresh log is created for each contiguous absence; returning only adds
   duration/return time to that specific log. Server rules must permit these
   two narrowly scoped operations. A denied write is shown as not sent.
*/
(function(){
'use strict';
const MAX_MS=7*24*3600*1000;
function formatDuration(ms){
 if(!Number.isFinite(ms)||ms<0)return 'không xác định được thời lượng';
 if(ms<1000)return 'dưới 1 giây';
 const seconds=Math.floor(ms/1000),d=Math.floor(seconds/86400),h=Math.floor(seconds%86400/3600),m=Math.floor(seconds%3600/60),s=seconds%60;
 return [d?d+' ngày':'',h?h+' giờ':'',m?m+' phút':'',s?s+' giây':''].filter(Boolean).join(' ');
}
function buildTracker({getContext,valid,clock,create,complete,show,schedule,cancel}){
 let pending=null,latest=0;
 function start(r){
  if(r.started)return;
  r.started=true;
  if(r.timer!=null){cancel(r.timer);r.timer=null;}
  r.saved=Promise.resolve().then(()=>create(r)).then(ref=>({ref})).catch(error=>({error}));
 }
 function leave(reason){
  const ctx=getContext();
  if(!ctx)return;
  if(pending&&!valid(pending.ctx,ctx)){
   if(pending.timer!=null)cancel(pending.timer);
   pending=null;
  }
  if(pending){
   if(reason==='hidden'&&!pending.started){pending.reason='hidden';start(pending);}
   return;
  }
  const r={ctx,reason,left:clock(),id:++latest,started:false,timer:null};
  pending=r;
  if(reason==='hidden')start(r);
  else r.timer=schedule(()=>start(r),150);
 }
 function returned(){
  const r=pending;if(!r)return;
  pending=null;
  const ms=Math.round(clock()-r.left);r.duration=Number.isFinite(ms)&&ms>=0&&ms<=MAX_MS?ms:null;
  start(r);
  show(r,'sending',r.id);
  r.saved.then(async result=>{
   if(result.error)throw result.error;
   if(r.duration===null){show(r,'unknown',r.id);return;}
   await complete(r,result.ref);
   show(r,'sent',r.id);
  }).catch(error=>{console.warn('Chưa gửi được nhật ký rời bài:',error?.code||error?.message||'write failed');show(r,'failed',r.id);});
 }
 return {leave,returned,reason:()=>pending?.reason||null};
}
if(window.NM_TAB_AWARENESS_TEST===true)window.NMTabAwarenessTest={buildTracker,formatDuration,MAX_MS};
if(window.NM_TAB_AWARENESS_TEST_ONLY===true)return;
let warning=null,visibleId=0;
const sameSession=c=>!!c&&isStudent()&&auth.currentUser?.isAnonymous&&auth.currentUser.uid===c.uid&&enrollment?.classId===c.cid&&enrollment?.studentId===c.sid;
const currentContext=()=>{
 if(!examActive()||!tabReportOnlyAssigned()||!isStudent()||!auth.currentUser?.isAnonymous||!enrollment)return null;
 const i=integrity;
 if(i.cid!==enrollment.classId||i.sid!==enrollment.studentId)return null;
 return {cid:i.cid,aid:i.aid,sid:i.sid,uid:auth.currentUser.uid,name:enrollment.name,className:enrollment.className,attempt:i};
};
const sameAttempt=(a,b)=>a&&b&&a.attempt===b.attempt&&a.cid===b.cid&&a.aid===b.aid&&a.sid===b.sid&&a.uid===b.uid;
function mountWarning(){
 const node=app.querySelector('#nmTabWarning');
 if(!warning||!sameAttempt(warning.r.ctx,currentContext())){node?.remove();return;}
 const {r,state}=warning,
  action=r.reason==='hidden'?'rời tab':'rời cửa sổ làm bài',
  time=r.duration===null?'không xác định được thời lượng':formatDuration(r.duration);
 const statement=r.duration===null?'Bạn đã '+action+'.':'Bạn đã '+action+' '+time+'.';
 const message=state==='sent'?'Thông báo này đã được gửi đến cho giáo viên của bạn.':state==='failed'?'Chưa gửi được thông báo cho giáo viên của bạn. Bạn vẫn có thể tiếp tục làm bài.':state==='unknown'?'Hệ thống đã gửi thông báo nhưng chưa xác định được thời lượng.':'Thông báo này sẽ được gửi đến cho giáo viên của bạn.';
 const box=node||document.createElement('section');
 box.id='nmTabWarning';box.className='notice nm-tab-awareness';box.setAttribute('role','status');box.setAttribute('aria-live','polite');
 box.innerHTML='<div><strong>'+esc(statement)+'</strong> <span>'+esc(message)+'</span></div><button type="button" class="btn light small" aria-label="Đóng cảnh báo">Đóng</button>';
 box.querySelector('button').onclick=()=>{warning=null;box.remove();};
 if(!node)app.prepend(box);
}
const tracker=buildTracker({
 getContext:currentContext,valid:sameAttempt,clock:()=>Date.now(),
 schedule:(fn,ms)=>setTimeout(fn,ms),cancel:id=>clearTimeout(id),
 create:async r=>{
  if(!sameSession(r.ctx))throw Error('Phiên học sinh đã thay đổi.');
  const c=r.ctx,ref=api.doc(api.collection(db,'classes',c.cid,'assignments',c.aid,'violations'));
  await api.setDoc(ref,{studentId:c.sid,name:c.name,className:c.className,reason:r.reason,flaggedAt:api.serverTimestamp(),reportOnly:true});
  return ref;
 },
 complete:async(r,ref)=>{
  if(!sameSession(r.ctx))throw Error('Phiên học sinh đã thay đổi.');
  await api.updateDoc(ref,{returnedAt:api.serverTimestamp(),durationMs:r.duration});
 },
 show:(r,state,id)=>{
  if(id<visibleId||!sameAttempt(r.ctx,currentContext()))return;
  if(id===visibleId&&warning===null&&state!=='sending')return;
  visibleId=id;warning={r,state};mountWarning();
 }
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){tracker.leave('hidden');}
 else if(tracker.reason()==='hidden'||document.hasFocus())tracker.returned();
});
window.addEventListener('blur',()=>{
 if(!('ontouchstart' in window)&&!window.NM_SUBMIT_CONFIRM)tracker.leave('blur');
});
window.addEventListener('focus',()=>{
 if(!document.hidden)tracker.returned();
});
const quizBefore=quiz;
quiz=function(){quizBefore();mountWarning();};
const css=document.createElement('style');
css.textContent='.nm-tab-awareness{display:flex;align-items:center;justify-content:space-between;gap:12px;background:#fff2ce!important;border:1px solid #e3c17e!important;color:#754b19!important;margin:0 0 12px;padding:12px 16px!important;border-radius:10px}.nm-tab-awareness strong{display:block;margin-bottom:4px}.nm-tab-awareness .btn{flex:none}@media(max-width:540px){.nm-tab-awareness{align-items:flex-start;gap:8px;padding:10px!important}.nm-tab-awareness .btn{padding:7px 9px}}';
document.head.append(css);
})();
