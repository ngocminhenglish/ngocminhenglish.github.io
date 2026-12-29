/* NgocMinh English — student-first Unit progress, reminders and recorded integrity events.
   This view is staff-only. It reads existing assignment, roster, result, attempt and violation documents.
   No student data is written by displaying this report. The only write is the existing explicit deadline form.
*/
(function(){
'use strict';
const styleId='nmStudentProgressStyle';
if(!document.getElementById(styleId)){
 const css=document.createElement('style');css.id=styleId;css.textContent=`
 .sr-top{margin-bottom:16px}.sr-controls{display:grid;grid-template-columns:minmax(180px,1fr) minmax(180px,1fr) minmax(180px,1fr) auto;gap:12px;align-items:end}
 .sr-controls .field{margin:0}.sr-controls .btn{height:44px}.sr-top .sr-hint{font-size:.88rem;color:#6a665e;margin:12px 0 0}
 .sr-class-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:20px 0 10px}
 .sr-class-head h2{margin:0;font-size:1.35rem}.sr-class-head p{margin:5px 0 0;color:#68665e}
 .sr-list{display:grid;gap:16px}.sr-card{background:#fffdf8;border:1px solid #e1dbd0;border-radius:15px;overflow:hidden;box-shadow:0 2px 12px #38291b09}
 .sr-card-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-bottom:1px solid #e8e2d7;flex-wrap:wrap}
 .sr-student-name{display:flex;align-items:center;gap:11px;min-width:0}.sr-number{display:flex;align-items:center;justify-content:center;flex:none;width:34px;height:34px;border-radius:10px;background:#e7efdf;color:#2f5945;font-weight:800}
 .sr-student-name h3{margin:0;overflow-wrap:anywhere;font-size:1.16rem}.sr-card-body{padding:16px 20px 18px}
 .sr-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:15px}
 .sr-metric{padding:12px 14px;border:1px solid #e8e1d5;background:#f7f4ec;border-radius:11px;min-width:0}
 .sr-metric strong{display:block;font-size:1.55rem;line-height:1.1;font-variant-numeric:tabular-nums;color:#2a4e40}
 .sr-metric span{display:block;font-size:.88rem;margin-top:5px;color:#5c5950}
 .sr-metric.warn{background:#fcf1ee;border-color:#ecd6cc}.sr-metric.warn strong{color:#913b47}
 .sr-subline{display:flex;gap:8px 14px;flex-wrap:wrap;color:#625e55;font-size:.9rem;margin:-3px 0 14px}
 .sr-subline b{color:#3a413a}.sr-block{margin-top:12px}.sr-block h4{font-size:.98rem;margin:0 0 8px;color:#304a3d}
 .sr-event-group{border:1px solid #e6ddd0;background:#fcfbf7;border-radius:10px;margin:8px 0;overflow:hidden}
 .sr-event-head{display:flex;gap:10px;justify-content:space-between;align-items:baseline;flex-wrap:wrap;background:#f4efe5;padding:10px 12px;color:#493a34}
 .sr-event-head b{overflow-wrap:anywhere}.sr-event-head span{font-weight:700;font-size:.83rem;color:#89424a;white-space:nowrap}
 .sr-event-line{display:grid;grid-template-columns:minmax(130px,1.15fr) minmax(125px,1fr) minmax(100px,.9fr);gap:10px;padding:9px 12px;border-top:1px solid #eee8de;align-items:start;font-size:.89rem}
 .sr-event-line span:last-child{text-align:right;font-variant-numeric:tabular-nums}.sr-unknown{color:#777168;font-style:italic}
 .sr-no-event{font-size:.91rem;color:#57715f;background:#edf3ea;border-radius:9px;padding:10px 12px;margin:6px 0}
 .sr-uncertain{font-size:.87rem;color:#8a5c22;background:#fff4d8;border:1px solid #f0dfb3;padding:10px 12px;border-radius:9px;margin:8px 0}
 .sr-fold{border:1px solid #e5ded1;border-radius:10px;margin-top:12px;background:#fffdfa;overflow:hidden}
 .sr-fold summary{cursor:pointer;padding:11px 13px;font-weight:700;color:#3b5146;background:#f8f5ed}
 .sr-fold[open] summary{border-bottom:1px solid #e8dfd1}.sr-fold-content{padding:11px 13px}
 .sr-lesson{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr) minmax(120px,.75fr);gap:10px;padding:9px 0;border-bottom:1px solid #eee9df;font-size:.9rem;align-items:start}
 .sr-lesson:last-child{border-bottom:0}.sr-lesson small{font-size:.85rem;color:#6a645c}.sr-lesson b{overflow-wrap:anywhere}
 .sr-good{color:#356247}.sr-missing{color:#9b4446}.sr-pill{display:inline-block;padding:4px 8px;border-radius:15px;font-size:.82rem;font-weight:700;background:#f3ede0;color:#715b3d}
 .sr-pill.overdue{background:#f9e7e8;color:#8e3744}.sr-pill.soon{background:#fff2ce;color:#805d17}
 .sr-actions{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.sr-copy-note{font-size:.79rem;color:#6b655b}
 .sr-deadline-form{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:12px;align-items:end}
 .sr-deadline-form .field{margin:0}.sr-deadline-form .btn{height:44px}
 .sr-summary{display:flex;flex-wrap:wrap;gap:8px 16px;margin:8px 0;color:#59564c;font-size:.92rem}
 @media(max-width:900px){.sr-controls{grid-template-columns:repeat(2,minmax(0,1fr))}.sr-deadline-form{grid-template-columns:1fr 1fr}.sr-lesson{grid-template-columns:1.4fr 1fr}.sr-lesson small{grid-column:1/-1}.sr-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}
 @media(max-width:560px){.sr-controls,.sr-deadline-form{grid-template-columns:1fr}.sr-card-top,.sr-card-body{padding:12px}.sr-event-line{grid-template-columns:1fr 1fr}.sr-event-line span:last-child{grid-column:1/-1;text-align:left}.sr-lesson{grid-template-columns:1fr}.sr-lesson small{grid-column:auto}.sr-metric{padding:10px}.sr-number{width:29px;height:29px}.sr-class-head h2{font-size:1.2rem}}
 `;document.head.append(css);
}
const tMs=v=>{
 if(!v)return 0;
 if(typeof v.toMillis==='function')return v.toMillis();
 if(typeof v.toDate==='function')return v.toDate().getTime();
 if(typeof v.seconds==='number')return v.seconds*1000+Math.floor((v.nanoseconds||0)/1e6);
 return 0;
};
const when=v=>{const ms=tMs(v);return ms>0?new Date(ms).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour12:false}):'Không có thời điểm';};
const clock=ms=>{
 if(!Number.isFinite(ms)||ms<0)return null;
 if(ms<1000)return 'Dưới 1 giây';
 const sec=Math.floor(ms/1000),d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60),s=sec%60;
 return [d?d+' ngày':'',h?h+' giờ':'',m?m+' phút':'',s?s+' giây':''].filter(Boolean).join(' ')||'Dưới 1 giây';
};
const leaveReason=r=>r==='hidden'||r==='blur';
const reasonLabel=r=>({
 hidden:'Rời tab / ứng dụng',blur:'Rời cửa sổ làm bài',pagehide:'Đóng / tải lại trang',
 left:'Rời trang bài tập',interrupted:'Phiên làm bài bị gián đoạn'
})[r]||'Gián đoạn khác';
const duration=e=>{
 if(!leaveReason(e.reason))return null;
 // A duration is only available with a recorded return time; never use
 // a submission time, an unlock time, or the current time as a proxy.
 const a=tMs(e.flaggedAt),b=tMs(e.returnedAt);
 if(e.reportOnly===true){
  return a>0&&b>=a&&Number.isSafeInteger(e.durationMs)&&e.durationMs>=0&&e.durationMs<=7*86400000?clock(e.durationMs):null;
 }
 return a>0&&b>=a?clock(b-a):null;
};
const durationText=e=>leaveReason(e.reason)?(duration(e)||(e.reportOnly===true?'Chưa ghi nhận được thời lượng':'Chưa có dữ liệu thời lượng')):'Không áp dụng';
const countLabel=(n,incomplete)=>incomplete?(n?'≥ '+n:'—'):String(n);
const normName=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLocaleLowerCase('vi').trim();
const notice=(s,kind='sr-uncertain')=>'<p class="'+kind+'">'+esc(s)+'</p>';
const classOK=c=>!!c&&isStaff()&&canManage(c.id)&&c.active&&!c.archived;
const near=a=>deadlineMs(a)>0&&deadlineMs(a)<=Date.now()+86400000;
const dueSoon=a=>deadlineMs(a)>Date.now()&&deadlineMs(a)<=Date.now()+86400000;
const late=a=>deadlineMs(a)>0&&deadlineMs(a)<=Date.now();
const sorted=arr=>[...arr].sort((a,b)=>bulkUnitSort(a.title||'',b.title||'')||String(a.id).localeCompare(String(b.id)));

