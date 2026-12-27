/* Additional Starters books: private banks, shared renderer, class-only assignment media. */
(function(){
'use strict';
const registry=window.StartersBooksConfig||{}, modules={};
function installBook(book,config){
const hali=typeof window.haliCanOpenCode==='function', cat='starters', PREFIX=config.title, ID='starters-bank-'+book+'-', LIMIT=240000;
const HASH=config.tests, NUMBERS=Object.keys(HASH).map(Number).sort((a,b)=>a-b), label=config.label||'Test';
const validTest=t=>Object.hasOwn(HASH,t), key=w=>String(w?.id||'').startsWith(ID), task=w=>!!w?.stations?.[0]?.sbTask&&w.stations[0].sbBook===book;
const permitted=()=>hali?!!window.haliCanOpenCode(cat,'vocab'):canProgram(cat);
const assert=(x,msg='Gói Starters không hợp lệ hoặc thiếu dữ liệu.')=>{if(!x)throw Error(msg);};
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
const coll=(n,k)=>api.collection(db,'cambridgeStartersBooks',book,'tests','test'+n,k);
const ref=(n,k,id)=>api.doc(coll(n,k),id);
const records=(id,s)=>{const a=[];for(let i=0;i<s.length;){let end=Math.min(i+LIMIT,s.length);if(end<s.length&&/[\uD800-\uDBFF]/.test(s[end-1]))end--;a.push({id:id+'-'+a.length,index:a.length,payload:s.slice(i,end)});i=end;}return a;};
const assets=t=>[...new Set([t.pic,t.bank,...(t.extra||[]),...(t.questions||[]).flatMap(q=>[q.pic,...(q.pics||[])]),t.audio?'track'+String(t.audio).padStart(2,'0'):null].filter(Boolean))];
const name=n=>PREFIX+' '+label+' '+n;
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
const rowBase=(n,id,title,section,group)=>({id:ID+n+'-'+id,cat,section,cambridgeBook:book,cambridgeTest:n,title:name(n)+' · '+title,unit:name(n)+' · '+group});
function rows(n,m){
 const make=(id,title,ts,group)=>({...rowBase(n,id,title,hali?'exam':'unit',group),stations:ts.map(t=>({name:t.name,sbBook:book,sbTest:n,sbTask:t,sbAssets:Object.fromEntries(assets(t).map(k=>[k,m.counts[k]])),questions:t.questions.map(q=>({q:q.q,a:q.a[0],type:'text'}))}))});
 const scored=m.tasks.filter(t=>t.questions.length),exam=scored.filter(t=>t.group==='Exam Practice'),training=scored.filter(t=>t.group==='Training');
 const listening=exam.filter(t=>/^l/.test(t.id)), reading=exam.filter(t=>/^r/.test(t.id)), nqs=ts=>ts.reduce((x,t)=>x+t.questions.length,0);
 const rs=[];if(listening.length)rs.push(make('listening','Listening ('+nqs(listening)+' câu)',listening,'Exam Practice'));if(reading.length)rs.push(make('reading','Reading & Writing ('+nqs(reading)+' câu)',reading,'Exam Practice'));
 for(const t of exam.filter(x=>!listening.includes(x)&&!reading.includes(x)))rs.push(make(t.id,t.name,[t],'Exam Practice'));
 for(const t of training)rs.push(make('training-'+t.id,'Training · '+t.name,[t],'Training'));
 for(const t of scored.filter(x=>!exam.includes(x)&&!training.includes(x)))rs.push(make(t.id,t.name,[t],t.group||'Practice'));
 return rs;
}
function putRows(){
 worksheets=worksheets.filter(w=>!key(w));
 if(!permitted())return;
 for(const n of NUMBERS){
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
  if(isStaff())await registerStaff();
  const w=wordData[n]||await readWords(n);
  if(w)assert(w.hash===HASH[n].sha&&w.test===n&&w.vocab?.length===HASH[n].words);
  let m=metadata[n];
  if(isStaff()&&!m){
   const s=await get(n,'tasks','catalog-0');
   if(s.exists()){m=JSON.parse(s.data().payload);assert(m.hash===HASH[n].sha&&m.test===n&&m.tasks?.length===HASH[n].tasks);}
  }
  if(owner!==capture||!permitted())return false;
  if(w)wordData[n]=w;if(m&&isStaff())metadata[n]=m;
  putRows();return !!w||!!m;
 })();
 loading[n]=job;
 try{return await job;}finally{if(loading[n]===job)delete loading[n];}
}
async function loadAll(){for(const n of NUMBERS)await load(n);}
async function importData(file,report){
 assert(isAdmin(),'Chỉ quản trị được đồng bộ.');
 const bytes=await file.arrayBuffer(),hash=await digest(bytes);
 const d=window.StartersBooksPreview.validate(JSON.parse(new TextDecoder().decode(bytes)),config),n=d.test;
 assert(validTest(n)&&hash===HASH[n].sha&&d.tasks.length===HASH[n].tasks&&d.vocab.length===HASH[n].words);
 const counts={},mediaRecords=[];
 for(const [k,v] of Object.entries(d.media)){const rs=records(k,v);counts[k]=rs.length;mediaRecords.push(...rs);}
 for(const t of d.tasks)assert(assets(t).every(k=>counts[k]));
 const meta={format:d.format,book:d.book,test:n,source:d.source,label,hash,tasks:d.tasks,counts};
 const words={format:d.format,book:d.book,test:n,source:d.source,label,hash,vocab:d.vocab,media:Object.fromEntries(d.vocab.filter(w=>w.pic).map(w=>[w.pic,d.media[w.pic]]))};
 const catalog=records('catalog',JSON.stringify(meta));assert(catalog.length===1,'Danh mục quá lớn; hãy tách phần bổ sung.');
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
async function verifyAll(report){
 const done=[];for(const n of NUMBERS){
  await load(n);if(!metadata[n]||!wordData[n])continue;const m=metadata[n],w=wordData[n],media={},ids=Object.keys(m.counts);
  for(let i=0;i<ids.length;i+=4){const ks=ids.slice(i,i+4);await Promise.all(ks.map(async k=>media[k]=await getAsset(n,'tasks',k,m.counts[k])));report(name(n)+' · Kiểm tra '+Math.min(i+4,ids.length)+'/'+ids.length);}
  assert(Object.entries(w.media).every(([k,x])=>media[k]===x));done.push(n);
 }return done;
}
async function getAsset(n,kind,k,count,cid,aid){
 assert(Number.isInteger(count)&&count>0&&count<100);
 const chunks=await Promise.all(Array.from({length:count},(_,i)=>{const r=kind==='assignment'?api.doc(db,'classes',cid,'assignments',aid,'startersMedia',k+'-'+i):ref(n,'tasks',k+'-'+i);return api.getDocFromServer(r);}));
 assert(chunks.every((s,i)=>s.exists()&&s.data().index===i&&typeof s.data().payload==='string'));const data=chunks.map(s=>s.data().payload).join('');
 assert(/^data:(image\/jpeg|audio\/mpeg);base64,[A-Za-z0-9+/=]+$/.test(data));return data;
}
async function mediaFor(w){
 const counts=Object.assign({},...w.stations.map(s=>s.sbAssets)),kind=w.assigned&&!w.preview?'assignment':'tasks',n=w.stations[0].sbTest,media={};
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
 for(const [k,v] of Object.entries(media))for(const r of records(k,v)){size+=r.payload.length+200;batch.set(api.doc(db,'classes',cid,'assignments',a.id,'startersMedia',r.id),{index:r.index,payload:r.payload});}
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
assignmentSource=function(w){return task(w)?'startersBook:'+book:origSource(w);};
assignmentSourceLabel=function(s){return s==='startersBook:'+book?PREFIX:origLabel(s);};
asLessonName=function(w){return task(w)?w.title:origLesson(w);};
const origRole=checkRole;
checkRole=async function(u){reset();await origRole(u);if(isStaff()&&permitted())try{await loadAll();}catch(e){console.warn(PREFIX,e)}};
const origRefresh=refreshStaff;
refreshStaff=async function(){await origRefresh();if(isStaff()&&permitted())try{await loadAll();}catch(e){console.warn(PREFIX,e)}};

const origIntro=intro;
intro=function(){origIntro();if(!task(active))return;const f=app.querySelector('#begin');if(f)for(const ul of f.querySelectorAll('ul'))ul.innerHTML='<li>Hoàn thành đủ tất cả câu hỏi rồi nộp một lần.</li><li>Điểm và đáp án hiện sau khi nộp thành công.</li>';};
const origQuiz=quiz;
quiz=async function(){
 const w=active;if(!task(w))return origQuiz();
 const can=()=>active===w&&current==='quiz'&&(!w.assigned||w.preview||(hali?!!haliIntegrity?.running:!!integrity?.running))&&(!w.assigned||w.preview||!deadlineExpired(w));
 if(!w.assigned&&!isStaff())return route(hali?'classInbox':'myAssignments');if(!can())return route(hali?'haliLocked':'locked');
 const d=draft,n=w.stations[0].sbTest;
 app.innerHTML='<section class="panel"><h2>'+esc(w.title)+'</h2><p>Đang tải hình và âm thanh của bài được giao…</p><div id="oxfordQuiz"></div></section>';const mount=app.querySelector('#oxfordQuiz');
 try{const media=await mediaFor(w);if(!can()||!mount.isConnected)return;
 mount.parentElement.querySelector('p').textContent=d.name+' · '+d.className;
 window.StartersBooksPreview.mount(mount,{format:config.format,book:PREFIX,label,test:n,source:PREFIX,tasks:w.stations.map(s=>s.sbTask),vocab:[],media},{mode:'assignment',preview:!w.assigned||w.preview,can,submit:async(score,detail)=>{
 if(!can())throw Error('Phiên làm bài đã khóa hoặc hết hạn.');
 const r={attempt:d.attempt,name:d.name,className:d.className,title:w.title,wid:w.id,score,total:numQ(w),date:new Date().toISOString(),minutes:Math.max(1,Math.round((Date.now()-d.started)/60000)),detail};
 if(!w.assigned||w.preview){lastResult={...r,preview:true};route('success');return;}await submitAssigned(r);
 }});
 }catch(e){if(mount.isConnected&&can()){mount.innerHTML='<p role="alert">'+esc(e.message||'Không tải được học liệu.')+'</p><button class="btn light" id="oxRetry">Thử tải lại</button>';mount.querySelector('#oxRetry').onclick=()=>quiz();}}
};
const origSuccess=success;
success=function(){origSuccess();const r=lastResult;if(!r?.title?.startsWith(PREFIX+' '+label+' ')||!r.detail?.length)return;
 const review=app.querySelector('.answer-review');if(review){review.setAttribute('data-protected-material','');return;}
 app.insertAdjacentHTML('beforeend','<section class="panel" data-protected-material><h2>Chi tiết đáp án</h2>'+r.detail.map(q=>'<div class="test-question '+(q.correct?'correct':'wrong')+'"><strong>'+esc(q.question)+'</strong><span>'+(q.correct?'✓ Đúng':'✗ Sai')+'</span><span>Em trả lời: '+esc(q.answer)+'</span><span>Đáp án: '+esc(q.expected)+'</span></div>').join('')+'</section>');
};
const origFlash=flashcards;
flashcards=function(){if(!key(active)||!active.flash)return origFlash();const w=active,n=Number(w.cambridgeTest);
 if(!permitted()||!wordData[n])return route('library');
 app.innerHTML='<button type="button" class="back" data-page="category">‹ Quay lại '+label+' '+n+'</button><div id="oxfordWords"></div>';const mount=app.querySelector('#oxfordWords'),logo=document.querySelector(hali?'.hali-logo':'.nm-logo')?.src||document.querySelector('header img')?.src||'';
 window.StartersBooksPreview.mount(mount,{...wordData[n],tasks:[]},{mode:'vocab',logo,can:()=>permitted()&&active===w&&mount.isConnected});
};
async function manual(n,id,back){
 if(!isStaff()||!permitted()||!metadata[n])return;
 const m=metadata[n],t=m.tasks.find(x=>x.id===id&&!x.questions.length);if(!t)return;
 const w={stations:[{sbTest:n,sbAssets:Object.fromEntries(assets(t).map(k=>[k,m.counts[k]]))}]};
 app.innerHTML='<button class="back" id="oxManualBack">‹ Quay lại '+label+' '+n+'</button><div id="oxManual">Đang tải hình…</div>';app.querySelector('#oxManualBack').onclick=back;const mount=app.querySelector('#oxManual');
 try{const media=await mediaFor(w);if(!mount.isConnected||!isStaff()||!permitted())return;
 window.StartersBooksPreview.mount(mount,{...m,tasks:[t],vocab:[],media},{mode:'manual',can:()=>isStaff()&&permitted()&&mount.isConnected});
 }catch(e){if(mount.isConnected)mount.textContent='Không tải được học liệu: '+e.message;}
}
return {load,loadAll,manual,importData,verifyAll,manualRows:n=>metadata[n]?.tasks.filter(t=>!t.questions.length)||[],ready:n=>!!metadata[n],wordsReady:n=>!!wordData[n]};
}
for(const [book,cfg] of Object.entries(registry))modules[book]=installBook(book,cfg);
window.StartersBooksLive=modules;
window.StartersBooksLoadAll=async()=>{for(const m of Object.values(modules))await m.loadAll();};
function panel(){
 if(!isAdmin()||app.querySelector('#starterBooksImport')||!Object.keys(registry).length)return;
 app.insertAdjacentHTML('beforeend','<section class="panel" id="starterBooksImport"><h3>Đồng bộ kho riêng các bộ Starters</h3><p>Chỉ quản trị viên nhập gói đã xác minh. Không ghi đè đề, quyền và điểm cũ.</p><label class="field">Gói JSON riêng<input type="file" id="starterBooksFiles" multiple accept=".json,application/json"></label><button class="btn yellow" type="button" id="starterBooksSync" disabled>Đồng bộ các bộ Starters</button> <button class="btn light" type="button" id="starterBooksCheck">Kiểm tra kho học liệu</button><p id="starterBooksStatus" role="status"></p></section>');
 const p=app.querySelector('#starterBooksImport'),f=p.querySelector('#starterBooksFiles'),b=p.querySelector('#starterBooksSync'),v=p.querySelector('#starterBooksCheck'),s=p.querySelector('#starterBooksStatus'),report=x=>{s.textContent=x;};
 f.onchange=()=>{b.disabled=!f.files?.length;report(f.files?.length+' tệp sẵn sàng.');};
 const busy=x=>{v.disabled=f.disabled=x;b.disabled=x||!f.files?.length;};
 b.onclick=async()=>{
  if(!isAdmin())return;busy(true);
  const files=[...f.files],done=[],seen=new Set(),progress=['',''],errors=[];let cursor=0,stopped=false;
  const refresh=()=>report('Đã đối chiếu '+done.length+'/'+files.length+' gói. '+progress.filter(Boolean).join(' | '));
  const worker=async slot=>{
   while(!stopped){
    const i=cursor++;if(i>=files.length)break;const file=files[i];
    try{
     progress[slot]='Kiểm tra '+file.name;refresh();
     const d=JSON.parse(await file.text()),book=Object.keys(registry).find(k=>registry[k].format===d.format);
     if(!book||!Object.hasOwn(registry[book].tests,d.test))throw Error('Gói không thuộc danh mục đã xác minh.');
     const id=book+':'+d.test;if(seen.has(id))throw Error('Gói bị chọn trùng: '+id);seen.add(id);
     const n=await modules[book].importData(file,x=>{progress[slot]=x;refresh();});
     done.push({i,name:registry[book].title+' '+registry[book].label+' '+n});progress[slot]='';refresh();
    }catch(e){stopped=true;errors.push(file.name+': '+e.message);console.error(e);progress[slot]='';}
   }
  };
  try{
   // At most two independent tests at once; chunks are still verified and writes are create-only.
   await Promise.all([worker(0),worker(1)]);
   const names=done.sort((a,b)=>a.i-b.i).map(x=>x.name);
   if(errors.length)report('Đã xác minh: '+(names.join('; ')||'chưa có')+'; chưa hoàn tất: '+errors.join('; '));
   else report('ĐÃ ĐỒNG BỘ VÀ ĐỐI CHIẾU: '+names.join('; '));
  }finally{busy(false);}
 };
 v.onclick=async()=>{if(!isAdmin())return;busy(true);try{const done=[];for(const [book,m] of Object.entries(modules)){const tested=await m.verifyAll(report);if(tested.length)done.push(registry[book].title+': '+tested.join(', '));}report('Đã kiểm tra: '+done.join('; '));}catch(e){report('Chưa xác minh: '+e.message);}finally{busy(false);}};
}
const origAccount=account;account=function(){origAccount();panel();};
})();

