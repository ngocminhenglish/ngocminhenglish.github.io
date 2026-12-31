/* NgocMinh English: read-only worksheet inventory, admin session only.
   No source content, keys, or student information is bundled or published. */
(function(){
'use strict';
const focusGrades=new URLSearchParams(location.search).get('worksheetAudit')==='2-9';
const GROUPS=focusGrades?Array.from({length:8},(_,i)=>'grade'+(i+2)):['grade1','grade2','grade3','grade4','grade5','grade6','grade7','grade8','grade9','grammar','starters','movers','flyers'];
const reviewTasks=new Set(["v2-g6-u01-e20", "v2-g6-u02-e22", "v2-g6-u03-e22", "v2-g6-u04-e21", "v2-g6-u05-e25", "v2-g6-u06-e25", "v2-g6-u07-e24", "v2-g6-u08-e22", "v2-g6-u10-e22", "v2-g6-u11-e03", "v2-g6-u11-e24", "v2-g6-u12-e04", "v2-g6-u12-e26"]);
const has=v=>v!==null&&v!==undefined&&String(v).trim()!=='';
const keys=q=>[q.a,...(Array.isArray(q.accepted)?q.accepted:[]),...(Array.isArray(q.g9Answers)?q.g9Answers:[]),...(Array.isArray(q.accept)?q.accept:[])].filter(has);
const compact=(v,max=6000)=>typeof v==='string'&&!v.startsWith('data:')?v.slice(0,max):undefined;
const kinds=['gsTask','gs4Task','sbTask','miniTask','oxTask'];
const taskOf=s=>kinds.map(k=>s[k]).find(Boolean);
const isFixedChoice=q=>q.type==='mc'&&Array.isArray(q.o);
const displayCat=c=>cats.find(x=>x.id===c)?.name||c;
const invalid='[NM-AUDIT-INVALID-ANSWER-9827]';
const brief=q=>({q:compact(q.q,4000),type:q.type,manual:!!q.manual,a:Array.isArray(q.a)?q.a.map(v=>compact(v,1000)):compact(q.a,1000),accepted:Array.isArray(q.accepted)?q.accepted.map(v=>compact(v,1000)):undefined,o:Array.isArray(q.o)?q.o.slice(0,60).map(v=>compact(v,1200)):undefined,hasImage:!!(q.image||q.images||q.pic||q.pics)});
function auditRows(rows,c,manualIds,report){
 const result={program:c,verifiedQuestions:0,teacherReview:0,worksheets:0,questions:0,ready:0,missing:0,reviewWithKey:0,manualActivities:0,formatIssues:0,scoreChecks:0,scoreFailures:0,specialQuestions:0};
 const add=(w,s,si,qi,q,issue)=>report.issues.push({program:c,id:w.id,title:w.title,unit:w.unit,station:si+1,activity:s.name||s.title,question:qi===null?null:qi+1,issue,stem:brief(q||{}),context:compact(s.context||taskOf(s)?.prompt,12000),hasReference:!!(s.images||s.image||s.as2Image||s.as3Image||s.as4Image||s.art||s.digital?.reference||taskOf(s)?.pic||taskOf(s)?.bank),hasAudio:!!(s.audio||taskOf(s)?.audio)});
 for(const w of rows){if(!Array.isArray(w.stations)||!w.stations.length){if(!w.flash){result.manualActivities++;add(w,{},0,null,{},'Bài chưa có phần câu hỏi');}continue;}result.worksheets++;const manualOnly=manualIds.has(w.id);
  for(const [si,s] of w.stations.entries()){
   const special=taskOf(s),qs=special?.questions||s.questions;
   if(!Array.isArray(qs)||!qs.length){result.manualActivities++;add(w,s,si,null,{},'Hoạt động không có câu tự chấm');continue;}
   if(special&&Array.isArray(s.questions)&&s.questions.length!==qs.length){result.formatIssues++;add(w,s,si,null,{},'Số câu của bộ tương tác khác số câu tính điểm');}
   for(const [qi,q] of qs.entries()){
    result.questions++;if(q.gvVerified)result.verifiedQuestions++;
    const variants=special?(Array.isArray(q.a)?q.a:[q.a]).filter(has):keys(q);
    if(special)result.specialQuestions++;
    if(qi===0&&/đáp án\s*[:：]|answer key\s*[:：]/i.test([s.context,...qs.map(x=>x.q)].join(' '))){result.formatIssues++;add(w,s,si,qi,q,'Kiểm tra đáp án hiển thị trong đề');}
    if(qi===0&&/(?:^|[.·:]\s*)listen(?:ing)?\b/i.test(s.name||special?.name||'')&&!(s.audio||special?.audio||s.images?.length||s.art||w.audio||qs.some(x=>x.audio))){add(w,s,si,qi,q,'Kiểm tra hướng dẫn nghe và tệp âm thanh');}
    if(!variants.length){
     const personal=q.manual&&w.cat==='grade6'&&w.version===2&&String(w.id).replace(/^nm-/,'')==='v2-g6-u12-e17'&&/would you like.+why/i.test(q.q||'');
     const review=personal||q.manual&&w.cat==='grade6'&&w.version===2&&reviewTasks.has(String(w.id).replace(/^nm-/,''))&&/^(?:Writing|Phonetics)\s*·/i.test(w.title||'')&&/(?:write|paragraph|practi[cs]e saying|stressed words|email|composition|information below|what sport)/i.test([s.name,s.context,w.title].join(' '));
     if(review){result.teacherReview++;add(w,s,si,qi,q,personal?'Câu hỏi ý kiến cá nhân cần giáo viên đánh giá':'Bài viết hoặc phát âm cần giáo viên đánh giá');}
     else{result.missing++;add(w,s,si,qi,q,'Thiếu đáp án');}continue;
    }
    if(q.manual||manualOnly){result.reviewWithKey++;add(w,s,si,qi,q,'Có đáp án tham khảo nhưng chưa tự chấm');continue;}
    const eq=special?null:isV2(w)?v2Eq:isCorrect;
    let broken=false;
    if(isFixedChoice(q)&&!q.o.some(o=>variants.some(a=>String(a)===String(o)))){result.formatIssues++;broken=true;add(w,s,si,qi,q,'Đáp án không nằm trong lựa chọn');}
    if(special&&Array.isArray(q.o)&&!q.o.some(o=>variants.some(a=>String(a).trim().toLowerCase()===String(o).trim().toLowerCase()))){result.formatIssues++;broken=true;add(w,s,si,qi,q,'Đáp án không khớp lựa chọn trong bộ tương tác');}
    if(special&&special.kind==='match'&&Array.isArray(special.targets)&&!variants.some(a=>special.targets.some(t=>t.id===a))){result.formatIssues++;broken=true;add(w,s,si,qi,q,'Đáp án nối không có đích tương ứng');}
    if(eq){try{
      // Explicit alternatives are real responses. A slash-delimited display key is not a single response.
      const values=Array.isArray(q.accepted)&&q.accepted.length?q.accepted.filter(has):variants;
      const wrong=isFixedChoice(q)?q.o.filter(v=>!variants.some(a=>String(a)===String(v))):[];
      result.scoreChecks+=values.length+wrong.length+2;
      if(!values.length||values.some(a=>!eq(q,a))||wrong.some(a=>eq(q,a))||eq(q,'')||eq(q,invalid)){result.scoreFailures++;broken=true;add(w,s,si,qi,q,'Hàm tự chấm không vượt kiểm thử đúng/sai');}
    }catch(e){result.scoreFailures++;broken=true;add(w,s,si,qi,q,'Lỗi hàm tự chấm: '+String(e.message||e).slice(0,160));}}
    if(!broken)result.ready++;
   }
  }
 }
 return result;
}
function mount(){
 if(!isAdmin()||current!=='classes'||app.querySelector('#nmWorksheetAudit'))return;
 const el=document.createElement('section');el.className='panel';el.id='nmWorksheetAudit';
 el.innerHTML='<h2>Rà soát đáp án và tự chấm</h2><p>Kiểm tra kho bài hiện tại của NgocMinh English: lớp 1–9, Grammar, Starters, Movers và Flyers. Không sửa học liệu, không tạo bài nộp, không đọc hồ sơ học sinh.</p><button class="btn green" id="nmAuditRun" type="button">Rà soát toàn bộ kho</button> <button class="btn light" id="nmAuditDownload" type="button" disabled>Tải báo cáo rà soát (JSON)</button><p id="nmAuditStatus" role="status" aria-live="polite"></p><div id="nmAuditResults" class="table-scroll"></div>';
 if(focusGrades){
   el.querySelector('h2').textContent='Rà soát worksheet lớp 2–9';
   el.querySelector('p').textContent='Bấm Rà soát lớp 2–9, đợi kiểm tra xong rồi tải báo cáo JSON. Báo cáo có nội dung đề và đáp án riêng của giáo viên. Không có hồ sơ hoặc điểm học sinh.';
   el.querySelector('#nmAuditRun').textContent='Rà soát lớp 2–9';
   el.style.scrollMarginTop='150px';
   requestAnimationFrame(()=>{if(el.isConnected&&current==='classes')el.scrollIntoView({block:'start'});});
 }
 app.prepend(el);
 const run=el.querySelector('#nmAuditRun'),download=el.querySelector('#nmAuditDownload'),status=el.querySelector('#nmAuditStatus'),results=el.querySelector('#nmAuditResults');let latest=null;
 const check=()=>{if(!isAdmin()||!el.isConnected||current!=='classes')throw Error('Đã dừng: phiên quản trị hoặc trang đã thay đổi.');};
 const write=(s)=>{status.textContent=s;};
 run.onclick=async()=>{
  if(run.disabled)return;run.disabled=true;download.disabled=true;latest=null;results.replaceChildren();
  const report={schema:'nm-worksheet-audit-v1',site:location.hostname,createdAt:new Date().toISOString(),scope:'Current curriculum, excludes assignments and results; no student information',groups:[],coverage:[],issues:[]};
  const load=async(label,fn)=>{check();write('Đang kiểm tra: '+label+'…');try{const result=await fn();check();report.coverage.push({source:label,status:result===false?'not-available':'read'});}catch(e){check();report.coverage.push({source:label,status:'error',reason:String(e.code||e.message||e).slice(0,300)});}};
  const none=(program,rows,label)=>{if(!Array.isArray(rows))return;for(const t of rows){report.issues.push({program,id:t.id,title:label,activity:t.name,issue:'Hoạt động ngoài bài tự chấm – cần phân loại',context:compact(t.prompt,12000),hasReference:!!(t.pic||t.bank||t.extra?.length),hasAudio:!!t.audio});}};
  try{
   for(const c of GROUPS)await load(displayCat(c)+' – dữ liệu gốc',async()=>{await ensureProgram(c);return worksheets.some(w=>w.cat===c&&w.stations?.length);});
   for(const [g,mod,cfg] of [[3,window.GlobalSuccess3Live,window.GlobalSuccess3Config],[4,window.GlobalSuccess4Live,window.GlobalSuccess4Config]]){
    for(const n of Object.keys(cfg||{}).map(Number))await load('Global Success '+g+' · Unit '+n,async()=>{
     if(!mod||!await mod.load(n))return false;
     if(typeof mod.manualRows==='function'){none('grade'+g,mod.manualRows(n),'Global Success '+g+' Unit '+n);return true;}
     // Read only the catalog when the older module is still cached.
     const ref=g===3?api.doc(db,'globalSuccess3','unit'+n,'tasks','catalog-0'):api.doc(db,'curriculum','grade4','tasks','gs4-u'+String(n).padStart(2,'0')+'-catalog-0');
     const snap=await api.getDocFromServer(ref);
     if(!snap.exists())return false;const d=JSON.parse(snap.data().payload);none('grade'+g,(d.tasks||[]).filter(t=>!t.questions?.length),'Global Success '+g+' Unit '+n);return true;
    });
   }
   if(!focusGrades){
   await load('Starters · Mini Trainer',async()=>{if(!window.MiniTrainerLive)return false;await window.MiniTrainerLive.load();none('starters',window.MiniTrainerLive.manualRows(),'Mini Trainer');return window.MiniTrainerLive.ready();});
   for(let n=1;n<=4;n++)await load('Starters · Oxford · Test '+n,async()=>{if(!window.OxfordStartersLive)return false;await window.OxfordStartersLive.load(n);none('starters',window.OxfordStartersLive.manualRows(n),'Oxford Starters Test '+n);return window.OxfordStartersLive.ready(n);});
   for(const [c,mods,cfg] of [['starters',window.StartersBooksLive,window.StartersBooksConfig],['movers',window.MoversBooksLive,window.MoversBooksConfig],['flyers',window.FlyersBooksLive,window.FlyersBooksConfig]])for(const [book,config] of Object.entries(cfg||{})){
    const mod=mods?.[book];for(const n of Object.keys(config.tests||{}).map(Number))await load(displayCat(c)+' · '+(config.title||book)+' · '+n,async()=>{if(!mod)return false;await mod.load(n);none(c,mod.manualRows(n),(config.title||book)+' '+n);return mod.ready(n);});
   }
   }
   check();
   for(const c of GROUPS){
    const manual=/^grade[6-9]$/.test(c)?window['G'+Number(c.slice(5))+'_MANUAL']||[]:[];
    const practice=c==='grade9'?[...G9_TOPIC_PRACTICE.values()].flat():[];
    const all=[...worksheets.filter(w=>w.cat===c&&(!focusGrades||(!w.flash&&!/-demo$/.test(w.id)&&(isTask(w)||w.stations?.some(s=>s.questions?.length))))),...practice,...manual],unique=[...new Map(all.filter(w=>w?.id).map(w=>[w.id,w])).values()];
    report.groups.push(auditRows(unique,c,new Set(manual.map(w=>w.id)),report));
   }
   check();report.missingExcludesTeacherReview=true;report.range=focusGrades?'2-9':'all';latest=report;download.disabled=false;
   const headers=['Chương trình','Bài đã đọc','Câu','Có thể tự chấm*','Câu thiếu đáp án','Có key cần xem lại','Lỗi dạng bài / chấm','Hoạt động chưa có câu','Câu dùng bản sửa GV','Viết, phát âm và ý kiến riêng cần GV'];
   const t=document.createElement('table'),head=t.createTHead().insertRow();for(const h of headers){const th=document.createElement('th');th.textContent=h;head.append(th);}
   const body=t.createTBody();for(const g of report.groups){const tr=body.insertRow();for(const v of [displayCat(g.program),g.worksheets,g.questions,g.ready,g.missing,g.reviewWithKey,g.formatIssues+g.scoreFailures,g.manualActivities,g.verifiedQuestions,g.teacherReview])tr.insertCell().textContent=String(v);}
   const foot=document.createElement('p');foot.textContent='* Kiểm tra key và khả năng tự chấm theo dạng dữ liệu; không khẳng định từng key đúng nội dung hoặc bài thực tế đã lưu Firebase. Các bộ Cambridge/GS đặc biệt được kiểm tra cấu trúc. Các hoạt động Speaking/vẽ/thực hành cần phân loại riêng.';
   const warnings=report.coverage.filter(r=>r.status!=='read');const list=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Nguồn chưa đọc đủ: '+warnings.length+' / '+report.coverage.length;list.append(summary);for(const w of warnings){const p=document.createElement('p');p.textContent=w.source+' – '+(w.reason||'Chưa có dữ liệu trong danh mục');list.append(p);}results.append(t,foot,list);
   write('Đã rà soát '+report.groups.reduce((n,g)=>n+g.worksheets,0)+' bài có trạm, '+report.groups.reduce((n,g)=>n+g.questions,0)+' vị trí câu và '+report.issues.length+' mục cần xem lại. Tải báo cáo để đối chiếu file GV. Không có dữ liệu học sinh.');
  }catch(e){if(el.isConnected)write('Chưa hoàn tất: '+(e.message||e.code||e));}finally{run.disabled=false;}
 };
 download.onclick=()=>{try{check();if(!latest)return;const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(latest)],{type:'application/json'}));a.href=url;a.download=focusGrades?'NgocMinh_RaSoat_Worksheet_Lop2-9.json':'NgocMinh_BaoCao_RaSoat_Worksheet.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}catch(e){write(e.message);}};
}
const base=classes;classes=function(){const v=base.apply(this,arguments);mount();return v;};
if(current==='classes')mount();
})();
