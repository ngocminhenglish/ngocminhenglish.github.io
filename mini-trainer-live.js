/* Private Mini Trainer Test 1. Sources/keys never go in GitHub.
   Uses existing assignment, result, deadline and integrity infrastructure. */
(function(){
'use strict';
const hali=typeof window.haliCanOpenCode==='function', HASH='cc18e7bf671386795e0afa1c435dbc9b856ade8981c6867c8f563088caba7802', PREFIX='Mini Trainer Starters Test 1', ID='mini-t1-', LIMIT=240000;
const cat='starters', key=w=>String(w?.id||'').startsWith(ID), task=w=>!!w?.stations?.[0]?.miniTask;
const permitted=()=>hali?window.haliCanOpenCode(cat,'vocab'):canProgram(cat);
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
const coll=kind=>api.collection(db,'cambridgeMiniTrainer','test1',kind);
const ref=(kind,id)=>api.doc(coll(kind),id);
const parts=s=>{const a=[];for(let i=0;i<s.length;i+=LIMIT)a.push(s.slice(i,i+LIMIT));return a;};
const records=(id,s)=>parts(s).map((payload,index)=>({id:id+'-'+index,index,payload}));
const assets=t=>[...new Set([t.pic,t.bank,...(t.extra||[]),...(t.questions||[]).flatMap(q=>[q.pic,...(q.pics||[])]),t.audio?'track'+String(t.audio).padStart(2,'0'):null].filter(Boolean))];
const assert=x=>{if(!x)throw Error('Gói Mini Trainer Test 1 không hợp lệ hoặc chưa đủ dữ liệu.');};
const rowBase=(id,title,section,group)=>({id:ID+id,cat,section,cambridgeBook:'mini-trainer',cambridgeTest:1,title:PREFIX+' · '+title,unit:PREFIX+' · '+group});
let metadata=null,wordData=null,owner='',loadJob=null;
function reset(){metadata=null;wordData=null;owner='';loadJob=null;worksheets=worksheets.filter(w=>!key(w));}
async function registerStaff(){
 if(!isStaff()||!permitted())throw Error('Không có quyền Starters.');
 if(hali&&!isAdmin()){
  const c=cloud.classes.find(c=>c.active&&!c.archived&&catForProgram(c.program)===cat&&canManage(c.id));
  if(!c)throw Error('Chưa được phân công lớp Starters');
  const r=api.doc(db,'miniTrainerAccess',cloud.user.uid),s=await api.getDocFromServer(r);
  if(!s.exists()||s.data().cid!==c.id)await api.setDoc(r,{cid:c.id});
 }
}
function rows(meta){
 const all=meta.tasks;
 const make=(id,title,group,ts)=>({...rowBase(id,title,hali?'exam':'unit',group),stations:ts.map(t=>({name:t.name,miniTask:t,miniAssets:Object.fromEntries(assets(t).map(k=>[k,meta.counts[k]])),questions:t.questions.map(q=>({q:q.q,a:q.a[0],type:'text'}))}))});
 const exam=all.filter(t=>t.group==='Exam Practice'), training=all.filter(t=>t.group==='Training'&&t.questions.length);
 return [make('listening','Listening (20 câu)','Exam Practice',exam.filter(t=>/^l[1-4]$/.test(t.id))),make('reading','Reading & Writing (25 câu)','Exam Practice',exam.filter(t=>/^r[1-5]$/.test(t.id))),...training.map(t=>make(t.id,t.name,'Training',[t]))];
}
function putRows(){
 worksheets=worksheets.filter(w=>!key(w));
 if(metadata&&isStaff()&&permitted())worksheets.push(...rows(metadata));
 if(wordData&&permitted())worksheets.push({...rowBase('words','Từ vựng Test 1','vocab','Từ vựng'),stations:[],flash:wordData.vocab});
}
async function readKind(kind,prefix){
 const snap=await api.getDocsFromServer(coll(kind));
 const entries=snap.docs.filter(d=>d.id.startsWith(prefix+'-')).map(d=>d.data()).sort((a,b)=>a.index-b.index);
 if(!entries.length)return null;assert(entries.every((e,i)=>e.index===i&&typeof e.payload==='string'));return JSON.parse(entries.map(e=>e.payload).join(''));
}
async function load(){
 if(!cloud.ready||!permitted())return false;if(!hali&&isStudent()&&!await verifyMember(true))return false;
 const uid=cloud.user?.uid||auth.currentUser?.uid;
 if(!uid)return false;
 if(owner!==uid){reset();owner=uid;}
 if(loadJob)return loadJob;
 const capture=uid;
 const job=(async()=>{
  // Vocab is isolated, tasks are never requested by a learner.
  if(!wordData){const d=await readKind('learning','vocab');if(d){assert(d.hash===HASH&&d.test===1&&d.vocab?.length===88);wordData=d;}}
  if(isStaff()&&!metadata){
   await registerStaff();
   const s=await api.getDocFromServer(ref('tasks','catalog-0'));
   if(s.exists()){const d=JSON.parse(s.data().payload);assert(d.hash===HASH&&d.test===1&&d.tasks?.length===41);metadata=d;}
  }
  if(owner!==capture||!permitted()){reset();return false;}
  putRows();return !!metadata||!!wordData;
 })();
 loadJob=job;
 try{return await job;}finally{if(loadJob===job)loadJob=null;}
}
function panel(){
 if(!isAdmin()||app.querySelector('#miniLiveImport'))return;
 app.insertAdjacentHTML('beforeend','<section class="panel" id="miniLiveImport"><h3>Đồng bộ Mini Trainer Starters – Test 1</h3><p>Training và Exam Practice, 88 flashcards. Chỉ nhập gói riêng Test 1; không thay đổi dữ liệu cũ.</p><label class="field">Tệp JSON riêng<input type="file" id="miniLiveFile" accept=".json,application/json"></label><button type="button" class="btn yellow" id="miniLiveSync" disabled>Đồng bộ Mini Trainer Test 1</button> <button type="button" class="btn light" id="miniLiveVerify">Kiểm tra dữ liệu đã lưu</button><p id="miniLiveStatus" role="status"></p></section>');
 const p=app.querySelector('#miniLiveImport'),f=p.querySelector('#miniLiveFile'),b=p.querySelector('#miniLiveSync'),s=p.querySelector('#miniLiveStatus');
 f.onchange=()=>{b.disabled=!f.files?.[0];s.textContent=f.files?.[0]?'Sẵn sàng đồng bộ tệp đã chọn.':'';};
 const report=x=>{s.textContent=x;};
 const verified=()=>report('ĐÃ ĐỒNG BỘ VÀ KIỂM TRA TEST 1: 41 hoạt động, 160 câu tự chấm, 88 flashcards. Test 2 không được nhập.');
 const verify=p.querySelector('#miniLiveVerify');
 if(verify)verify.onclick=async()=>{
  if(!isAdmin())return;verify.disabled=f.disabled=b.disabled=true;
  try{
   await load();assert(metadata&&wordData);
   const media={},ids=Object.keys(metadata.counts);
   for(let i=0;i<ids.length;i+=2){
    if(!isAdmin())throw Error('Không còn quyền quản trị.');
    const next=ids.slice(i,i+2),values=await Promise.all(next.map(k=>getAsset('tasks',k,metadata.counts[k])));
    next.forEach((k,j)=>media[k]=values[j]);report('Đang kiểm tra hình và audio: '+Math.min(i+2,ids.length)+'/'+ids.length+' mục…');
   }
   assert(Object.entries(wordData.media).every(([k,v])=>media[k]===v));
   const raw=JSON.stringify({format:metadata.format,book:metadata.book,test:metadata.test,source:metadata.source,tasks:metadata.tasks,vocab:wordData.vocab,media});
   assert(await digest(new TextEncoder().encode(raw))===HASH);putRows();verified();
  }catch(e){console.error(e);report('Chưa xác minh đủ: '+(e.message||'Hãy nhập lại gói riêng.'));}
  finally{verify.disabled=f.disabled=false;b.disabled=!f.files?.[0];}
 };
 b.onclick=async()=>{
  if(!isAdmin()||!f.files?.[0])return;b.disabled=f.disabled=true;
  try{
   report('Đang kiểm tra SHA-256 của gói…');
   const bytes=await f.files[0].arrayBuffer();assert(await digest(bytes)===HASH);
   const d=window.MiniTrainerPreview.validate(JSON.parse(new TextDecoder().decode(bytes)));
   assert(d.tasks.length===41&&d.vocab.length===88&&d.test===1);
   const counts={};let mediaRecords=[];
   for(const [k,v] of Object.entries(d.media)){const rs=records(k,v);counts[k]=rs.length;mediaRecords.push(...rs);}
   for(const t of d.tasks)assert(assets(t).every(k=>counts[k]));
   const meta={format:d.format,book:d.book,test:1,source:d.source,hash:HASH,tasks:d.tasks,counts};
   const vocab={format:d.format,book:d.book,test:1,source:d.source,hash:HASH,vocab:d.vocab,media:Object.fromEntries(d.vocab.filter(w=>w.pic).map(w=>[w.pic,d.media[w.pic]]))};
   const catalog=records('catalog',JSON.stringify(meta));assert(catalog.length===1);
   const learning=records('vocab',JSON.stringify(vocab));
   const checkAdmin=()=>{if(!isAdmin())throw Error('Không còn quyền quản trị.');};
   async function prepare(kind,rs){
    const missing=[];
    for(let i=0;i<rs.length;i+=6){
     checkAdmin();
     await Promise.all(rs.slice(i,i+6).map(async exp=>{
      let doc;
      for(let attempt=0;attempt<3;attempt++){try{doc=await api.getDocFromServer(ref(kind,exp.id));break;}catch(e){if(attempt===2)throw e;}}
      if(!doc.exists()){missing.push(exp);return;}
      const r=doc.data();if(r.index!==exp.index||r.payload!==exp.payload)throw Error('Có dữ liệu khác trong kho riêng. Không ghi đè.');
     }));
     report('Đang đối chiếu '+kind+': '+Math.min(i+6,rs.length)+'/'+rs.length+' phần…');
    }
    return missing.sort((a,b)=>rs.indexOf(a)-rs.indexOf(b));
   }
   async function write(kind,rs){
    let done=0;for(let i=0;i<rs.length;i+=12){checkAdmin();const batch=api.writeBatch(db);const chunk=rs.slice(i,i+12);
     for(const r of chunk)batch.set(ref(kind,r.id),{index:r.index,payload:r.payload});
     await batch.commit();done+=chunk.length;report('Đang đồng bộ '+kind+': '+done+'/'+rs.length+' phần…');
    }
   }
   const taskRecords=[...mediaRecords,...catalog];
   const missingTasks=await prepare('tasks',taskRecords),missingWords=await prepare('learning',learning);
   // Publish metadata last, after every asset has been written successfully.
   await write('tasks',missingTasks.filter(r=>!r.id.startsWith('catalog-')));
   await write('learning',missingWords);
   await write('tasks',missingTasks.filter(r=>r.id.startsWith('catalog-')));
   report('Đang đọc lại và đối chiếu dữ liệu đã lưu…');
   assert((!missingTasks.length||!(await prepare('tasks',taskRecords)).length)&&(!missingWords.length||!(await prepare('learning',learning)).length));
   metadata=meta;wordData=vocab;owner=cloud.user.uid;putRows();
   verified();
   toast('Đã đồng bộ Mini Trainer Test 1.');
  }catch(e){console.error(e);report('Chưa đồng bộ: '+(e.message||'Vui lòng thử lại.'));b.disabled=f.disabled=false;}
 };
}
async function getAsset(kind,key,count,cid,aid){
 const chunk=await Promise.all(Array.from({length:count},async(_,i)=>{const r=kind==='assignment'?api.doc(db,'classes',cid,'assignments',aid,'miniMedia',key+'-'+i):ref('tasks',key+'-'+i);for(let n=0;n<3;n++){try{return await api.getDocFromServer(r);}catch(e){if(n===2||e.code==='permission-denied')throw e;}}}));
 assert(chunk.every((s,i)=>s.exists()&&s.data().index===i&&typeof s.data().payload==='string'));
 const data=chunk.map(s=>s.data().payload).join('');
 assert(/^data:(image\/jpeg|audio\/mpeg);base64,[A-Za-z0-9+/=]+$/.test(data));return data;
}
async function mediaFor(w){
 const counts=Object.assign({},...w.stations.map(s=>s.miniAssets));
 const map={};const kind=w.assigned&&!w.preview?'assignment':'tasks';
 if(kind==='tasks')await registerStaff();
 const ids=Object.keys(counts);
 for(let i=0;i<ids.length;i+=6)await Promise.all(ids.slice(i,i+6).map(async id=>{map[id]=await getAsset(kind,id,counts[id],w.cid,w.id);}));
 return map;
}
async function publishMini(w,cid,deadline){
 const c=getClass(cid);
 if(!isStaff()||!canManage(cid)||!c?.active||c.archived||catForProgram(c.program)!==cat)throw Error('Chỉ giao cho lớp Starters được phân công.');
 const media=await mediaFor(w);if(!canManage(cid)||!getClass(cid)?.active)throw Error('Quyền lớp đã thay đổi.');
 const assignment=api.doc(api.collection(db,'classes',cid,'assignments')),batch=api.writeBatch(db),body={...buildAssignmentRecord(w,cid),dueAt:deadline??null};
 let size=new TextEncoder().encode(JSON.stringify(body)).length;
 batch.set(assignment,body);
 for(const [k,v] of Object.entries(media))for(const r of records(k,v)){
  size+=r.payload.length+200;batch.set(api.doc(db,'classes',cid,'assignments',assignment.id,'miniMedia',r.id),{index:r.index,payload:r.payload});
 }
 if(size>8800000)throw Error('Bài vượt giới hạn dữ liệu của một lần giao.');
 await batch.commit();return assignment;
}
const origBulk=bulkPublishAssignments;
bulkPublishAssignments=async function(ws,cid,deadline){
 if(!ws.some(task))return origBulk(ws,cid,deadline);
 let done=0;
 for(const w of ws){try{if(task(w)){await publishMini(w,cid,deadline);done++;}else{const r=await origBulk([w],cid,deadline);done+=r.done;if(r.error)return {done,total:ws.length,error:r.error};}}catch(e){return {done,total:ws.length,error:e};}}
 return {done,total:ws.length};
};
const origPublish=publishAssignment;
publishAssignment=async function(w,cid,deadline){return task(w)?publishMini(w,cid,deadline):origPublish(w,cid,deadline);};
const origSource=assignmentSource,origLabel=assignmentSourceLabel,origLesson=asLessonName;
assignmentSource=function(w){return task(w)?(w.unit.endsWith('Training')?'miniTraining':'miniExam'):origSource(w);};
assignmentSourceLabel=function(s){return s==='miniTraining'?'Mini Trainer Test 1 · Training':s==='miniExam'?'Mini Trainer Test 1 · Exam Practice':origLabel(s);};
asLessonName=function(w){return task(w)?(w.unit.endsWith('Training')?'Training · ':'Exam Practice · ')+w.title.slice(PREFIX.length+3):origLesson(w);};
const origRole=checkRole;
checkRole=async function(u){reset();await origRole(u);if(isStaff()&&permitted())try{await load();}catch(e){console.warn('Mini Trainer',e)}};
const origRefresh=refreshStaff;
refreshStaff=async function(){await origRefresh();if(isStaff()&&permitted())try{await load();}catch(e){console.warn('Mini Trainer',e)}};
const origAccount=account;
account=function(){origAccount();panel();};
const origIntro=intro;
intro=function(){origIntro();if(!task(active))return;const f=app.querySelector('#begin');if(!f)return;for(const ul of f.querySelectorAll('ul'))ul.innerHTML='<li>Hoàn thành tất cả câu hỏi trước khi nộp.</li><li>Chỉ nộp một lần; kết quả và đáp án hiện sau khi nộp thành công.</li>';};
const originalQuiz=quiz;
quiz=async function(){
 const w=active;
 if(!task(w))return originalQuiz();
 const can=()=>active===w&&current==='quiz'&&(!w.assigned||w.preview||(hali?!!haliIntegrity?.running:!!integrity?.running))&&(!w.assigned||w.preview||!deadlineExpired(w));
 if(!w.assigned&&!isStaff())return route(hali?'classInbox':'myAssignments');
 if(!can())return route(hali?'haliLocked':'locked');
 const d=draft;
 app.innerHTML='<section class="panel"><h2>'+esc(w.title)+'</h2><p>Đang tải hình và âm thanh của bài được giao…</p><div id="miniLiveQuiz"></div></section>';
 const mount=app.querySelector('#miniLiveQuiz');
 try{
  const media=await mediaFor(w);
  if(!can()||!mount.isConnected)return;
  mount.parentElement.querySelector('p').textContent=d.name+' · '+d.className;
  const data={format:'mini-trainer-private-preview-v1',test:1,source:'Cambridge University Press / UCLES · Pre A1 Starters Mini Trainer',tasks:w.stations.map(s=>s.miniTask),vocab:[],media};
  window.MiniTrainerPreview.mount(mount,data,{mode:'assignment',can,submit:async (score,detail)=>{
   if(!can())throw Error('Phiên làm bài đã khóa hoặc hết hạn.');
   const r={attempt:d.attempt,name:d.name,className:d.className,title:w.title,wid:w.id,score,total:numQ(w),date:new Date().toISOString(),minutes:Math.max(1,Math.round((Date.now()-d.started)/60000)),detail};
   if(!w.assigned||w.preview){lastResult={...r,preview:true};route('success');return;}
   await submitAssigned(r);
  }});
 }catch(e){if(mount.isConnected&&can()){mount.innerHTML='<p role="alert">'+esc(e.message||'Không tải được học liệu.')+'</p><button class="btn light" id="miniRetry">Thử tải lại</button>';mount.querySelector('#miniRetry').onclick=()=>quiz();}}
};
const origSuccess=success;
success=function(){origSuccess();const r=lastResult;if(!r?.title?.startsWith(PREFIX)||!r.detail?.length)return;
 app.insertAdjacentHTML('beforeend','<section class="panel"><h2>Chi tiết đáp án</h2>'+r.detail.map(q=>'<div class="test-question '+(q.correct?'correct':'wrong')+'"><strong>'+esc(q.question)+'</strong><span>'+(q.correct?'✓ Đúng':'✗ Sai')+'</span><span>Em trả lời: '+esc(q.answer)+'</span><span>Đáp án: '+esc(q.expected)+'</span></div>').join('')+'</section>');
};
const origFlash=flashcards;
flashcards=function(){
 if(!key(active)||!active.flash)return origFlash();
 const w=active;if(!permitted()||!wordData)return route('library');
 app.innerHTML='<button type="button" class="back" data-page="category">‹ Quay lại Test 1</button><div id="miniWords"></div>';
 const mount=app.querySelector('#miniWords'),logo=document.querySelector(hali?'.hali-logo':'.nm-logo')?.src||document.querySelector('header img')?.src||'';
 window.MiniTrainerPreview.mount(mount,{...wordData,tasks:[]},{mode:'vocab',logo,can:()=>permitted()&&active===w&&mount.isConnected});
};
async function manual(id,back){
 if(!isStaff()||!permitted()||!metadata)return;
 const t=metadata.tasks.find(x=>x.id===id&&!x.questions.length);if(!t)return;
 const w={stations:[{miniAssets:Object.fromEntries(assets(t).map(k=>[k,metadata.counts[k]]))}]};
 app.innerHTML='<button class="back" id="miniManualBack">‹ Quay lại Test 1</button><div id="miniManual">Đang tải hình…</div>';
 app.querySelector('#miniManualBack').onclick=back;
 const mount=app.querySelector('#miniManual');
 try{const media=await mediaFor(w);if(!mount.isConnected||!isStaff()||!permitted())return;
 window.MiniTrainerPreview.mount(mount,{...metadata,tasks:[t],vocab:[],media},{mode:'manual',can:()=>isStaff()&&permitted()&&mount.isConnected});
 }catch(e){if(mount.isConnected)mount.textContent='Không tải được học liệu: '+e.message;}
}
window.MiniTrainerLive={load,panel,manual,manualRows:()=>metadata?.tasks.filter(t=>!t.questions.length)||[],ready:()=>!!metadata,wordsReady:()=>!!wordData};
})();
