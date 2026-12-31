/* Global Success 4 · private source bank, class-scoped assignment media.
   Public code contains no questions, keys, audio or artwork. */
(function(){
'use strict';
const CFG=window.GlobalSuccess4Config||{},FMT='global-success-grade4-private-v1',TITLE='Global Success 4',ID='gs4-hk1-',LIMIT=240000;
const hali=typeof window.haliCanOpenCode==='function',cat=hali?'starters':'grade4',NUMBERS=Object.keys(CFG).map(Number).sort((a,b)=>a-b);
const valid=n=>Object.hasOwn(CFG,n),key=w=>/^gs4-hk[12]-/.test(String(w?.id||'')),task=w=>!!w?.stations?.[0]?.gs4Task;
const permitted=()=>hali?!!window.haliCanOpenCode(cat,'vocab'):canProgram(cat);
const assert=(ok,msg='Gói Global Success 4 không hợp lệ hoặc thiếu dữ liệu.')=>{if(!ok)throw Error(msg)};
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
const coll=n=>api.collection(db,'curriculum','grade4','tasks'),ref=(n,id)=>api.doc(coll(n),'gs4-u'+String(n).padStart(2,'0')+'-'+id);
const records=(id,s)=>{let out=[];for(let i=0;i<s.length;){let end=Math.min(i+LIMIT,s.length);if(end<s.length&&/[\uD800-\uDBFF]/.test(s[end-1]))end--;out.push({id:id+'-'+out.length,index:out.length,payload:s.slice(i,end)});i=end}return out};
const mediaOK=v=>typeof v==='string'&&/^data:(image\/jpeg|audio\/mpeg);base64,[A-Za-z0-9+/=]+$/.test(v);
const assets=t=>[...new Set([t.pic,t.bank,...(t.extra||[]),...(t.questions||[]).flatMap(q=>[q.pic,...(q.pics||[])]),t.audio?'track'+String(t.audio).padStart(2,'0'):null].filter(Boolean))];
const name=n=>TITLE+' Unit '+n;
const norm=v=>String(v??'').normalize('NFC').trim().toLowerCase().replace(/[.?!]+$/,'').replace(/\s+/g,' ');
let metadata={},owner='',loading={};
function reset(){metadata={};loading={};owner='';worksheets=worksheets.filter(w=>!key(w))}
async function registerStaff(){
 if(!isStaff()||!permitted())throw Error('Không có quyền kho Global Success 4.');
 if(hali&&!isAdmin()){
  const c=cloud.classes.find(c=>c.active&&!c.archived&&catForProgram(c.program)===cat&&canManage(c.id));
  if(!c)throw Error('Chưa được phân công lớp Starters.');
  const r=api.doc(db,'miniTrainerAccess',cloud.user.uid),s=await api.getDocFromServer(r);
  if(!s.exists()||s.data().cid!==c.id)await api.setDoc(r,{cid:c.id});
 }
}
function rows(n,m){
 const scored=m.tasks.filter(t=>t.questions.length);
 const mk=(id,title,ts)=>({id:(n>10?'gs4-hk2-':ID)+n+'-'+id,cat,section:'gs4',gs4Semester:n>10?2:1,gs4Unit:n,unit:'Unit '+n,title:name(n)+' · '+title,stations:ts.map(t=>({name:t.name,gs4Task:t,gs4Unit:n,gs4Assets:Object.fromEntries(assets(t).map(k=>[k,m.counts[k]])),questions:t.questions.map(q=>({q:q.q,a:q.a[0],type:'text'}))}))});
 if(!scored.length)return [];
 // Each supplied Unit is one worksheet. Split only if the complete assignment would exceed the documented batch limit.
 const weight=ts=>JSON.stringify(ts).length*2+[...new Set(ts.flatMap(assets))].reduce((n,k)=>n+(m.sizes[k]||0)+4000,0)+40000;
 const qcount=ts=>ts.reduce((v,t)=>v+t.questions.length,0);if(weight(scored)<8750000&&(n<=10||qcount(scored)<=200))return [mk('all','Bài tập và Listening',scored)];
 let groups=[],pending=[];for(const t of scored){if(pending.length&&(weight([...pending,t])>=8750000||(n>10&&qcount([...pending,t])>200))){groups.push(pending);pending=[]}pending.push(t)}if(pending.length)groups.push(pending);
 return groups.map((g,i)=>mk('part'+(i+1),'Bài tập · Phần '+(i+1),g));
}
function putRows(){worksheets=worksheets.filter(w=>!key(w));if(!isStaff()||!permitted())return;for(const n of NUMBERS)if(metadata[n])worksheets.push(...rows(n,metadata[n]))}
async function load(n){
 if(!cloud.ready||!isStaff()||!permitted()||!valid(n))return false;
 const uid=cloud.user?.uid||auth.currentUser?.uid;if(!uid)return false;
 if(owner!==uid){reset();owner=uid}
 if(loading[n])return loading[n];
 if(metadata[n])return true;
 const capture=uid;
 const job=(async()=>{await registerStaff();const s=await api.getDocFromServer(ref(n,'catalog-0'));if(!s.exists())return false;
 let m=JSON.parse(s.data().payload);assert(m.hash===CFG[n].sha&&m.test===n&&m.tasks.length===CFG[n].tasks&&m.tasks.reduce((v,t)=>v+t.questions.length,0)===CFG[n].questions);
 if(owner!==capture||!permitted()||!isStaff())return false;
 if(!hali&&typeof gvPrimaryRead==='function')m=await gvPrimaryRead(4,n,m);
 if(owner!==capture||!permitted()||!isStaff())return false;metadata[n]=m;putRows();return true})();
 loading[n]=job;try{return await job}finally{if(loading[n]===job)delete loading[n]}
}
async function loadAll(semester=0){if(!cloud.ready||!permitted()||!isStaff())return;await registerStaff();const ns=semester?NUMBERS.filter(n=>(n>10?2:1)===semester):NUMBERS;for(let i=0;i<ns.length;i+=4)await Promise.all(ns.slice(i,i+4).map(load))}
function validate(d,n){
 assert(d?.format===FMT&&d.test===n&&d.book===TITLE&&d.label==='Unit'&&Array.isArray(d.tasks)&&Array.isArray(d.vocab)&&d.vocab.length===0&&d.media&&valid(n));
 assert(d.tasks.length===CFG[n].tasks&&d.tasks.reduce((s,t)=>s+t.questions.length,0)===CFG[n].questions&&Object.keys(d.media).length===CFG[n].media);
 let ids=new Set();for(const t of d.tasks){assert(/^[a-z0-9_-]+$/.test(t.id)&&!ids.has(t.id)&&Array.isArray(t.questions)&&typeof t.name==='string'&&typeof t.prompt==='string');ids.add(t.id);
  for(const q of t.questions){assert(typeof q.q==='string'&&Array.isArray(q.a)&&q.a.length&&q.a.every(v=>typeof v==='string'&&v.trim().length));if(q.o)assert(Array.isArray(q.o)&&q.o.every(v=>typeof v==='string')&&q.a.some(v=>q.o.some(o=>norm(v)===norm(o))));if(q.pics)assert(q.o&&q.pics.length===q.o.length)}
  assert(assets(t).every(k=>Object.hasOwn(d.media,k)));
 }
 for(const [k,v] of Object.entries(d.media))assert(/^[a-z0-9_]+$/i.test(k)&&mediaOK(v));
 assert(d.media.track01&&d.media.track02,'Thiếu bản nghe gốc.');
}
async function importData(file,report){
 assert(isAdmin(),'Chỉ quản trị được đồng bộ.');
 const bytes=await file.arrayBuffer(),hash=await digest(bytes),d=JSON.parse(new TextDecoder().decode(bytes)),n=d.test;
 assert(valid(n)&&hash===CFG[n].sha,'Gói không nằm trong danh mục đã xác minh.');validate(d,n);
 const counts={},sizes={},mediaRecords=[];
 for(const [k,v] of Object.entries(d.media)){const rs=records(k,v);counts[k]=rs.length;sizes[k]=v.length;mediaRecords.push(...rs)}
 const meta={format:FMT,book:TITLE,label:'Unit',test:n,source:d.source,hash,tasks:d.tasks,counts,sizes};
 const catalog=records('catalog',JSON.stringify(meta));assert(catalog.length===1,'Danh mục quá lớn.');
 const checkAdmin=()=>assert(isAdmin(),'Không còn quyền quản trị.');
 async function prepare(rs){
  const missing=[];for(let i=0;i<rs.length;i+=12){checkAdmin();await Promise.all(rs.slice(i,i+12).map(async exp=>{
   const s=await api.getDocFromServer(ref(n,exp.id));if(!s.exists()){missing.push(exp);return}
   const r=s.data();assert(r.index===exp.index&&r.payload===exp.payload,'Kho riêng có dữ liệu khác, không ghi đè.');
  }));report(name(n)+' · đối chiếu '+Math.min(i+12,rs.length)+'/'+rs.length);}
  return missing;
 }
 async function write(rs){for(let i=0;i<rs.length;i+=12){checkAdmin();const b=api.writeBatch(db);for(const r of rs.slice(i,i+12))b.set(ref(n,r.id),{index:r.index,payload:r.payload});await b.commit();report(name(n)+' · lưu '+Math.min(i+12,rs.length)+'/'+rs.length)}}
 const all=[...mediaRecords,...catalog],missing=await prepare(all);
 await write(missing.filter(r=>!r.id.startsWith('catalog-')));await write(missing.filter(r=>r.id.startsWith('catalog-')));
 assert(!(await prepare(all)).length,'Chưa đọc lại đủ dữ liệu.');
 metadata[n]=meta;owner=cloud.user.uid;putRows();return n;
}
async function getAsset(n,kind,k,count,cid,aid){
 assert(Number.isInteger(count)&&count>0&&count<100);
 const chunks=await Promise.all(Array.from({length:count},(_,i)=>api.getDocFromServer(kind==='assignment'?api.doc(db,'classes',cid,'assignments',aid,'globalSuccess4Media',k+'-'+i):ref(n,k+'-'+i))));
 assert(chunks.every((s,i)=>s.exists()&&s.data().index===i&&typeof s.data().payload==='string'));
 const data=chunks.map(s=>s.data().payload).join('');assert(mediaOK(data));return data;
}
async function mediaFor(w){
 const counts=Object.assign({},...w.stations.map(s=>s.gs4Assets)),kind=w.assigned&&!w.preview?'assignment':'tasks',n=w.stations[0].gs4Unit,media={};assert(valid(n));if(kind==='tasks')await registerStaff();
 const ids=Object.keys(counts);for(let i=0;i<ids.length;i+=4)await Promise.all(ids.slice(i,i+4).map(async k=>media[k]=await getAsset(n,kind,k,counts[k],w.cid,w.id)));return media;
}
async function verifyAll(report){
 const done=[];for(const n of NUMBERS){if(!await load(n))continue;const m=metadata[n],ids=Object.keys(m.counts);for(let i=0;i<ids.length;i+=4){await Promise.all(ids.slice(i,i+4).map(async k=>assert((await getAsset(n,'tasks',k,m.counts[k])).length===m.sizes[k])));report(name(n)+' · kiểm tra '+Math.min(i+4,ids.length)+'/'+ids.length)}done.push(n)}return done;
}
async function publish(w,cid,deadline){
 const c=getClass(cid);assert(isStaff()&&canManage(cid)&&c?.active&&!c.archived&&catForProgram(c.program)===cat&&permitted(),'Chỉ giao đúng lớp được phân công.');
 const media=await mediaFor(w);assert(canManage(cid)&&getClass(cid)?.active,'Quyền lớp đã thay đổi.');
 const a=api.doc(api.collection(db,'classes',cid,'assignments')),batch=api.writeBatch(db),body={...buildAssignmentRecord(w,cid),dueAt:deadline??null};
 let size=new TextEncoder().encode(JSON.stringify(body)).length;batch.set(a,body);
 for(const [k,v] of Object.entries(media))for(const r of records(k,v)){size+=r.payload.length+200;batch.set(api.doc(db,'classes',cid,'assignments',a.id,'globalSuccess4Media',r.id),{index:r.index,payload:r.payload})}
 assert(size<8800000,'Bài vượt giới hạn dữ liệu giao một lần.');await batch.commit();return a;
}
const prevBulk=bulkPublishAssignments;bulkPublishAssignments=async function(ws,cid,deadline){if(!ws.some(task))return prevBulk(ws,cid,deadline);let done=0;for(const w of ws){try{if(task(w)){await publish(w,cid,deadline);done++}else{const r=await prevBulk([w],cid,deadline);done+=r.done;if(r.error)return {done,total:ws.length,error:r.error}}}catch(e){return {done,total:ws.length,error:e}}}return {done,total:ws.length}};
const prevPublish=publishAssignment;publishAssignment=async function(w,cid,deadline){return task(w)?publish(w,cid,deadline):prevPublish(w,cid,deadline)};
const prevSource=assignmentSource,prevLabel=assignmentSourceLabel,prevLesson=asLessonName;
assignmentSource=function(w){return task(w)?'globalSuccess4':prevSource(w)};
assignmentSourceLabel=function(s){return s==='globalSuccess4'?TITLE:prevLabel(s)};
asLessonName=function(w){return task(w)?w.title:prevLesson(w)};
const prevRole=checkRole;checkRole=async function(u){reset();await prevRole(u)};
const prevRefresh=refreshStaff;refreshStaff=async function(){await prevRefresh();if(!permitted())reset()};
const prevIntro=intro;intro=function(){prevIntro();if(!task(active))return;const f=app.querySelector('#begin');if(f)for(const ul of f.querySelectorAll('ul'))ul.innerHTML='<li>Làm đủ câu trong mỗi bài rồi bấm Kiểm tra đáp án một lần. Bài đã kiểm tra sẽ khóa.</li><li>Kiểm tra đủ các bài rồi nộp kết quả cho giáo viên.</li>'};
const prevQuiz=quiz;quiz=async function(){
 const w=active;if(!task(w))return prevQuiz();
 const can=()=>active===w&&current==='quiz'&&(!w.assigned||w.preview||(hali?!!haliIntegrity?.running:!!integrity?.running))&&(!w.assigned||w.preview||!deadlineExpired(w));
 if(!w.assigned&&!isStaff())return route(hali?'classInbox':'myAssignments');if(!can())return route(hali?'haliLocked':'locked');
 const d=draft,n=w.stations[0].gs4Unit;
 app.innerHTML='<section class="panel"><h2>'+esc(w.title)+'</h2><p>Đang tải hình và hai phần nghe gốc…</p><div id="gs4Quiz"></div></section>';const mount=app.querySelector('#gs4Quiz');
 try{const media=await mediaFor(w);if(!can()||!mount.isConnected)return;mount.parentElement.querySelector('p').textContent=d.name+' · '+d.className;
 window.GlobalSuccess4Preview.mount(mount,{format:FMT,book:TITLE,label:'Unit',test:n,source:TITLE,tasks:w.stations.map(s=>s.gs4Task),vocab:[],media},{mode:'assignment',preview:!w.assigned||w.preview,can,submit:async(score,detail)=>{
 if(!can())throw Error('Phiên làm bài đã khóa hoặc hết hạn.');
 const r={attempt:d.attempt,name:d.name,className:d.className,title:w.title,wid:w.id,score,total:numQ(w),date:new Date().toISOString(),minutes:Math.max(1,Math.round((Date.now()-d.started)/60000)),detail};
 if(!w.assigned||w.preview){lastResult={...r,preview:true};route('success');return}await submitAssigned(r)
 }});
 }catch(e){if(mount.isConnected&&can()){mount.innerHTML='<p role="alert">'+esc(e.message||'Không tải được học liệu.')+'</p><button class="btn light" id="gsRetry">Thử tải lại</button>';mount.querySelector('#gsRetry').onclick=()=>quiz()}}
};
const prevSuccess=success;success=function(){prevSuccess();const r=lastResult;if(!r?.title?.startsWith(TITLE+' Unit ')||!r.detail?.length)return;const review=app.querySelector('.answer-review');if(review){review.setAttribute('data-protected-material','');return}app.insertAdjacentHTML('beforeend','<section class="panel" data-protected-material><h2>Chi tiết đáp án</h2>'+r.detail.map(q=>'<div class="test-question '+(q.correct?'correct':'wrong')+'"><strong>'+esc(q.question)+'</strong><span>'+(q.correct?'✓ Đúng':'✗ Sai')+'</span><span>Em trả lời: '+esc(q.answer)+'</span><span>Đáp án: '+esc(q.expected)+'</span></div>').join('')+'</section>')};
async function manual(c,n,id){if(!isStaff()||!permitted()||!metadata[n])return;const t=metadata[n].tasks.find(t=>t.id===id&&!t.questions.length);if(!t)return;
 const w={stations:[{gs4Unit:n,gs4Assets:Object.fromEntries(assets(t).map(k=>[k,metadata[n].counts[k]]))}]};
 app.innerHTML='<button class="back" id="gsManualBack">‹ Quay lại Unit '+n+'</button><div id="gsManual">Đang tải hình…</div>';app.querySelector('#gsManualBack').onclick=()=>gs4SemesterCatalog(c,n);const mount=app.querySelector('#gsManual');
 try{const media=await mediaFor(w);if(!mount.isConnected||!isStaff()||!permitted())return;window.GlobalSuccess4Preview.mount(mount,{...metadata[n],tasks:[t],vocab:[],media},{mode:'manual',can:()=>isStaff()&&permitted()&&mount.isConnected})}catch(e){if(mount.isConnected)mount.textContent='Không tải được học liệu: '+e.message}
}
function gs4RootCatalog(c){
 if(c.id!==cat||!isStaff()||!permitted())return;
 const label=modeTitle(c,'gs4');app.innerHTML=asHeading(c,label,c.name+' · Global Success 4','gs4')+'<div class="as-folder-grid">'+[1,2].map(s=>asFolderCard('data-gs4-semester',s,'Học kỳ '+(s===1?'I':'II'),s===1?'Unit 1–10':'Unit 11–20','worksheet')).join('')+'</div>';
 app.querySelectorAll('[data-gs4-semester]').forEach(b=>b.onclick=()=>gs4SemesterCatalog(c,0,Number(b.dataset.gs4Semester)));
}
function prevSemester(c,unit=0,semester=1){
 const label=modeTitle(c,'gs4'),semName='Học kỳ '+(semester===2?'II':'I'),offset=semester===2?10:0,rs=worksheets.filter(w=>key(w)&&w.gs4Semester===semester),list=rs.filter(w=>w.gs4Unit===unit);
 app.innerHTML=asHeading(c,label,c.name+' · Global Success 4','gs4')+'<nav class="as-breadcrumb"><button type="button" data-gs4-back>'+esc(label)+'</button><span>›</span>'+(unit?'<button type="button" data-gs4-sem-root>'+semName+'</button><span>›</span><strong>Unit '+unit+'</strong>':'<strong>'+semName+'</strong>')+'</nav>'+(unit?(list.length?asAssignmentList(c,list):'<div class="panel empty">Unit '+unit+' · Chưa đồng bộ học liệu.</div>'):'<div class="as-folder-grid">'+Array.from({length:10},(_,i)=>{const n=i+1+offset;return asFolderCard('data-gs4-unit',n,'Unit '+n,metadata[n]?(rs.filter(w=>w.gs4Unit===n).length+' bài tương tác'):'Chưa đồng bộ','worksheet')}).join('')+'</div>');
 app.querySelector('[data-gs4-back]').onclick=()=>gs4RootCatalog(c);
 app.querySelector('[data-gs4-sem-root]')?.addEventListener('click',()=>gs4SemesterCatalog(c,0,semester));
 app.querySelectorAll('[data-gs4-unit]').forEach(b=>b.onclick=()=>gs4SemesterCatalog(c,Number(b.dataset.gs4Unit)));
 if(unit&&list.length){const select=app.querySelector('#asAssignClass');if(select){for(const opt of [...select.options])if(opt.value&&catForProgram(getClass(opt.value)?.program)!==cat)opt.remove();if(select.options.length===2)select.selectedIndex=1;}asWireAssignment(c,list);}
}
async function gs4SemesterCatalog(c,unit=0,semester=unit>10?2:1){
 if(c.id!==cat||!isStaff()||!permitted())return prevSemester(c,unit,semester);
 app.innerHTML=asHeading(c,modeTitle(c,'gs4'),c.name+' · Global Success 4','gs4')+'<div class="panel" id="gs4Loading" role="status">Đang tải danh mục Học kỳ '+(semester===2?'II':'I')+'…</div>';
 const anchor=app.querySelector('#gs4Loading');try{if(unit)await load(unit);else await loadAll(semester);if(!anchor.isConnected||!isStaff()||!permitted())return;prevSemester(c,unit,semester);
 if(unit&&metadata[unit]){const ms=metadata[unit].tasks.filter(t=>!t.questions.length);if(ms.length){app.insertAdjacentHTML('beforeend','<section class="panel" data-protected-material><h3>Phần giáo viên đánh giá</h3><p>Không tính vào điểm tự chấm để tránh chấm oan.</p>'+ms.map(t=>'<button class="btn light" data-gs4-manual="'+esc(t.id)+'">'+esc(t.name)+'</button>').join(' ')+'</section>');app.querySelectorAll('[data-gs4-manual]').forEach(b=>b.onclick=()=>manual(c,unit,b.dataset.gs4Manual))}}
 }catch(e){if(anchor.isConnected){anchor.textContent='Chưa tải được kho riêng: '+e.message;const b=document.createElement('button');b.className='btn light';b.textContent='Thử lại';b.onclick=()=>gs4SemesterCatalog(c,unit,semester);anchor.append(b)}}
};
function panel(){
 if(!isAdmin()||app.querySelector('#gs4Import')||!NUMBERS.length)return;
 app.insertAdjacentHTML('beforeend','<section class="panel" id="gs4Import"><h3>Đồng bộ kho Global Success 4 · Học kỳ I và II</h3><p>Chỉ quản trị viên nhập gói đã đối chiếu. Không ghi đè học liệu, quyền hoặc điểm cũ.</p><label class="field">Chọn gói đồng bộ JSON (một tệp gồm nhiều Unit hoặc từng Unit)<input type="file" id="gs4Files" multiple accept=".json,application/json"></label><button class="btn yellow" type="button" id="gs4Sync" disabled>Đồng bộ Global Success 4</button> <button class="btn light" type="button" id="gs4Check">Kiểm tra kho riêng Global Success 4</button><p id="gs4Status" role="status"></p></section>');
 const p=app.querySelector('#gs4Import'),f=p.querySelector('#gs4Files'),b=p.querySelector('#gs4Sync'),v=p.querySelector('#gs4Check'),s=p.querySelector('#gs4Status'),report=x=>s.textContent=x;
 f.onchange=()=>{b.disabled=!f.files?.length;report(f.files?.length+' tệp sẵn sàng.')};
 const busy=x=>{v.disabled=f.disabled=x;b.disabled=x||!f.files?.length};
 b.onclick=async()=>{if(!isAdmin())return;busy(true);const fs=[],done=[],seen=new Set(),progress=['',''],errors=[];let cursor=0,stopped=false;
  try{
   for(const selected of [...f.files]){
    const d=JSON.parse(await selected.text());
    if(d.format==='global-success-grade4-private-bundle-v1'){
     assert(Array.isArray(d.packages)&&d.packages.length>0&&d.packages.length<=20,'Gói tổng không hợp lệ.');
     for(const raw of d.packages){assert(typeof raw==='string','Dữ liệu Unit không hợp lệ.');const unit=JSON.parse(raw);assert(valid(unit.test),'Unit chưa nằm trong danh mục.');fs.push(new File([raw],'gs4_u'+String(unit.test).padStart(2,'0')+'.json',{type:'application/json'}));}
    }else fs.push(selected);
   }
   assert(fs.length>0&&fs.length<=20,'Chọn tối đa 20 Unit trong mỗi lần đồng bộ.');
   const unique=new Set();
   for(const file of fs){const bytes=await file.arrayBuffer(),d=JSON.parse(new TextDecoder().decode(bytes));assert(valid(d.test)&&!unique.has(d.test)&&await digest(bytes)===CFG[d.test].sha,'Gói không nằm trong danh mục đã xác minh hoặc chọn trùng.');validate(d,d.test);unique.add(d.test);}
  }catch(e){report('Chưa đồng bộ: '+e.message);busy(false);return;}
  const refresh=()=>report('Đã đối chiếu '+done.length+'/'+fs.length+' gói. '+progress.filter(Boolean).join(' | '));
  const worker=async slot=>{while(!stopped){const i=cursor++;if(i>=fs.length)break;const file=fs[i];try{progress[slot]='Kiểm tra '+file.name;refresh();const d=JSON.parse(await file.text());assert(valid(d.test)&&!seen.has(d.test),'Gói không hợp lệ hoặc chọn trùng.');seen.add(d.test);
   const n=await importData(file,x=>{progress[slot]=x;refresh()});done.push(n);progress[slot]='';refresh()
  }catch(e){stopped=true;errors.push(file.name+': '+e.message);progress[slot]='';console.error(e)}}};
  try{await Promise.all([worker(0),worker(1)]);const names=done.sort((a,b)=>a-b).map(name);report(errors.length?'Đã xác minh: '+(names.join('; ')||'chưa có')+'; chưa hoàn tất: '+errors.join('; '):'ĐÃ ĐỒNG BỘ VÀ ĐỐI CHIẾU: '+names.join('; '))}finally{busy(false)}
 };
 v.onclick=async()=>{if(!isAdmin())return;busy(true);try{const done=await verifyAll(report);report('Đã kiểm tra: '+done.map(name).join('; '))}catch(e){report('Chưa xác minh: '+e.message)}finally{busy(false)}};
}
const prevAccount=account;account=function(){prevAccount();panel()};
const gs4OldCount=modeCount;modeCount=function(c,m){return c.id===cat&&m.id==='gs4'?'Học kỳ I và II · Unit 1–20':gs4OldCount(c,m)};
window.GlobalSuccess4Live={load,loadAll,manualRows:n=>isAdmin()?(metadata[n]?.tasks||[]).filter(t=>!t.questions?.length):[],root:gs4RootCatalog};
})();