function studentEvents(a,s,roster){
 const es=(a.violations||[]).filter(e=>e.reason!=='deadline'&&unitMatch(roster,e)===s.id).map(e=>({...e,source:'history'}));
 const att=(a.attempts||[]).find(v=>v.id===s.id);
 // For old records that have a final locked state but no corresponding
 // history, show the observed lock as a fallback, never twice.
 if(att?.status==='locked'&&att.reason&&att.reason!=='deadline'){
  const stamp=tMs(att.flaggedAt);
  const same=es.some(e=>e.reason===att.reason&&(stamp&&tMs(e.flaggedAt)?tMs(e.flaggedAt)===stamp:true));
  if(!same)es.push({reason:att.reason,flaggedAt:att.flaggedAt,source:'attempt'});
 }
 return es.sort((a,b)=>tMs(a.flaggedAt)-tMs(b.flaggedAt));
}
function studentCell(a,s,roster){
 const base=unitCell(a,s,roster);const att=(a.attempts||[]).find(v=>v.id===s.id);
 // A submitted attempt without a matching result is not "not started".
 if(!base.done&&(base.uncertain||att?.status==='submitted')){
  base.label=att?.status==='submitted'?'Đã ghi nhận nộp – chưa tìm thấy kết quả, cần đối chiếu':'Chưa đối chiếu được kết quả nộp';base.uncertain=true;base.pendingVerification=true;
 }
 const es=studentEvents(a,s,roster);
 return {a,...base,es,att};
}
function studentSummary(lessons,s,roster){
 const cells=lessons.map(a=>studentCell(a,s,roster));
 const submitted=cells.filter(x=>x.done).length,unverified=cells.filter(x=>!x.done&&x.pendingVerification).length;
 const notSubmitted=cells.filter(x=>!x.done&&!x.pendingVerification);
 const reminders=notSubmitted.filter(x=>near(x.a));
 const points=cells.filter(x=>x.point!=null).map(x=>x.point);
 const leave=cells.reduce((n,x)=>n+x.es.filter(e=>leaveReason(e.reason)).length,0);
 const other=cells.reduce((n,x)=>n+x.es.filter(e=>!leaveReason(e.reason)).length,0);
 const unknownDuration=cells.reduce((n,x)=>n+x.es.filter(e=>leaveReason(e.reason)&&!duration(e)).length,0);
 const incomplete=lessons.some(a=>a.violationsUnavailable||(a.violations||[]).some(e=>e.reason!=='deadline'&&!unitMatch(roster,e)));
 const uncertain=cells.some(x=>x.uncertain);
 return {s,cells,submitted,unverified,notSubmitted,reminders,leave,other,unknownDuration,incomplete,uncertain,average:points.length?(points.reduce((a,b)=>a+b,0)/points.length).toFixed(1):'—'};
}

