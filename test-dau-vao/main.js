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
const AID='nmThcsCoBan40V1',TITLE='Bài Test đầu vào THCS',KEY='nm-intake-import';
const classDoc=()=>api.doc(db,'classes',CID),sourceRef=()=>api.doc(db,'curriculum','nmEntranceDesk','tasks','word_thcs_01');
const staff=()=>isAdmin()&&cloud.user?.uid===auth?.currentUser?.uid;
const member=()=>{
 if(!isStudent()||!nmIntakeName(enrollment?.className)||!auth?.currentUser?.isAnonymous||cloud.user?.uid!==auth.currentUser.uid)return false;
 bind(enrollment.classId,enrollment.className,enrollment.cat);return true;
};
const el=s=>app.querySelector(s);
const entered=()=>{try{return sessionStorage.getItem(KEY)}catch{return null}};
let initError='',opening=null,launch=nmLaunchEntry||!!entered(),ready=false,pendingFor='',run=null;
const notify=state=>{pendingFor=state&&member()?auth.currentUser.uid+':'+enrollment.studentId:'';window.BirthdayProfiles?.center?.repaint?.()};
window.nmEntryPending=i=>i?.type==='student'&&i.member?.classId===CID&&pendingFor===i.uid+':'+i.member.studentId;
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
.nm-intake-folder .pending{background:#f8f5f0}
.nm-entry-warn{color:#763345;border-left:4px solid #763345;background:#faeee9;padding:12px 16px;line-height:1.6}
.nm-entry-bar{position:sticky;top:var(--staff-header-height,95px);background:#fffdf7;z-index:5;padding:8px 14px;box-shadow:0 2px 10px #45362217;border-radius:12px}
.nm-entry-footer{text-align:center;margin:24px 0;font-style:italic}.nm-entry-stamp{position:fixed;top:50%;left:50%;pointer-events:none;white-space:nowrap;transform:translate(-50%,-50%) rotate(-35deg);font:bold clamp(21px,6vw,58px) Georgia;color:#51342c12;z-index:4}
.nm-en-confirm{max-width:min(95vw,460px);border:0;border-radius:14px;background:#fffcf4;color:var(--ink);padding:24px}.nm-en-confirm::backdrop{background:#1e211d66}
@media(max-width:700px){.nm-entry-bar{top:0;padding:6px 8px;gap:6px;font-size:14px}}
`;document.head.append(style);
function valid(d){return d&&d.title===TITLE&&d.className===NAME&&d.cat===CAT&&d.total===40}
async function ensure(){
 if(!staff())return;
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
 const ref=assignmentRef(CID,AID),old=await api.getDocFromServer(ref);check();
 if(old.exists()){
  if(!valid(old.data()))throw Error('Cần kiểm tra đề cũ trước khi thay đổi.');
  if(!old.data().active||old.data().dueAt)await api.updateDoc(ref,{active:true,dueAt:null});
 }else{
  const key=entered();if(!key){ready=false;return}
  const packet=await nmReadPacket('test-dau-vao/thcs.json',key,'source');
  if(packet.paper?.questions?.length!==40||packet.paper?.checks?.length!==40||!packet.doc)throw Error('Gói đề không đầy đủ.');
  await api.runTransaction(db,async tx=>{
   const snap=await tx.get(ref);check();if(snap.exists()){if(!valid(snap.data()))throw Error('Đã có đề khác.');return}
   tx.set(sourceRef(),{index:1,payload:packet.doc});
   tx.set(ref,{title:TITLE,unit:NAME,cat:CAT,total:40,payload:JSON.stringify(packet.paper),className:NAME,active:true,createdAt:api.serverTimestamp(),createdBy:user});
  });
 }
 check();ready=true;try{sessionStorage.removeItem(KEY)}catch{}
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
 if(staff()&&nmIntakeClass(getClass(cid)))return route('entrance');if(!member()||cid!==CID)return beforeAssignment(...arguments);
 if(staff())return route('entrance');
 if(aid!==AID||!member()){toast('Hãy đăng nhập bằng mã của lớp Test đầu vào.');return route('studentLogin')}
 return route('myAssignments');
};
async function manage(){
 if(!staff())return route('login');
 cloud.assignments=[];
 app.innerHTML='<button class="back" data-page="classes">‹ Lớp học</button><div class="page-heading"><h1>Bài Test đầu vào</h1><p>Lớp Test đầu vào dành cho học sinh mới. Sau khi chấm, cô tự xếp lớp cho từng em.</p></div><div id="nm-entry-admin" role="status">Đang kiểm tra lớp…</div>';
 const root=el('#nm-entry-admin');await prepare();if(!root.isConnected||!staff())return;cloud.classId=CID;
 root.innerHTML='<div class="nm-intake-folder"><div class="panel pending"><span class="as-folder-symbol"></span><div><strong>Bài test Tiểu học</strong><small>Chưa có đề</small></div></div><button class="panel" id="entryPreview"><span class="as-folder-symbol"></span><span><strong>Bài test THCS</strong><small>'+(ready?'Luôn mở · 40 câu · Xem đề':'Đang chờ kích hoạt')+'</small></span></button></div>';
 if(!ready){
  root.insertAdjacentHTML('beforeend','<div class="panel"><h2>Kích hoạt đề THCS</h2><p id="entryHint"></p><label class="field">Chọn bản Word gốc có thang điểm 40<input type="file" accept=".docx" id="entryFile"></label><p>Chỉ cần thực hiện một lần nếu chưa mở đường dẫn kích hoạt của cô.</p><button id="entryRetry" class="btn light">Thử lại</button></div>');
  el('#entryHint').textContent=initError||'Mở liên kết kích hoạt riêng của cô hoặc chọn đúng file Word đã gửi để đưa đề vào lớp.';
  el('#entryPreview').onclick=()=>el('#entryFile').click();el('#entryRetry').onclick=manage;
  el('#entryFile').onchange=async e=>{const file=e.target.files[0];if(!file||!staff())return;const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());sessionStorage.setItem(KEY,btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/=/g,''));if(root.isConnected)manage()};
  return;
 }
 const ok=document.createElement('p');ok.className='notice';ok.setAttribute('role','status');ok.textContent='Đã mở đề THCS cho toàn bộ học sinh lớp '+NAME+'. Các em dùng mã đã cấp để vào làm bài.';root.append(ok);
 root.insertAdjacentHTML('beforeend','<div class="nm-en-row"><button id="nmToMarks" class="btn light">Bài đã nộp và chấm điểm</button><button id="nmGetWord" class="btn light">Tải đề THCS (.docx)</button></div><div id="nmRoster"></div><div id="nmMarks" style="margin-top:18px;scroll-margin-top:120px"></div>');
 const marks=el('#nmMarks');
 el('#nmToMarks').onclick=()=>marks.scrollIntoView({block:'start'});
 el('#nmGetWord').onclick=async()=>{try{
  const s=await api.getDocFromServer(sourceRef());if(!staff()||!root.isConnected||!s.exists())throw Error();
  const a=document.createElement('a');a.download='Kiem_tra_Tieng_Anh_co_ban_40.docx';a.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(s.data().payload),c=>c.charCodeAt(0))],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 }catch{toast('Chưa tải được file Word.')}};
 el('#entryPreview').onclick=async()=>{
  try{const snap=await api.getDocFromServer(assignmentRef(CID,AID));if(!root.isConnected||!staff())return;
   const p=nmBuildPaper(JSON.parse(snap.data().payload));
   root.innerHTML='<button class="btn light" data-page="entrance">‹ Quay lại lớp</button><h2>Kiểm tra Tiếng Anh cơ bản</h2><p>Xem trước · 40 câu · Không lưu kết quả</p><div id="paperPreview"></div>';
   p.render(el('#paperPreview'),[],()=>{});scrollTo(0,0);
  }catch{toast('Chưa mở được đề.')};
 };
 nmTestRoster(el('#nmRoster'),CID,AID);
 nmEntranceResults(marks,CID,AID);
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
 notify(false);inboxPending=0;updateNav();
 app.innerHTML='<section class="panel intro"><span class="tag">Bài Test đầu vào THCS</span><h1>Đã nộp bài cho giáo viên</h1><p id="nmReceipt"></p><p>Giáo viên sẽ kiểm tra và chấm bài theo thang 40 điểm. Em không thể làm lại bài này.</p><button class="btn light" data-page="account">Tài khoản</button></section>';
 el('#nmReceipt').textContent=studentDisplayName(enrollment.name)+' · '+(r.detail?.[0]?.exitReason&&r.detail[0].exitReason!=='manual'?'Tự nộp do rời màn hình hoặc gián đoạn.':'Đã hoàn thành lượt kiểm tra.');
}
async function studentHome(){
 if(!member()||run?.working)return;
 stopStudentInbox();
 const cid=CID,sid=enrollment.studentId,uid=auth.currentUser.uid;
 const validProfile=()=>member()&&enrollment.classId===cid&&enrollment.studentId===sid&&auth.currentUser.uid===uid;
 app.innerHTML='<div class="panel" id="nm-student-test">Đang tải thông báo bài kiểm tra…</div>';
 const pane=el('#nm-student-test');
 try{
  if(!await verifyMember(true)||!validProfile()){if(pane.isConnected)route('studentLogin');return}
  if(!pane.isConnected)return;
  const query=api.query(api.collection(db,'classes',cid,'assignments'),api.where('active','==',true));
  const [available,a,res]=await Promise.all([api.getDocsFromServer(query),api.getDocFromServer(attRef(cid,AID,sid)),api.getDocFromServer(resultRef(cid,AID,sid))]);
  if(!pane.isConnected||!validProfile())return;
  if(res.exists())return showResult(res.data());
  const d=available.docs.find(doc=>doc.id===AID);
  if(!d){
   notify(false);inboxPending=0;updateNav();
   pane.innerHTML='<span class="tag">Lớp Test đầu vào</span><h1>Đang chờ cô mở bài test THCS</h1><p>Em đã vào đúng lớp. Đề sẽ hiện tại đây khi cô mở bài. Em không cần nhập lại mã.</p><button class="btn light" data-page="myAssignments">Kiểm tra lại</button> <button class="btn light" data-page="studentLogin">Chọn hồ sơ khác</button>';
   inboxUnsub=api.onSnapshot(query,snap=>{
    if(pane.isConnected&&validProfile()&&!snap.metadata.fromCache&&snap.docs.some(doc=>doc.id===AID))void studentHome();
   },()=>{if(pane.isConnected)pane.innerHTML='Chưa kết nối được với lớp. <button class="btn light" data-page="myAssignments">Thử lại</button>'});
   return;
  }
  if(!d.data()?.active||!valid(d.data()))throw Error();
  const paper=nmBuildPaper(JSON.parse(d.data().payload));
  const info={uid,sid,cid:CID,aid:AID,name:enrollment.name,className:NAME,title:TITLE,db,api,paper,storage:localStorage};
  const r=run={uid,sid,paper,session:makeEntranceSession(info),working:false};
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
  pane.innerHTML='<span class="tag">Thông báo mới · Test đầu vào</span><h1>Bài test THCS</h1><p><strong id="nmName"></strong>, em có một bài cần làm.</p><h2>Kiểm tra Tiếng Anh cơ bản</h2><p>40 câu · 1 điểm mỗi câu · Tổng điểm 40</p><p class="nm-entry-warn">Không sao chép hoặc dán. Khi em chuyển tab, rời ứng dụng, đóng hoặc tải lại trang, hệ thống khóa và nộp ngay phần đã làm. Hãy ở lại màn hình này cho đến khi nộp xong.</p><button type="button" class="btn yellow" id="nmBegin">Bắt đầu làm bài</button> <button class="btn light" data-page="studentLogin">Chọn hồ sơ khác</button><p role="status" id="nmStartStatus"></p>';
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
 app.classList.add('exam-protected');
 app.innerHTML='<h1>Kiểm tra Tiếng Anh cơ bản</h1><p id="nmIdentity"></p><p>Sử dụng bốn thì hiện tại đơn, hiện tại tiếp diễn, quá khứ đơn và hiện tại hoàn thành.</p><div class="nm-en-row nm-entry-bar"><strong id="nmQCount"></strong><button class="btn yellow" id="nmSubmit">Nộp bài</button></div><div id="nmPaper" data-protected-material></div><button class="btn yellow" id="nmSubmitEnd">Nộp bài</button><div class="nm-entry-footer">Học tiếng Anh cùng cô Ngọc Minh</div><span class="nm-entry-stamp" aria-hidden="true">Ngoc Minh 0936.236.966</span>';
 el('#nmIdentity').textContent=studentDisplayName(enrollment.name)+' · Test đầu vào · THCS';
 let answers=Array(40).fill('');
 function changed(a){
  if(!same(r)||!r.working)return;answers=a;
  el('#nmQCount').textContent='Đã làm '+r.paper.filled(a)+'/40 câu';
  try{r.session.change(a)}catch{toast('Bộ nhớ thiết bị đã đầy. Hãy nộp bài khi đang có mạng.')}
 }
 r.paper.render(el('#nmPaper'),answers,changed);changed(answers);scrollTo(0,0);
 el('#nmSubmitEnd').onclick=el('#nmSubmit').onclick=()=>{
  if(!same(r)||!r.working)return;
  const left=r.paper.missing(answers),d=document.createElement('dialog');d.className='nm-en-confirm';
  d.innerHTML='<h2>Xác nhận nộp bài</h2><p>'+(left.length?'Còn '+left.length+' câu chưa làm.':'Đã làm đủ 40 câu.')+' Sau khi nộp, em không thể sửa bài.</p><div class="nm-en-row"><button class="btn light">Quay lại</button><button class="btn yellow">Xác nhận nộp</button></div>';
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
