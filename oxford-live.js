/* Oxford Starters: private learning and exam bank, using the existing class assignment infrastructure. No source material or answer key is stored in GitHub. */
(function(){
'use strict';
const hali=typeof window.haliCanOpenCode==='function', cat='starters', PREFIX='Oxford Starters Test', ID='oxford-starters-', LIMIT=240000;
const HASH={1:'f67784fbfacebde7c435c27445f0a052f2858bb727986b6a01ab255a391b8c9c',2:'aaeb255340fba452efbdd3d1d81d9299332f61751e1b47d759c44d4a86d363fc',3:'157868a8a2ef8944f6c5b06016625d3a103254279164e8b0e6d42bd103a5d7a0',4:'cd5011f09fd6fa0126f1ede40aa52a090ff66fa44b5efba0e4957afa290b4238'};
const validTest=t=>Object.hasOwn(HASH,t), key=w=>String(w?.id||'').startsWith(ID), task=w=>!!w?.stations?.[0]?.oxTask;
const permitted=()=>hali?!!window.haliCanOpenCode(cat,'vocab'):canProgram(cat);
const assert=(x,msg='Gói Oxford Starters không hợp lệ hoặc thiếu dữ liệu.')=>{if(!x)throw Error(msg);};
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
const coll=(n,k)=>api.collection(db,'cambridgeOxfordStarters','test'+n,k);
const ref=(n,k,id)=>api.doc(coll(n,k),id);
const records=(id,s)=>{const a=[];for(let i=0;i<s.length;i+=LIMIT)a.push({id:id+'-'+a.length,index:a.length,payload:s.slice(i,i+LIMIT)});return a;};
const assets=t=>[...new Set([t.pic,t.bank,...(t.extra||[]),...(t.questions||[]).flatMap(q=>[q.pic,...(q.pics||[])]),t.audio?'track'+String(t.audio).padStart(2,'0'):null].filter(Boolean))];
const name=n=>PREFIX+' '+n;
let metadata={},wordData={},owner='',loading={};
function reset(){metadata={};wordData={};loading={};owner='';worksheets=worksheets.filter(w=>!key(w));}
async function registerStaff(){
 if(!isStaff()||!permitted())throw Error('Không có quyền Starters.');
 if(hali&&!isAdmin()){
  const c=cloud.classes.find(c=>c.active&&!c.archived&&catForProgram(c.program)===cat&&canManage(c.id));
  if(!c)throw Error('Chưa được phân công lớp Starters');
  const r=api.doc(db,'miniTrainerAccess',cloud.user.uid),s=await api.getDocFromServer(r);
  if(!s.exists()||s.data().cid!==c.id)await api.setDoc(r,{cid:c.id});
 }
}
const rowBase=(n,id,title,section,group)=>({id:ID+n+'-'+id,cat,section,cambridgeBook:'oxford',cambridgeTest:n,title:name(n)+' · '+title,unit:name(n)+' · '+group});
function rows(n,m){
 const make=(id,title,ts)=>({...rowBase(n,id,title,hali?'exam':'unit','Exam Practice'),stations:ts.map(t=>({name:t.name,oxTest:n,oxTask:t,oxAssets:Object.fromEntries(assets(t).map(k=>[k,m.counts[k]])),questions:t.questions.map(q=>({q:q.q,a:q.a[0],type:'text'}))}))});
 return [make('listening','Listening (20 câu)',m.tasks.filter(t=>/^l[1-4]$/.test(t.id))),make('reading','Reading & Writing (25 câu)',m.tasks.filter(t=>/^r[1-5]$/.test(t.id)))];
}
function putRows(){
 worksheets=worksheets.filter(w=>!key(w));
 if(!permitted())return;
 for(const n of [1,2,3,4]){
  if(metadata[n]&&isStaff())worksheets.push(...rows(n,metadata[n]));
  if(wordData[n])worksheets.push({...rowBase(n,'words','Từ vựng','vocab','Từ vựng'),stations:[],flash:wordData[n].vocab});
 }
}
async function get(n,k,id){return api.getDocFromServer(ref(n,k,id));}
async function readWords(n){
 const snap=await api.getDocsFromServer(coll(n,'learning'));
 const chunks=snap.docs.filter(s=>s.id.startsWith('vocab-')).map(s=>s.data()).sort((a,b)=>a.index-b.index);
 if(!chunks.length)return null;assert(chunks.every((x,i)=>x.index===i&&typeof x.payload==='string'));return JSON.parse(chunks.map(x=>x.payload).join(''));
}
async function load(n){
 if(!cloud.ready||!permitted())return false;
 if(!hali&&isStudent()&&!await verifyMember(true))return false;
 const uid=cloud.user?.uid||auth.currentUser?.uid;if(!uid)return false;
 if(owner!==uid){reset();owner=uid;}
 if(!validTest(n))return false;
 if(loading[n])return loading[n];
 const capture=uid;
 const job=(async()=>{
  const w=wordData[n]||await readWords(n);
  if(w)assert(w.hash===HASH[n]&&w.test===n&&w.vocab?.length===50);
  let m=metadata[n];
  if(isStaff()&&!m){
   await registerStaff();
   const s=await get(n,'tasks','catalog-0');
   if(s.exists()){m=JSON.parse(s.data().payload);assert(m.hash===HASH[n]&&m.test===n&&m.tasks?.length===10);}
  }
  if(owner!==capture||!permitted())return false;
  if(w)wordData[n]=w;if(m&&isStaff())metadata[n]=m;
  putRows();return !!w||!!m;
 })();
 loading[n]=job;
 try{return await job;}finally{if(loading[n]===job)delete loading[n];}
}
async function loadAll(){for(const n of [1,2,3,4])await load(n);}
async function importData(file,report){
 assert(isAdmin(),'Chỉ quản trị được đồng bộ.');
 const bytes=await file.arrayBuffer(),hash=await digest(bytes);
 const d=window.OxfordStartersPreview.validate(JSON.parse(new TextDecoder().decode(bytes))),n=d.test;
 assert(hash===HASH[n]&&d.tasks.length===10&&d.vocab.length===50);
 const counts={},mediaRecords=[];
 for(const [k,v] of Object.entries(d.media)){const rs=records(k,v);counts[k]=rs.length;mediaRecords.push(...rs);}
 for(const t of d.tasks)assert(assets(t).every(k=>counts[k]));
 const meta={format:d.format,book:d.book,test:n,source:d.source,hash,tasks:d.tasks,counts};
 const words={format:d.format,book:d.book,test:n,source:d.source,hash,vocab:d.vocab,media:Object.fromEntries(d.vocab.filter(w=>w.pic).map(w=>[w.pic,d.media[w.pic]]))};
 const catalog=records('catalog',JSON.stringify(meta));assert(catalog.length===1);
 const learning=records('vocab',JSON.stringify(words)),checkAdmin=()=>assert(isAdmin(),'Không còn quyền quản trị.');
 async function prepare(kind,rs){
  const missing=[];
  for(let i=0;i<rs.length;i+=10){checkAdmin();
   await Promise.all(rs.slice(i,i+10).map(async exp=>{
    const doc=await get(n,kind,exp.id);
    if(!doc.exists()){missing.push(exp);return;}
    const r=doc.data();assert(r.index===exp.index&&r.payload===exp.payload,'Kho riêng có dữ liệu khác, không ghi đè.');
   }));report(name(n)+' · đối chiếu '+kind+' '+Math.min(i+10,rs.length)+'/'+rs.length);
  }return missing;
 }
 async function write(kind,rs){
  for(let i=0;i<rs.length;i+=12){
   checkAdmin();const batch=api.writeBatch(db);for(const r of rs.slice(i,i+12))batch.set(ref(n,kind,r.id),{index:r.index,payload:r.payload});await batch.commit();
   report(name(n)+' · lưu '+kind+' '+Math.min(i+12,rs.length)+'/'+rs.length);
  }
 }
 const taskRecords=[...mediaRecords,...catalog],missingTasks=await prepare('tasks',taskRecords),missingWords=await prepare('learning',learning);
 await write('tasks',missingTasks.filter(r=>!r.id.startsWith('catalog-')));
 await write('learning',missingWords);
 await write('tasks',missingTasks.filter(r=>r.id.startsWith('catalog-')));
 assert(!(await prepare('tasks',taskRecords)).length&&!(await prepare('learning',learning)).length);
 metadata[n]=meta;wordData[n]=words;owner=cloud.user.uid;putRows();return n;
}
function panel(){
 if(!isAdmin()||app.querySelector('#oxfordImport'))return;
 app.insertAdjacentHTML('beforeend','<section class="panel" id="oxfordImport"><h3>Đồng bộ riêng Oxford Starters Test 1–4</h3><p>Chỉ quản trị được nhập đề, đáp án và audio. Chọn bốn tệp JSON riêng; không làm thay đổi Mini Trainer hoặc dữ liệu cũ.</p><label class="field">Gói JSON Oxford<input type="file" id="oxfordFiles" multiple accept=".json,application/json"></label><button class="btn yellow" type="button" id="oxfordSync" disabled>Đồng bộ Oxford</button> <button class="btn light" type="button" id="oxfordCheck">Kiểm tra kho học liệu</button><p id="oxfordStatus" role="status"></p></section>');
 const p=app.querySelector('#oxfordImport'),f=p.querySelector('#oxfordFiles'),b=p.querySelector('#oxfordSync'),v=p.querySelector('#oxfordCheck'),s=p.querySelector('#oxfordStatus'),report=x=>{s.textContent=x;};
 f.onchange=()=>{b.disabled=!f.files?.length;report(f.files?.length+' tệp sẵn sàng.');};
 const busy=x=>{v.disabled=f.disabled=x;b.disabled=x||!f.files?.length;};
 b.onclick=async()=>{if(!isAdmin())return;busy(true);const done=[];try{
  for(const file of f.files){const n=await importData(file,report);done.push(n);}
  report('ĐÃ ĐỒNG BỘ VÀ ĐỐI CHIẾU: Test '+done.sort().join(', ')+'. Mỗi Test: 45 câu tự chấm, Speaking, 50 flashcards.');
 }catch(e){report('Đã xác minh: '+(done.join(', ')||'chưa có')+'; chưa hoàn tất: '+e.message);console.error(e);}finally{busy(false);}};
 v.onclick=async()=>{if(!isAdmin())return;busy(true);try{const done=[];for(const n of [1,2,3,4]){
  await load(n);if(!metadata[n]||!wordData[n])continue;
  const m=metadata[n],w=wordData[n],media={};const ids=Object.keys(m.counts);
  for(let i=0;i<ids.length;i+=4){const ks=ids.slice(i,i+4);await Promise.all(ks.map(async k=>media[k]=await getAsset(n,'tasks',k,m.counts[k])));report('Kiểm tra Test '+n+' · '+Math.min(i+4,ids.length)+'/'+ids.length);}
  assert(Object.entries(w.media).every(([k,x])=>media[k]===x));
  done.push(n);
 }report('Test đã kiểm tra: '+(done.join(', ')||'chưa có')+' · '+done.length*45+' câu, '+done.length*50+' flashcards.');}catch(e){report('Chưa xác minh: '+e.message);}finally{busy(false);}};
}
async function getAsset(n,kind,k,count,cid,aid){
 assert(Number.isInteger(count)&&count>0&&count<100);
 const chunks=await Promise.all(Array.from({length:count},(_,i)=>{const r=kind==='assignment'?api.doc(db,'classes',cid,'assignments',aid,'oxfordMedia',k+'-'+i):ref(n,'tasks',k+'-'+i);return api.getDocFromServer(r);}));
 assert(chunks.every((s,i)=>s.exists()&&s.data().index===i&&typeof s.data().payload==='string'));const data=chunks.map(s=>s.data().payload).join('');
 assert(/^data:(image\/jpeg|audio\/mpeg);base64,[A-Za-z0-9+/=]+$/.test(data));return data;
}
async function mediaFor(w){
 const counts=Object.assign({},...w.stations.map(s=>s.oxAssets)),kind=w.assigned&&!w.preview?'assignment':'tasks',n=w.stations[0].oxTest,media={};
 assert(validTest(n));if(kind==='tasks')await registerStaff();
 const ids=Object.keys(counts);
 for(let i=0;i<ids.length;i+=4)await Promise.all(ids.slice(i,i+4).map(async k=>{media[k]=await getAsset(n,kind,k,counts[k],w.cid,w.id);}));
 return media;
}
async function publish(w,cid,deadline){
 const c=getClass(cid);
 if(!isStaff()||!canManage(cid)||!c?.active||c.archived||catForProgram(c.program)!==cat)throw Error('Chỉ giao cho lớp Starters được phân công.');
 const media=await mediaFor(w);if(!canManage(cid)||!getClass(cid)?.active)throw Error('Quyền lớp đã thay đổi.');
 const a=api.doc(api.collection(db,'classes',cid,'assignments')),batch=api.writeBatch(db),body={...buildAssignmentRecord(w,cid),dueAt:deadline??null};
 let size=new TextEncoder().encode(JSON.stringify(body)).length;batch.set(a,body);
 for(const [k,v] of Object.entries(media))for(const r of records(k,v)){size+=r.payload.length+200;batch.set(api.doc(db,'classes',cid,'assignments',a.id,'oxfordMedia',r.id),{index:r.index,payload:r.payload});}
 assert(size<8800000,'Bài vượt giới hạn dữ liệu giao một lần.');await batch.commit();return a;
}
const origBulk=bulkPublishAssignments;
bulkPublishAssignments=async function(ws,cid,deadline){
 if(!ws.some(task))return origBulk(ws,cid,deadline);let done=0;
 for(const w of ws){try{if(task(w)){await publish(w,cid,deadline);done++;}else{const r=await origBulk([w],cid,deadline);done+=r.done;if(r.error)return {done,total:ws.length,error:r.error};}}catch(e){return {done,total:ws.length,error:e};}}
 return {done,total:ws.length};
};
const origPublish=publishAssignment;
publishAssignment=async function(w,cid,deadline){return task(w)?publish(w,cid,deadline):origPublish(w,cid,deadline);};
const origSource=assignmentSource,origLabel=assignmentSourceLabel,origLesson=asLessonName;
assignmentSource=function(w){return task(w)?'oxfordExam':origSource(w);};
assignmentSourceLabel=function(s){return s==='oxfordExam'?'Oxford Starters Test':origLabel(s);};
asLessonName=function(w){return task(w)?w.title:origLesson(w);};
const origRole=checkRole;
checkRole=async function(u){reset();await origRole(u);if(isStaff()&&permitted())try{await loadAll();}catch(e){console.warn('Oxford Starters',e)}};
const origRefresh=refreshStaff;
refreshStaff=async function(){await origRefresh();if(isStaff()&&permitted())try{await loadAll();}catch(e){console.warn('Oxford Starters',e)}};
const origAccount=account;account=function(){origAccount();panel();};
const origIntro=intro;
intro=function(){origIntro();if(!task(active))return;const f=app.querySelector('#begin');if(f)for(const ul of f.querySelectorAll('ul'))ul.innerHTML='<li>Hoàn thành đủ tất cả câu hỏi rồi nộp một lần.</li><li>Điểm và đáp án hiện sau khi nộp thành công.</li>';};
const origQuiz=quiz;
quiz=async function(){
 const w=active;if(!task(w))return origQuiz();
 const can=()=>active===w&&current==='quiz'&&(!w.assigned||w.preview||(hali?!!haliIntegrity?.running:!!integrity?.running))&&(!w.assigned||w.preview||!deadlineExpired(w));
 if(!w.assigned&&!isStaff())return route(hali?'classInbox':'myAssignments');if(!can())return route(hali?'haliLocked':'locked');
 const d=draft,n=w.stations[0].oxTest;
 app.innerHTML='<section class="panel"><h2>'+esc(w.title)+'</h2><p>Đang tải hình và âm thanh của bài được giao…</p><div id="oxfordQuiz"></div></section>';const mount=app.querySelector('#oxfordQuiz');
 try{const media=await mediaFor(w);if(!can()||!mount.isConnected)return;
 mount.parentElement.querySelector('p').textContent=d.name+' · '+d.className;
 window.OxfordStartersPreview.mount(mount,{format:'oxford-starters-private-v1',test:n,source:'Oxford University Press · Pre A1 Starters Practice Tests',tasks:w.stations.map(s=>s.oxTask),vocab:[],media},{mode:'assignment',can,submit:async(score,detail)=>{
 if(!can())throw Error('Phiên làm bài đã khóa hoặc hết hạn.');
 const r={attempt:d.attempt,name:d.name,className:d.className,title:w.title,wid:w.id,score,total:numQ(w),date:new Date().toISOString(),minutes:Math.max(1,Math.round((Date.now()-d.started)/60000)),detail};
 if(!w.assigned||w.preview){lastResult={...r,preview:true};route('success');return;}await submitAssigned(r);
 }});
 }catch(e){if(mount.isConnected&&can()){mount.innerHTML='<p role="alert">'+esc(e.message||'Không tải được học liệu.')+'</p><button class="btn light" id="oxRetry">Thử tải lại</button>';mount.querySelector('#oxRetry').onclick=()=>quiz();}}
};
const origSuccess=success;
success=function(){origSuccess();const r=lastResult;if(!r?.title?.startsWith(PREFIX)||!r.detail?.length)return;
 app.insertAdjacentHTML('beforeend','<section class="panel" data-protected-material><h2>Chi tiết đáp án</h2>'+r.detail.map(q=>'<div class="test-question '+(q.correct?'correct':'wrong')+'"><strong>'+esc(q.question)+'</strong><span>'+(q.correct?'✓ Đúng':'✗ Sai')+'</span><span>Em trả lời: '+esc(q.answer)+'</span><span>Đáp án: '+esc(q.expected)+'</span></div>').join('')+'</section>');
};
const origFlash=flashcards;
flashcards=function(){if(!key(active)||!active.flash)return origFlash();const w=active,n=Number(w.cambridgeTest);
 if(!permitted()||!wordData[n])return route('library');
 app.innerHTML='<button type="button" class="back" data-page="category">‹ Quay lại Test '+n+'</button><div id="oxfordWords"></div>';const mount=app.querySelector('#oxfordWords'),logo=document.querySelector(hali?'.hali-logo':'.nm-logo')?.src||document.querySelector('header img')?.src||'';
 window.OxfordStartersPreview.mount(mount,{...wordData[n],tasks:[]},{mode:'vocab',logo,can:()=>permitted()&&active===w&&mount.isConnected});
};
async function manual(n,id,back){
 if(!isStaff()||!permitted()||!metadata[n])return;
 const m=metadata[n],t=m.tasks.find(x=>x.id===id&&!x.questions.length);if(!t)return;
 const w={stations:[{oxTest:n,oxAssets:Object.fromEntries(assets(t).map(k=>[k,m.counts[k]]))}]};
 app.innerHTML='<button class="back" id="oxManualBack">‹ Quay lại Test '+n+'</button><div id="oxManual">Đang tải hình…</div>';app.querySelector('#oxManualBack').onclick=back;const mount=app.querySelector('#oxManual');
 try{const media=await mediaFor(w);if(!mount.isConnected||!isStaff()||!permitted())return;
 window.OxfordStartersPreview.mount(mount,{...m,tasks:[t],vocab:[],media},{mode:'manual',can:()=>isStaff()&&permitted()&&mount.isConnected});
 }catch(e){if(mount.isConnected)mount.textContent='Không tải được học liệu: '+e.message;}
}
window.OxfordStartersLive={load,loadAll,panel,manual,manualRows:n=>metadata[n]?.tasks.filter(t=>!t.questions.length)||[],ready:n=>!!metadata[n],wordsReady:n=>!!wordData[n]};
})();
