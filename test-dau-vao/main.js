/* NgocMinh English – a separate intake roster with the site's normal phone/code login. */
(()=>{
'use strict';
const DEFAULT='nmTestDauVao01';
let CID=DEFAULT,NAME='Test đầu vào',CAT='grammar';
function bind(id,name,cat){CID=id;NAME=name;CAT=cat}
function selectClass(){
 const matches=cloud.classes.filter(c=>c.active&&!c.archived&&nmIntakeName(c.name));
 if(matches.length>1)throw Error('duplicate');
 const c=matches[0];
 if(c)bind(c.id,c.name,catForProgram(c.program));else bind(DEFAULT,'Test đầu vào','grammar');
}
const SECONDARY={id:'nmThcsCoBan40V1',title:'Bài Test đầu vào THCS',level:'THCS',total:40,key:'nm-intake-import',file:'thcs',open:false};
const PRIMARY={id:'nmTieuHoc20V1',title:'Bài Test đầu vào Tiểu học',level:'Tiểu học',total:20,key:'nm-primary-import',file:'tieu-hoc',open:false};
const forStudent=sid=>String(sid).startsWith('nmPri_')?PRIMARY:SECONDARY;
const primaryRef=k=>api.doc(db,'curriculum','nmPrimaryDesk','tasks',k+'_tieu_hoc_01');
let chosen=typeof params!=='undefined'&&params.get('entry')==='tieu-hoc'?PRIMARY:SECONDARY;
const classDoc=()=>api.doc(db,'classes',CID),sourceRef=()=>api.doc(db,'curriculum','nmEntranceDesk','tasks','word_thcs_01');
const staff=()=>isAdmin()&&cloud.user?.uid===auth?.currentUser?.uid;
const member=()=>{
 if(!isStudent()||!nmIntakeName(enrollment?.className)||!auth?.currentUser?.isAnonymous||cloud.user?.uid!==auth.currentUser.uid)return false;
 bind(enrollment.classId,enrollment.className,enrollment.cat);return true;
};
const el=s=>app.querySelector(s);
const entered=(test=SECONDARY)=>{try{return sessionStorage.getItem(test.key)}catch{return null}};
let initError='',opening=null,launch=nmLaunchEntry||!!entered()||!!entered(PRIMARY),ready=false,pendingFor='',run=null;
const notify=state=>{pendingFor=state&&member()?auth.currentUser.uid+':'+enrollment.studentId:'';window.BirthdayProfiles?.center?.repaint?.()};
window.nmEntryPending=i=>i?.type==='student'&&i.member?.classId===CID&&pendingFor===i.uid+':'+i.member.studentId?forStudent(i.member.studentId):null;
pages.entrance='Bài Test đầu vào';
const style=document.createElement('style');
style.textContent=`
.nm-en-row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin:14px 0}.nm-en-row .btn{white-space:normal}
.nm-intake-folder{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:14px;margin:18px 0}
.nm-intake-folder .panel{padding:20px;display:flex;gap:12px;align-items:center;text-align:left;min-width:0}
.nm-intake-folder strong{display:block;font-size:1.08rem}.nm-intake-folder small{display:block;margin-top:4px;color:#625649}
.nm-intake-folder .as-folder-symbol{margin-left:3px;margin-right:6px}.nm-intake-folder button .as-folder-symbol{background:#7495b6}
.nm-intake-folder button{font:inherit;cursor:pointer;border:1px solid #a8b99f;color:var(--ink);background:#fff}
.nm-intake-folder button:hover{border-color:#29493b;background:#fffdf5}
.nm-intake-folder button[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--forest,#29493b);background:#f5f8f1;border-color:var(--forest,#29493b)}
.nm-intake-folder button:first-child .as-folder-symbol{background:#d39c51}
#nmFiles .nm-en-row{justify-content:flex-start;gap:9px}
#nmFiles .btn{white-space:normal;min-height:42px}
.nm-intake-folder .pending{background:#f8f5f0}
.nm-entry-warn{color:#763345;border-left:4px solid #763345;background:#faeee9;padding:12px 16px;line-height:1.6}
.nm-entry-bar{position:sticky;top:var(--staff-header-height,95px);background:#fffdf7;z-index:5;padding:8px 14px;box-shadow:0 2px 10px #45362217;border-radius:12px}
.nm-entry-footer{text-align:center;margin:24px 0;font-style:italic}.nm-entry-stamp{position:fixed;top:50%;left:50%;pointer-events:none;white-space:nowrap;transform:translate(-50%,-50%) rotate(-35deg);font:bold clamp(21px,6vw,58px) Georgia;color:#51342c12;z-index:4}
.nm-en-confirm{max-width:min(95vw,460px);border:0;border-radius:14px;background:#fffcf4;color:var(--ink);padding:24px}.nm-en-confirm::backdrop{background:#1e211d66}
@media(max-width:700px){.nm-entry-bar{top:0;padding:6px 8px;gap:6px;font-size:14px}}
`;document.head.append(style);
function valid(d,test=SECONDARY){return d&&d.title===test.title&&d.className===NAME&&d.cat===CAT&&d.total===test.total}
async function digest64(data){
 const digest=await crypto.subtle.digest('SHA-256',data);
 return btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
}
async function unseal(test){
 let secret=entered(test);
 if(!secret&&test===PRIMARY){
  const old=await api.getDocFromServer(sourceRef());
  if(!old.exists()||!old.data().payload)return null;
  const deskKey=await digest64(new TextEncoder().encode('nm-tieuhoc-v1|'+old.data().payload));
  const data=await nmReadPacket('test-dau-vao/tieu-hoc-access.json',deskKey,'desk');
  secret=data.secret;
 }
 if(!secret)return null;
 const packet=await nmReadPacket('test-dau-vao/'+test.file+'.json',secret,'source');
 if(packet.paper?.questions?.length!==test.total||packet.paper?.checks?.length!==test.total||!packet.doc||
    (test===PRIMARY&&(!packet.pdf||!packet.teacher)))throw Error('Gói đề không đầy đủ.');
 return packet;
}
async function publish(test,check,user){
 const ref=assignmentRef(CID,test.id),old=await api.getDocFromServer(ref);check();
 if(old.exists()){
  if(!valid(old.data(),test))throw Error('Cần kiểm tra đề cũ trước khi thay đổi.');
  if(!old.data().active||old.data().dueAt)await api.updateDoc(ref,{active:true,dueAt:null});
 }else{
  const packet=await unseal(test);check();if(!packet)return;
  await api.runTransaction(db,async tx=>{
   const snap=await tx.get(ref);check();if(snap.exists()){if(!valid(snap.data(),test))throw Error('Đã có đề khác.');return}
   if(test===PRIMARY){
    for(const [k,i] of [['doc',1],['pdf',2],['teacher',3]])tx.set(primaryRef(k),{index:i,payload:packet[k]});
   }else tx.set(sourceRef(),{index:1,payload:packet.doc});
   tx.set(ref,{title:test.title,unit:NAME,cat:CAT,total:test.total,payload:JSON.stringify(packet.paper),className:NAME,active:true,createdAt:api.serverTimestamp(),createdBy:user});
  });
 }
 check();test.open=true;try{sessionStorage.removeItem(test.key)}catch{}
}
async function ensure(){
 if(!staff())return;
 for(const test of [SECONDARY,PRIMARY]){test.open=false;test.error=''}
 selectClass();const user=cloud.user.uid;
 const check=()=>{if(!staff()||user!==cloud.user.uid)throw Error('Vui lòng đăng nhập lại bằng tài khoản quản trị.')};
 const c=await api.runTransaction(db,async tx=>{
  const old=await tx.get(classDoc());check();
  if(old.exists()){
   const v=old.data();
   if(v.name!==NAME||catForProgram(v.program)!==CAT||!CAT||v.archived||!v.active)throw Error('Tên hoặc trạng thái lớp đã thay đổi. Cần kiểm tra trước khi mở.');
   return v;
  }
  if(CID!==DEFAULT||cloud.classes.some(x=>nmIntakeName(x.name)&&!x.archived))throw Error('Đã có lớp trùng tên. Vui lòng kiểm tra trước khi tạo lớp mới.');
  const v={name:NAME,program:'Grammar',teacherEmails:[],active:true};tx.set(classDoc(),v);return v;
 });
 check();if(!getClass(CID))cloud.classes.unshift({id:CID,...c});
 for(const test of [SECONDARY,PRIMARY]){
  check();
  try{await publish(test,check,user)}
  catch(e){
   test.error=e.code?'Chưa đồng bộ được bài '+test.level+'. Hãy kiểm tra mạng và quyền truy cập ('+e.code+').':'Chưa thể mở đề '+test.level+'. Thử lại hoặc chọn đúng bản Word gốc.';
   console.warn('Test đầu vào '+test.level,e.code||e.name);
  }
 }
 check();ready=PRIMARY.open&&SECONDARY.open;
}
function prepare(){
 if(opening)return opening;
 initError='';
 opening=ensure().catch(e=>{ready=false;initError=e.message==='duplicate'?'Có nhiều lớp cùng tên Test đầu vào. Cần phân biệt các lớp để tránh giao nhầm.':e.code?'Không thể đồng bộ lớp. Kiểm tra mạng và quyền Firebase ('+e.code+').':'Chưa thể mở đề. Hãy dùng lại đường dẫn quản trị hoặc chọn đúng bản Word cô đã gửi.';console.warn('Test đầu vào',e.code||e.name)}).finally(()=>{opening=null});
 return opening;
}
const checkBefore=checkRole;
checkRole=async function(u){
 await checkBefore(u);
 if(!u||u.uid!==auth?.currentUser?.uid)return;
 if(staff()){
  const go=launch;launch=false;
  if(go)route('entrance');
  else if(entered()||!getClass(CID)||!ready){await prepare();if(staff()&&current==='classes')classes()}
 }else if(member())notify(false);
};
const beforeClasses=classes;
classes=function(){
 beforeClasses();if(!staff())return;try{selectClass()}catch{return}
 const b=app.querySelector('[data-class-id="'+CID+'"]'),card=b?.closest('article');
 if(card){
  card.querySelector('.tag').textContent='Bài Test đầu vào';
  card.querySelectorAll('[data-rename-class],[data-archive-class]').forEach(x=>x.remove());
  b.textContent='Mở lớp và cấp mã';card.parentElement.prepend(card);
 }
};
const openClassBefore=openClass;
openClass=async function(id){if(staff()&&nmIntakeClass(getClass(id)))return route('entrance');return openClassBefore(...arguments)};
const beforeAssignment=openAssigned;
openAssigned=async function(cid,aid){
 if(staff()&&nmIntakeClass(getClass(cid))){chosen=aid===PRIMARY.id?PRIMARY:SECONDARY;return route('entrance')}if(!member()||cid!==CID)return beforeAssignment(...arguments);
 if(staff())return route('entrance');
 if(aid!==forStudent(enrollment.studentId).id||!member()){toast('Hãy đăng nhập bằng mã của lớp Test đầu vào.');return route('studentLogin')}
 return route('myAssignments');
};
function paintFiles(root,test){
 const tools=el('#nmFiles'),box=el('#nmPreview');
 box.hidden=true;box.replaceChildren();tools.replaceChildren();
 const note=document.createElement('p');
 note.className=test.open?'notice':'nm-entry-warn';note.setAttribute('role','status');
 note.textContent=test.open?'Đã mở đề '+test.level+' cho học sinh được chọn làm bài này trong lớp '+NAME+'.':(initError||test.error||'Chưa mở được đề. Hãy chọn file Word gốc của bài test '+test.level+'.');
 tools.append(note);
 const actions=document.createElement('div');actions.className='nm-en-row';tools.append(actions);
 function button(text,click,cls='light'){
  const btn=document.createElement('button');btn.type='button';btn.className='btn '+cls;btn.textContent=text;btn.onclick=click;actions.append(btn);return btn;
 }
 if(!test.open){
  const label=document.createElement('label');label.textContent='Chọn đề '+test.level+' (.docx) ';label.className='field';
  const uploader=document.createElement('input');uploader.type='file';uploader.accept='.docx';label.append(uploader);actions.append(label);
  uploader.onchange=async e=>{
   const f=e.target.files[0];if(!f||!staff())return;
   try{sessionStorage.setItem(test.key,await digest64(await f.arrayBuffer()));if(root.isConnected)manage()}
   catch{note.textContent='Không đọc được tệp. Hãy chọn lại bản Word gốc.'}
  };
  button('Thử lại',manage);return;
 }
 const active=()=>root.isConnected&&staff()&&tools.contains(actions)&&chosen===test;
 const view=button('Xem đề '+test.level,async()=>{
  if(!box.hidden){box.hidden=true;box.replaceChildren();view.textContent='Xem đề '+test.level;return}
  view.disabled=true;
  try{
   const snap=await api.getDocFromServer(assignmentRef(CID,test.id));
   if(!active())return;
   if(!valid(snap.data(),test))throw Error();
   const p=nmBuildPaper(JSON.parse(snap.data().payload));
   box.innerHTML='<h2>Kiểm tra Tiếng Anh cơ bản · '+test.level+'</h2><p>Xem trước · '+test.total+' câu · Không lưu kết quả</p><div id="paperPreview"></div><button class="btn light" type="button">Đóng đề</button>';
   box.querySelector('button').onclick=()=>{view.click();view.scrollIntoView({block:'center'})};
   p.render(box.querySelector('#paperPreview'),[],()=>{});box.hidden=false;view.textContent='Đóng đề';
   box.scrollIntoView({block:'start'});
  }catch{toast('Chưa mở được đề.')}finally{view.disabled=false}
 },'yellow');
 function download(label,type,filename){
  button(label,async()=>{
   try{
    const snap=await api.getDocFromServer(test===PRIMARY?primaryRef(type):sourceRef());if(!active())return;
    if(!snap.exists())throw Error();
    const a=document.createElement('a');a.download=filename;
    const content=Uint8Array.from(atob(snap.data().payload),c=>c.charCodeAt(0));
    a.href=URL.createObjectURL(new Blob([content],{type:type==='doc'?'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'application/pdf'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
   }catch{toast('Chưa tải được tệp. Vui lòng thử lại.')}
  });
 }
 if(test===PRIMARY){
  download('In đề A4 (PDF)','pdf','De_Test_dau_vao_Tieu_hoc.pdf');
  download('Tải đề Word','doc','De_Test_dau_vao_Tieu_hoc.docx');
  download('Đáp án giáo viên','teacher','Dap_an_Test_dau_vao_Tieu_hoc.pdf');
 }else download('Tải đề THCS (.docx)','doc','Kiem_tra_Tieng_Anh_co_ban_40.docx');
 button('Bài đã nộp và chấm điểm',()=>el('#nmMarks').scrollIntoView({block:'start'}));
}
async function manage(){
 if(!staff())return route('login');
 cloud.assignments=[];
 app.innerHTML='<button class="back" data-page="classes">‹ Lớp học</button><div class="page-heading"><h1>Bài Test đầu vào</h1><p>Chọn đề cho từng học sinh khi cấp mã. Cả hai cấp học dùng chung lớp Test đầu vào.</p></div><div id="nm-entry-admin" role="status">Đang kiểm tra lớp…</div>';
 const root=el('#nm-entry-admin');await prepare();if(!root.isConnected||!staff())return;cloud.classId=CID;
 root.innerHTML='<div class="nm-intake-folder" id="nmFolders"></div><div id="nmFiles"></div><section id="nmPreview" hidden style="scroll-margin-top:125px"></section><div id="nmRoster"></div><div id="nmMarks" style="margin-top:18px;scroll-margin-top:120px"></div>';
 const folders=el('#nmFolders'),roster=el('#nmRoster'),marks=el('#nmMarks'),items=new Map();
 function choose(test){
  if(!staff()||!root.isConnected)return;
  chosen=test;
  items.forEach((node,exam)=>node.setAttribute('aria-pressed',String(test===exam)));
  paintFiles(root,test);
  const select=roster.querySelector('select[name="level"]');
  if(select&&test.open)select.value=test.id;
  if(test.open)nmEntranceResults(marks,CID,test.id);else marks.replaceChildren();
 }
 for(const test of [PRIMARY,SECONDARY]){
  const b=document.createElement('button');b.type='button';b.className='panel';
  b.innerHTML='<span class="as-folder-symbol"></span><span><strong>Bài test '+test.level+'</strong><small>'+(test.open?'Luôn mở · '+test.total+' câu':'Đang chờ kích hoạt')+'</small></span>';
  b.onclick=()=>choose(test);folders.append(b);items.set(test,b);
 }
 if(PRIMARY.open||SECONDARY.open){
  nmTestRoster(roster,CID,chosen.id,PRIMARY.open,SECONDARY.open);
  roster.addEventListener('change',e=>{
   if(e.target.name==='level')choose(e.target.value===PRIMARY.id?PRIMARY:SECONDARY);
  });
 }
 choose(chosen);
}
const beforeRender=render;render=function(){
 if(current==='entrance')return manage();
 if(current==='myAssignments'&&member())return studentHome();
 if(current==='quiz'&&run&&member())return;
 return beforeRender();
};
const beforeMine=myAssignments;myAssignments=function(){if(member())return studentHome();return beforeMine()};
const oldLabel=updateNav;
updateNav=function(){oldLabel();const b=document.querySelector('#studentInboxNav');if(b&&member())b.textContent='🔔 Bài Test đầu vào'+(pendingFor?' (1)':'')};
const oldRoute=route;
route=function(page){
 if(run?.working){if(page!=='quiz')void finish('left');return}
 if(page==='entrance'&&member())page='myAssignments';
 if(page==='entrance'&&!staff())page='login';
 if(member()&&['library','category','flashcards'].includes(page))page='myAssignments';
 return oldRoute(page);
};
const oldFlag=flagIntegrity;
flagIntegrity=function(reason){return run?.working?finish(reason):oldFlag(reason)};
const oldClear=clearPrivate;
clearPrivate=function(){
 if(run?.working)void finish('interrupted');
 run=null;pendingFor='';oldClear();
};
function same(r){
 return !!r&&run===r&&member()&&r.sid===enrollment.studentId&&r.uid===auth.currentUser.uid;
}
function showResult(r){
 const exam=forStudent(enrollment.studentId);
 notify(false);inboxPending=0;updateNav();
 app.innerHTML='<section class="panel intro"><span class="tag">'+exam.title+'</span><h1>Đã nộp bài cho giáo viên</h1><p id="nmReceipt"></p><p>Giáo viên sẽ kiểm tra và chấm bài theo thang '+exam.total+' điểm. Em không thể làm lại bài này.</p><button class="btn light" data-page="account">Tài khoản</button></section>';
 el('#nmReceipt').textContent=studentDisplayName(enrollment.name)+' · '+(r.detail?.[0]?.exitReason&&r.detail[0].exitReason!=='manual'?'Tự nộp do rời màn hình hoặc gián đoạn.':'Đã hoàn thành lượt kiểm tra.');
}
async function studentHome(){
 if(!member()||run?.working)return;
 stopStudentInbox();
 const cid=CID,sid=enrollment.studentId,uid=auth.currentUser.uid;
 const exam=forStudent(sid),{id:AID,title:TITLE,level,total}=exam;
 const validProfile=()=>member()&&enrollment.classId===cid&&enrollment.studentId===sid&&auth.currentUser.uid===uid;
 app.innerHTML='<div class="panel" id="nm-student-test">Đang tải thông báo bài kiểm tra…</div>';
 const pane=el('#nm-student-test');
 try{
  if(!await verifyMember(true)||!validProfile()){if(pane.isConnected)route('studentLogin');return}
  if(!pane.isConnected)return;
  const query=api.query(api.collection(db,'classes',cid,'assignments'),api.where('active','==',true),api.where('title','==',TITLE));
  const [available,a,res]=await Promise.all([api.getDocsFromServer(query),api.getDocFromServer(attRef(cid,AID,sid)),api.getDocFromServer(resultRef(cid,AID,sid))]);
  if(!pane.isConnected||!validProfile())return;
  if(res.exists())return showResult(res.data());
  const d=available.docs.find(doc=>doc.id===AID);
  if(!d){
   notify(false);inboxPending=0;updateNav();
   pane.innerHTML='<span class="tag">Lớp Test đầu vào</span><h1>Đang chờ cô mở bài test '+level+'</h1><p>Em đã vào đúng lớp. Đề sẽ hiện tại đây khi cô mở bài. Em không cần nhập lại mã.</p><button class="btn light" data-page="myAssignments">Kiểm tra lại</button> <button class="btn light" data-page="studentLogin">Chọn hồ sơ khác</button>';
   inboxUnsub=api.onSnapshot(query,snap=>{
    if(pane.isConnected&&validProfile()&&!snap.metadata.fromCache&&snap.docs.some(doc=>doc.id===AID))void studentHome();
   },()=>{if(pane.isConnected)pane.innerHTML='Chưa kết nối được với lớp. <button class="btn light" data-page="myAssignments">Thử lại</button>'});
   return;
  }
  if(!d.data()?.active||!valid(d.data(),exam))throw Error();
  const paper=nmBuildPaper(JSON.parse(d.data().payload));
  if(paper.count!==total)throw Error('Số câu không khớp.');
  const info={uid,sid,cid:CID,aid:AID,total,name:enrollment.name,className:NAME,title:TITLE,db,api,paper,storage:localStorage};
  const r=run={uid,sid,paper,exam,session:makeEntranceSession(info),working:false};
  if(a.data()?.status==='inProgress'){
   if(r.session.hasPending()){
    pane.textContent='Đang gửi bài đã khóa…';const saved=await r.session.recover();
    if(saved&&same(r)&&pane.isConnected)return showResult(saved);
   }
   if(!pane.isConnected)return;
   pane.textContent='Bài đã bắt đầu trên một phiên khác hoặc bị gián đoạn. Em không thể làm lại. Hãy báo giáo viên kiểm tra.';return;
  }
  if(a.data()?.status==='locked'){pane.textContent='Bài đã bị khóa. Hãy báo giáo viên.';return}
  notify(true);inboxPending=1;updateNav();
  pane.innerHTML='<span class="tag">Thông báo mới · Test đầu vào</span><h1>Bài test '+level+'</h1><p><strong id="nmName"></strong>, em có một bài cần làm.</p><h2>Kiểm tra Tiếng Anh cơ bản</h2><p>'+total+' câu · 1 điểm mỗi câu · Tổng điểm '+total+'</p><p class="nm-entry-warn">Không sao chép hoặc dán. Khi em chuyển tab, rời ứng dụng, đóng hoặc tải lại trang, hệ thống khóa và nộp ngay phần đã làm. Hãy ở lại màn hình này cho đến khi nộp xong.</p><button type="button" class="btn yellow" id="nmBegin">Bắt đầu làm bài</button> <button class="btn light" data-page="studentLogin">Chọn hồ sơ khác</button><p role="status" id="nmStartStatus"></p>';
  el('#nmName').textContent=studentDisplayName(enrollment.name);
  el('#nmBegin').onclick=async e=>{
   const b=e.currentTarget;if(!same(r)||b.disabled)return;b.disabled=true;
   try{
    if(!await r.session.start())throw Error();
    if(!same(r)||!pane.isConnected||document.hidden){void r.session.finish('interrupted').catch(()=>{});return}
    active={assigned:true,preview:false,cid:CID,id:AID,cat:CAT,classCat:CAT,title:TITLE,className:NAME,stations:[]};
    integrity={running:true,cid:CID,aid:AID,sid};r.working=true;
    current='quiz';crumb.textContent=TITLE;
    draw(r);
   }catch{if(pane.isConnected){b.disabled=false;el('#nmStartStatus').textContent='Chưa thể bắt đầu. Kiểm tra mạng, quyền truy cập và trạng thái bài.'}}
  };
 }catch{if(pane.isConnected){pane.innerHTML='Chưa tải hoặc gửi được bài. Hãy kiểm tra mạng. <button class="btn light" data-page="myAssignments">Thử lại</button>'}}
}
function draw(r){
 const {total,level}=r.exam;
 const topic=r.exam===PRIMARY?'Sử dụng thì hiện tại đơn và hiện tại tiếp diễn.':'Sử dụng bốn thì hiện tại đơn, hiện tại tiếp diễn, quá khứ đơn và hiện tại hoàn thành.';
 app.classList.add('exam-protected');
 app.innerHTML='<h1>Kiểm tra Tiếng Anh cơ bản</h1><p id="nmIdentity"></p><p>'+topic+'</p><div class="nm-en-row nm-entry-bar"><strong id="nmQCount"></strong><button class="btn yellow" id="nmSubmit">Nộp bài</button></div><div id="nmPaper" data-protected-material></div><button class="btn yellow" id="nmSubmitEnd">Nộp bài</button><div class="nm-entry-footer">Học tiếng Anh cùng cô Ngọc Minh</div><span class="nm-entry-stamp" aria-hidden="true">Ngoc Minh 0936.236.966</span>';
 el('#nmIdentity').textContent=studentDisplayName(enrollment.name)+' · Test đầu vào · '+level;
 let answers=Array(total).fill('');
 function changed(a){
  if(!same(r)||!r.working)return;answers=a;
  el('#nmQCount').textContent='Đã làm '+r.paper.filled(a)+'/'+total+' câu';
  try{r.session.change(a)}catch{toast('Bộ nhớ thiết bị đã đầy. Hãy nộp bài khi đang có mạng.')}
 }
 r.paper.render(el('#nmPaper'),answers,changed);changed(answers);scrollTo(0,0);
 el('#nmSubmitEnd').onclick=el('#nmSubmit').onclick=()=>{
  if(!same(r)||!r.working)return;
  const left=r.paper.missing(answers),d=document.createElement('dialog');d.className='nm-en-confirm';
  d.innerHTML='<h2>Xác nhận nộp bài</h2><p>'+(left.length?'Còn '+left.length+' câu chưa làm.':'Đã làm đủ '+total+' câu.')+' Sau khi nộp, em không thể sửa bài.</p><div class="nm-en-row"><button class="btn light">Quay lại</button><button class="btn yellow">Xác nhận nộp</button></div>';
  app.append(d);d.querySelector('button').onclick=()=>{d.remove();if(left.length)el('[data-nm-q="'+left[0]+'"]')?.scrollIntoView({block:'center'})};d.querySelector('.yellow').onclick=()=>finish('manual');d.showModal();
 };
}
async function finish(reason){
 const r=run;if(!r?.working)return;
 r.working=false;integrity=null;active=null;current='myAssignments';app.classList.remove('exam-protected');
 const promise=r.session.finish(reason);
 app.innerHTML='<section class="panel" id="nmSending"><h1>Bài đã khóa</h1><p>Đang nộp bài cho giáo viên…</p></section>';scrollTo(0,0);
 const pane=el('#nmSending');
 try{
  const saved=await promise;
  if(same(r)&&pane.isConnected)showResult(saved);
 }catch{if(same(r)&&pane.isConnected){pane.innerHTML='<h2>Bài đã khóa, đang chờ gửi</h2><p>Giữ nguyên trình duyệt và kết nối lại mạng để gửi phần đã làm.</p><button class="btn yellow" data-page="myAssignments">Gửi lại</button>';pane.dataset.retry='1'}}
}
function retry(){if(member()&&!document.hidden&&el('#nmSending[data-retry]'))route('myAssignments')}
window.addEventListener('online',retry);window.addEventListener('pageshow',retry);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)retry()});
document.addEventListener('freeze',()=>{if(run?.working)void finish('hidden')},true);
window.addEventListener('pagehide',()=>{if(run?.working)void finish('pagehide')},true);
document.addEventListener('visibilitychange',()=>{if(run?.working&&document.hidden)void finish('hidden')},true);
})();