async function loadLessons(cid,lessons,alive){
 const result=[];
 for(let i=0;i<lessons.length;i+=5){
  if(!alive())return null;
  const chunk=await Promise.all(lessons.slice(i,i+5).map(async a=>{
   const coll=name=>api.collection(db,'classes',cid,'assignments',a.id,name);
   const [rs,at,logs]=await Promise.all([
    api.getDocsFromServer(coll('results')),api.getDocsFromServer(coll('attempts')),
    api.getDocsFromServer(coll('violations')).then(s=>({docs:s.docs,available:true})).catch(()=>({docs:[],available:false}))
   ]);
   return {...a,results:rs.docs.map(d=>({...d.data(),id:d.id})),attempts:at.docs.map(d=>({...d.data(),id:d.id})),
    violations:logs.docs.map(d=>({...d.data(),id:d.id})),violationsUnavailable:!logs.available};
  }));
  if(!alive())return null;result.push(...chunk);
 }
 return result;
}
async function assignmentsAndRoster(c,alive,reminderOnly=false){
 const [rs,as]=await Promise.all([api.getDocsFromServer(rosterRef(c.id)),api.getDocsFromServer(api.collection(db,'classes',c.id,'assignments'))]);
 if(!alive())return null;
 const roster=rs.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>unitName(a.name).localeCompare(unitName(b.name),'vi',{numeric:true}));
 const assignments=as.docs.map(d=>({...d.data(),id:d.id})).filter(a=>a.active===true&&(!reminderOnly||near(a)));
 const lessons=await loadLessons(c.id,sorted(assignments),alive);
 if(!alive()||!lessons)return null;return {c,roster,lessons};
}
function studentText(c,scope,st){
 const s=st.s,lines=['NgocMinh English – BÁO CÁO HỌC SINH','Học sinh: '+unitName(s.name),'Lớp: '+c.name,'Phạm vi: '+scope,
  'Được giao: '+st.cells.length+' bài','Đã nộp: '+st.submitted+' bài','Chưa nộp: '+st.notSubmitted.length+' bài'+(st.unverified?' · '+st.unverified+' bài cần đối chiếu trạng thái nộp':''),
  'Quá hạn: '+st.notSubmitted.filter(x=>late(x.a)).length+' bài','Điểm trung bình bài đã chấm: '+(st.average==='—'?'Chưa có điểm':st.average+'/10'),
  'Số lượt rời tab/cửa sổ'+(st.incomplete?' đã đọc được (chưa đủ lịch sử)':' đã ghi nhận')+': '+countLabel(st.leave,st.incomplete),
  'Gián đoạn khác: '+countLabel(st.other,st.incomplete),''];
 lines.push('LỊCH SỬ RỜI BÀI / GIÁN ĐOẠN');
 const flagged=st.cells.filter(x=>x.es.length);
 if(!flagged.length)lines.push(st.incomplete?'Chưa đọc được đầy đủ lịch sử.':'Chưa ghi nhận lượt rời bài.');
 else flagged.forEach(x=>{lines.push('• '+x.a.title);x.es.forEach((e,i)=>lines.push('  '+(i+1)+'. '+reasonLabel(e.reason)+' · '+when(e.flaggedAt)+' · '+durationText(e)+(duration(e)?' · Quay lại: '+when(e.returnedAt):'')+(e.source==='attempt'?' · Theo trạng thái khóa':'')));});
 lines.push('','DANH SÁCH BÀI ĐƯỢC GIAO');
 st.cells.forEach((x,i)=>lines.push((i+1)+'. '+x.a.title+' — '+x.label+' · Hạn: '+vnDeadline(x.a)));
 if(st.reminders.length){lines.push('','BÀI CẦN NHẮC HẠN');st.reminders.forEach(x=>lines.push('• '+x.a.title+' — '+(late(x.a)?'QUÁ HẠN':'SẮP ĐẾN HẠN')+' '+vnDeadline(x.a)));}
 if(st.unknownDuration)lines.push('Lưu ý: '+st.unknownDuration+' lượt chưa ghi được thời lượng; không ước lượng từ giờ nộp hoặc mở khóa.');
 if(st.uncertain)lines.push('Có dữ liệu cần giáo viên đối chiếu trước khi xác nhận.');
 if(st.incomplete)lines.push('Một số lịch sử rời bài chưa tải được; số lượt có thể còn thiếu.');
 return lines.join('\n');
}
function reminderText(c,scope,stats){
 const pending=stats.filter(s=>s.reminders.length);
 return ['NgocMinh English – NHẮC HẠN NỘP',c.name,scope,pending.length+' học sinh có bài cần nhắc','',
 ...pending.flatMap((s,i)=>[(i+1)+'. '+unitName(s.s.name)+' – '+s.reminders.length+' bài',...s.reminders.map(x=>'  • '+x.a.title+' · '+(late(x.a)?'QUÁ HẠN':'SẮP ĐẾN HẠN')+' '+vnDeadline(x.a)+(x.uncertain?' (cần đối chiếu)':''))]),
 pending.length?'':'Không có bài cần nhắc trong phạm vi này.'].join('\n');
}
const metric=(n,label,warn=false)=>'<div class="sr-metric'+(warn?' warn':'')+'"><strong>'+esc(n)+'</strong><span>'+esc(label)+'</span></div>';
function eventGroups(st){
 const flagged=st.cells.filter(x=>x.es.length);
 let out='<div class="sr-block"><h4>Lịch sử rời bài / gián đoạn</h4>';
 if(!flagged.length)return out+notice(st.incomplete?'Chưa tải đủ lịch sử; chưa thể kết luận không có lượt rời bài.':'Chưa ghi nhận lượt rời bài.',st.incomplete?'sr-uncertain':'sr-no-event')+'</div>';
 out+=flagged.map(x=>'<div class="sr-event-group"><div class="sr-event-head"><b>'+esc(x.a.title)+'</b><span>'+x.es.filter(e=>leaveReason(e.reason)).length+' lượt rời tab/cửa sổ'+(x.es.some(e=>!leaveReason(e.reason))?' · '+x.es.filter(e=>!leaveReason(e.reason)).length+' gián đoạn khác':'')+'</span></div>'+
  x.es.map((e,i)=>'<div class="sr-event-line"><span><b>Lần '+(i+1)+'</b> · '+esc(reasonLabel(e.reason))+(e.source==='attempt'?'<small> · Theo trạng thái khóa</small>':'')+ '</span><span>Rời lúc: '+esc(when(e.flaggedAt))+(duration(e)?'<br>Quay lại: '+esc(when(e.returnedAt)):'')+'</span><span class="'+(!duration(e)?'sr-unknown':'')+'">'+esc(durationText(e))+'</span></div>').join('')+'</div>').join('');
 if(st.unknownDuration)out+='<p class="sr-copy-note">Lượt chưa ghi nhận đủ hai mốc thời gian sẽ không được ước lượng.</p>';
 return out+'</div>';
}
function lessonList(st){
 return '<details class="sr-fold"><summary>Chi tiết '+st.cells.length+' bài được giao</summary><div class="sr-fold-content">'+(st.cells.length?st.cells.map((x,i)=>'<div class="sr-lesson"><b>'+(i+1)+'. '+esc(x.a.title)+'</b><span class="'+(x.done?'sr-good':x.pendingVerification?'sr-unknown':'sr-missing')+'">'+esc(x.label)+(x.es.length?' · '+x.es.length+' lượt gián đoạn':'')+'</span><small>Hạn: '+esc(vnDeadline(x.a))+'</small></div>').join(''):'<p>Chưa có bài trong phạm vi đã chọn.</p>')+'</div></details>';
}
function reminders(st,open){
 const n=st.reminders.length;
 return n?'<details class="sr-fold" '+(open?'open':'')+'><summary>'+n+' bài cần nhắc hạn · '+st.reminders.filter(x=>late(x.a)).length+' quá hạn</summary><div class="sr-fold-content">'+st.reminders.map(x=>'<div class="sr-lesson"><b>'+esc(x.a.title)+'</b><span><span class="sr-pill '+(late(x.a)?'overdue':'soon')+'">'+(late(x.a)?'Quá hạn':'Đến hạn trong 24h')+'</span></span><small>'+esc(vnDeadline(x.a))+(x.uncertain?' · Cần đối chiếu':'')+'</small></div>').join('')+'</div></details>':'';
}
function cardMarkup(st,num,key,scope){
 const s=st.s,overdue=st.notSubmitted.filter(x=>late(x.a)).length,hasZalo=!!(s.consent&&s.zalo);
 return '<article class="sr-card"><header class="sr-card-top"><div class="sr-student-name"><span class="sr-number">'+num+'</span><h3>'+esc(unitName(s.name))+'</h3></div><div class="sr-actions"><button type="button" class="btn light small" data-sr-copy="'+key+'" '+(!hasZalo?'disabled':'')+'>Sao chép báo cáo Zalo</button>'+(!hasZalo?'<span class="sr-copy-note">Chưa xác nhận Zalo</span>':'')+'</div></header><div class="sr-card-body"><div class="sr-metrics">'+
 metric(st.cells.length,'Bài được giao')+metric(st.submitted,'Đã nộp')+metric(st.notSubmitted.length,'Chưa nộp',overdue>0)+metric(countLabel(st.leave,st.incomplete),'Rời tab / cửa sổ',st.leave>0)+'</div>'+
 '<div class="sr-subline"><span>Quá hạn: <b>'+overdue+'</b></span><span>Điểm TB: <b>'+esc(st.average)+(st.average==='—'?'':'/10')+'</b></span><span>Gián đoạn khác: <b>'+esc(countLabel(st.other,st.incomplete))+'</b></span>'+(st.unknownDuration?'<span>Chưa có thời lượng: <b>'+st.unknownDuration+' lượt</b></span>':'')+'</div>'+
 (st.unverified?notice(st.unverified+' bài cần đối chiếu tình trạng nộp, chưa tính vào số bài chưa nộp.'):st.uncertain?notice('Có bài nộp chưa khớp hoặc trùng kết quả; cần đối chiếu trước khi xác nhận.'): '')+
 (st.incomplete?notice('Lịch sử rời bài chưa tải đầy đủ; chỉ hiển thị số lượt đã ghi nhận được.'): '')+'<details class="sr-fold" data-sr-study="'+key+'"><summary>Nhật ký tự học từ vựng &amp; ngữ pháp</summary><div class="sr-fold-content" data-sr-study-panel><p>Đang chuẩn bị nhật ký học tập…</p></div></details>'+eventGroups(st)+reminders(st,scope==='reminder')+lessonList(st)+'</div></article>';
}

unitReport=async function(){
 if(!isStaff())return route('login');
 const classes=cloud.classes.filter(classOK).sort((a,b)=>String(a.name).localeCompare(String(b.name),'vi',{numeric:true}));
 app.innerHTML='<div class="page-heading"><h1>Báo cáo học sinh &amp; nhắc hạn</h1><p>Chọn lớp để xem bài được giao, điểm, bài cần nhắc, lịch sử rời bài và nhật ký tự học của từng học sinh.</p></div>'+
 '<section class="panel sr-top"><div class="sr-controls"><label class="field">Lớp học<select id="srClass"><option value="">Chọn lớp</option>'+classes.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')+'<option value="*">Tất cả lớp · nhắc hạn</option></select></label>'+
 '<label class="field">Phạm vi<select id="srScope"><option value="all">Tất cả bài được giao</option><option value="reminder">Đến hạn trong 24h / quá hạn</option></select></label>'+
 '<label class="field">Tìm học sinh<input id="srSearch" type="search" placeholder="Nhập tên học sinh…" autocomplete="off"></label><button type="button" class="btn light small" id="srRefresh">Làm mới</button></div>'+
 '<p class="sr-hint">Chỉ tính bài đang được giao, không tính bài đã thu hồi. Nhóm lớp 6–9 chỉ ghi nhận rời tab/cửa sổ, không tự khóa do chuyển tab; nhóm khác giữ quy định cũ. Thời lượng chỉ hiện khi đã ghi đủ dữ liệu. Không tự gửi Zalo.</p></section><div id="srOutput"></div>';
 const cls=app.querySelector('#srClass'),mode=app.querySelector('#srScope'),query=app.querySelector('#srSearch'),refresh=app.querySelector('#srRefresh'),root=app.querySelector('#srOutput');
 let datasets=[],selectedCid='',scope='all',generation=0;
 const valid=()=>current==='unitReport'&&root.isConnected&&isStaff()&&cls.value===selectedCid;
 const alive=(g,c)=>valid()&&g===generation&&(!c||classOK(c));
 const selectedScope=()=>mode.value;
 const scopeLabel=()=>selectedScope()==='all'?'Tất cả bài được giao':selectedScope()==='reminder'?'Đến hạn trong 24 giờ / quá hạn':selectedScope().slice(5);
 function selectLessons(data){
  const a=data.lessons;
  return selectedScope()==='all'?a:selectedScope()==='reminder'?a.filter(near):a.filter(x=>inboxGroupName(x)===selectedScope().slice(5));
 }
 function updateOptions(){
  mode.innerHTML='<option value="all">Tất cả bài được giao</option><option value="reminder">Đến hạn trong 24h / quá hạn</option>';
  if(selectedCid==='*'){mode.value='reminder';mode.disabled=true;return;}
  const units=[...new Set(datasets.flatMap(d=>d.lessons.map(inboxGroupName)))].sort(bulkUnitSort);
  mode.insertAdjacentHTML('beforeend',units.map(u=>'<option value="unit:'+esc(u)+'">'+esc(u)+'</option>').join(''));
  mode.value=[...mode.options].some(x=>x.value===scope)?scope:'all';mode.disabled=false;
 }
 function draw(){
  if(!valid())return;
  const needle=normName(query.value),byKey=new Map(),showReminder=selectedScope()==='reminder';
  let ix=0;
  root.innerHTML='';
  if(!datasets.length){root.innerHTML=notice(selectedCid?'Không có lớp đã tải được dữ liệu.':'Chọn lớp để xem báo cáo.');return;}
  for(const data of datasets){
   const {c,roster}=data;
   if(!classOK(c))continue;
   if(data.error){const err=document.createElement('section');err.className='panel';err.innerHTML='<h2>'+esc(c.name)+'</h2>'+notice('Chưa tải được dữ liệu lớp. Bấm Làm mới để thử lại.');root.append(err);continue;}
   const lessons=selectLessons(data),students=roster.filter(s=>s.active!==false),allStats=students.map(s=>studentSummary(lessons,s,roster));
   const shown=allStats.filter(st=>(!needle||normName(unitName(st.s.name)).includes(needle))&&(!(showReminder&&selectedCid==='*')||st.reminders.length||st.uncertain||st.incomplete));
   if(selectedCid==='*'&&!lessons.length&&!shown.length)continue;
   const section=document.createElement('section');section.className='sr-class-section';
   const unresolvedResults=lessons.reduce((n,a)=>n+a.results.filter(r=>!unitMatch(roster,r)).length,0);
   const unresolvedEvents=lessons.reduce((n,a)=>n+(a.violations||[]).filter(e=>e.reason!=='deadline'&&!unitMatch(roster,e)).length,0);
   const incomplete=lessons.filter(a=>a.violationsUnavailable).length;
   const pending=allStats.filter(st=>st.reminders.length).length;
   section.innerHTML='<div class="sr-class-head"><div><h2>'+esc(c.name)+'</h2><p>'+students.length+' học sinh · '+lessons.length+' bài trong phạm vi đang xem</p></div><button class="btn light small" type="button" data-sr-classcopy>Sao chép nhắc hạn cả lớp</button></div>'+
   '<p class="sr-summary"><span><b>'+pending+'</b> học sinh có bài cần nhắc</span><span><b>'+allStats.reduce((n,s)=>n+s.submitted,0)+'</b> lượt bài đã nộp</span></p>'+
   ((unresolvedResults||unresolvedEvents||incomplete)?notice([unresolvedResults?unresolvedResults+' kết quả chưa khớp danh sách':'',unresolvedEvents?unresolvedEvents+' lượt gián đoạn chưa khớp danh sách':'',incomplete?incomplete+' bài chưa tải đủ lịch sử rời bài':''].filter(Boolean).join(' · ')+'. Cần đối chiếu, không tự gán cho học sinh khác.'):'')+
   (selectedCid!=='*'&&lessons.length?'<details class="sr-fold" style="margin-bottom:14px"><summary>Đặt / gia hạn nộp bài</summary><div class="sr-fold-content"><form class="sr-deadline-form"><label class="field">Bài áp dụng<select name="target"><option value="all">Tất cả '+lessons.length+' bài trong phạm vi</option>'+lessons.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.title)+'</option>').join('')+'</select></label><label class="field">Hạn nộp (giờ Việt Nam)<input type="datetime-local" name="deadline" required></label><button type="submit" class="btn light">Lưu hạn nộp</button></form></div></details>':'')+
   '<div class="sr-list">'+(shown.length?shown.map(st=>{const key=String(++ix);byKey.set(key,{c,st});return cardMarkup(st,students.indexOf(st.s)+1,key,selectedScope());}).join(''):'<div class="panel"><p>'+(!students.length?'Chưa có học sinh hoạt động.':needle?'Không tìm thấy học sinh phù hợp.':'Không có học sinh cần nhắc hạn.')+'</p></div>')+'</div>';
   root.append(section);
   const classCopy=section.querySelector('[data-sr-classcopy]');
   classCopy.onclick=()=>{if(valid()&&classOK(c))copyPrivate(reminderText(c,scopeLabel(),allStats),'nhắc hạn lớp');};
   const form=section.querySelector('form.sr-deadline-form');
   if(form)form.onsubmit=async ev=>{
    ev.preventDefault();
    if(!valid()||!classOK(c)||selectedCid!==c.id)return;
    const g=generation,deadline=readDeadline(form.elements.deadline.value),target=form.elements.target.value,items=lessons.filter(a=>target==='all'||a.id===target);
    if(!deadline)return toast('Chọn hạn nộp ở tương lai.');
    if(!items.length||!confirm('Đặt hạn '+vnDeadline({dueAt:deadline})+' cho '+items.length+' bài?'))return;
    const b=form.querySelector('button');b.disabled=true;let n=0;
    try{
     for(let i=0;i<items.length;i+=100){if(!alive(g,c))break;const batch=api.writeBatch(db);items.slice(i,i+100).forEach(a=>batch.update(assignmentRef(c.id,a.id),{dueAt:deadline}));await batch.commit();n+=Math.min(100,items.length-i);}
     if(alive(g,c)){toast('Đã lưu hạn '+n+' bài.');await load();}
    }catch(e){console.error(e);if(alive(g,c)){toast('Đã lưu '+n+' bài; chưa lưu được phần còn lại.');await load();}}finally{b.disabled=false;}
   };
  }
  if(!root.children.length)root.innerHTML='<div class="panel"><p>Không có lớp cần nhắc hạn trong phạm vi đã chọn.</p></div>';
  root.querySelectorAll('[data-sr-study]').forEach(d=>{
   let opened=false;
   d.ontoggle=()=>{
    if(!d.open||opened||!valid()||!d.isConnected)return;
    const record=byKey.get(d.dataset.srStudy),panel=d.querySelector('[data-sr-study-panel]');
    if(!record||!classOK(record.c)||!panel)return;
    if(!window.NMStudyReports?.mount){panel.textContent='Chưa tải được chức năng nhật ký. Hãy tải lại trang rồi mở mục này.';return;}
    opened=true;
    window.NMStudyReports.mount(record.c,record.st.s.id,panel,()=>valid()&&d.isConnected&&classOK(record.c));
   };
  });
  root.querySelectorAll('[data-sr-copy]').forEach(b=>b.onclick=()=>{
   const record=byKey.get(b.dataset.srCopy);if(valid()&&record&&classOK(record.c)&&record.st.s.consent&&record.st.s.zalo)copyPrivate(studentText(record.c,scopeLabel(),record.st),'báo cáo học sinh');
  });
 }
 async function load(){
  const g=++generation;unitEpoch++;selectedCid=cls.value;datasets=[];refresh.disabled=true;mode.disabled=true;root.innerHTML='';
  if(!selectedCid){root.innerHTML=notice('Chọn lớp để xem báo cáo.');refresh.disabled=false;return;}
  unitPreferred=selectedCid;
  const chosen=selectedCid==='*'?classes:classes.filter(c=>c.id===selectedCid);
  if(!chosen.length){root.innerHTML=notice('Không có quyền xem lớp này.');refresh.disabled=false;return;}
  root.innerHTML='<div class="panel" role="status">Đang đọc dữ liệu '+(chosen.length===1?'lớp':'các lớp')+'…</div>';
  try{
   for(const c of chosen){
    if(!alive(g,c))return;
    try{const data=await assignmentsAndRoster(c,()=>alive(g,c),selectedCid==='*');if(!alive(g,c))return;if(data)datasets.push(data);}
    catch(e){console.error(e);if(!alive(g,c))return;datasets.push({c,roster:[],lessons:[],error:true});}
    if(alive(g,c))root.querySelector('[role=status]').textContent='Đã tải '+datasets.length+'/'+chosen.length+' lớp…';
   }
   if(!alive(g))return;
   updateOptions();draw();
  }finally{if(alive(g)){refresh.disabled=false;if(selectedCid!=='*')mode.disabled=false;}}
 }
 cls.onchange=()=>{scope='all';query.value='';load();};
 mode.onchange=()=>{scope=mode.value;draw();};
 query.oninput=()=>{if(datasets.length)draw();};
 refresh.onclick=()=>{scope=mode.value;load();};
 if(unitPreferred==='*'||classes.some(c=>c.id===unitPreferred))cls.value=unitPreferred;
 else if(classes.some(c=>c.id===cloud.classId))cls.value=cloud.classId;
 else if(classes.length===1)cls.value=classes[0].id;
 await load();
};

// Testable pure report calculations, without exporting any student data.
if(window.NM_STUDENT_REPORT_TEST!==true)window.NMProgressRead=Object.freeze({loadClass:(c,alive)=>assignmentsAndRoster(c,()=>classOK(c)&&alive()),summarize:studentSummary,duration,durationText,when,leaveReason,tMs});
if(window.NM_STUDENT_REPORT_TEST===true)window.NMStudentReportTest={studentSummary,studentEvents,duration,studentText,cardMarkup,loadLessons};
})();
