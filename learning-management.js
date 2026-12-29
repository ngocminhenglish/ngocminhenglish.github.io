/* NgocMinh English – one private learning profile per student. */
(function(){
'use strict';
const DAY=86400000,TZ=7*3600000;
const stamp=v=>{if(v instanceof Date)return v.getTime();if(typeof v==='string')return Date.parse(v)||0;if(typeof v?.toMillis==='function')return v.toMillis();if(typeof v?.seconds==='number')return v.seconds*1000+Math.floor((v.nanoseconds||0)/1e6);return 0;};
const date=v=>new Date(v).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
const time=v=>new Date(v).toLocaleTimeString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
const full=v=>v?date(v)+' '+time(v):'Chưa có thời điểm';
const dayStart=t=>Math.floor((t+TZ)/DAY)*DAY-TZ;
function period(which,now=Date.now()){
 const d=new Date(now+TZ),day=dayStart(now);let start,end;
 if(which==='week'||which==='lastWeek'){start=day-((d.getUTCDay()+6)%7)*DAY-(which==='lastWeek'?7*DAY:0);end=start+7*DAY;}
 else{const m=d.getUTCMonth()-(which==='lastMonth'?1:0);start=Date.UTC(d.getUTCFullYear(),m,1)-TZ;end=Date.UTC(d.getUTCFullYear(),m+1,1)-TZ;}
 return {start,end,cutoff:Math.min(end,now),label:date(start)+' – '+date(end-1)};
}
const secs=n=>{n=Math.floor(Math.max(0,n));return [Math.floor(n/3600)?Math.floor(n/3600)+' giờ':'',Math.floor(n%3600/60)?Math.floor(n%3600/60)+' phút':'',n%60?n%60+' giây':''].filter(Boolean).join(' ')||'0 phút';};
function union(intervals){
 let total=0,last=null;
 for(const [a,b] of intervals.sort((x,y)=>x[0]-y[0])){if(b<=a)continue;if(!last||a>last[1]){total+=b-a;last=[a,b];}else if(b>last[1]){total+=b-last[1];last[1]=b;}}
 return total/1000;
}
function studyStats(rows,p){
 const sessions=[],days=new Map();
 for(const r of rows){
  const a=stamp(r.startedAt),seen=stamp(r.lastSeenAt),ended=stamp(r.endedAt);
  if(!a||seen<a||!['vocab','grammar'].includes(r.kind)||!Number.isFinite(r.activeSeconds)||r.activeSeconds<0)continue;
  const b=Math.min(a+Math.min(7200,r.activeSeconds)*1000,seen,p.cutoff);
  const start=Math.max(a,p.start),end=Math.min(b,p.end);
  if(a>=p.cutoff||seen<p.start)continue;
  // A session with a verified opening but zero saved seconds still has a timestamp, not invented duration.
  const item={...r,a,seen,ended,seconds:Math.max(0,(end-start)/1000),complete:r.status==='ended'&&ended>=a};
  sessions.push(item);
  for(let t=start;t<end;){const day=dayStart(t),next=Math.min(end,day+DAY);if(!days.has(day))days.set(day,{vocab:[],grammar:[]});days.get(day)[r.kind].push([t,next]);t=next;}
 }
 const daily=[...days.entries()].sort((a,b)=>a[0]-b[0]).map(([day,d])=>({day,vocab:union(d.vocab),grammar:union(d.grammar),total:union([...d.vocab,...d.grammar])}));
 const total=k=>daily.reduce((n,d)=>n+d[k],0);
 return {sessions:sessions.sort((a,b)=>b.a-a.a),daily,vocab:total('vocab'),grammar:total('grammar'),total:total('total'),days:daily.length};
}
function assignmentStats(st,p){
 const inPeriod=t=>t>=p.start&&t<p.cutoff;
 const newCells=st.cells.filter(x=>inPeriod(stamp(x.a.createdAt)));
 const submittedIn=st.cells.filter(x=>x.done&&inPeriod(stamp(x.r?.date))).length;
 const within=newCells.filter(x=>x.done&&stamp(x.r?.date)>0&&stamp(x.r?.date)<p.cutoff).length;
 const uncertain=newCells.filter(x=>x.pendingVerification||x.done&&!stamp(x.r?.date)).length;
 const events=st.cells.flatMap(x=>x.es.filter(e=>['hidden','blur'].includes(e.reason)&&inPeriod(stamp(e.flaggedAt))).map(e=>({title:x.a.title,e})));
 const datesMissing=st.cells.some(x=>!stamp(x.a.createdAt)||(x.done&&!stamp(x.r?.date)));
 const eventTimeMissing=st.cells.some(x=>x.es.some(e=>['hidden','blur'].includes(e.reason)&&!stamp(e.flaggedAt)));
 return {newCells,within,uncertain,submittedIn,events,datesMissing,eventTimeMissing,percent:st.cells.length?Math.round(st.submitted/st.cells.length*100):null,periodPercent:newCells.length?Math.round(within/newCells.length*100):null};
}
if(window.NM_LEARNING_TEST===true){window.NMLearningTest={period,studyStats,assignmentStats,stamp,secs,union,dayStart};return;}
if(!window.NMProgressRead)return;
const read=window.NMProgressRead,html=esc;
const ok=c=>!!c&&isStaff()&&canManage(c.id)&&c.active&&!c.archived;
const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().trim();
const styles=document.createElement('style');styles.textContent=`
.nm-controls{display:grid;grid-template-columns:minmax(150px,1.2fr) minmax(150px,1fr) auto;gap:12px;align-items:end}.nm-controls .field{margin:0}.nm-layout{display:grid;grid-template-columns:minmax(210px,270px) minmax(0,1fr);gap:16px;align-items:start}.nm-roster{padding:14px}.nm-roster h2{font-size:1.1rem;margin:0 0 10px}.nm-student{background:#fffdf7;border:1px solid #e4ded2;border-radius:9px;padding:11px;width:100%;margin:5px 0;text-align:left;cursor:pointer;color:#39483b;overflow-wrap:anywhere}.nm-student.chosen{background:#2f5544;color:white;border-color:#2f5544}.nm-student small{display:block;opacity:.85;font-size:.78rem;margin-top:4px}.nm-profile{min-width:0}.nm-profile h2{margin:0;color:#733846;overflow-wrap:anywhere}.nm-profile h3{margin:0 0 12px;color:#365744}.nm-section{border:1px solid #e4ded0;background:#fffdf8;border-radius:13px;padding:18px;margin-bottom:15px}.nm-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.nm-metric{background:#f0efe4;padding:13px;border-radius:10px;min-width:0}.nm-metric strong{display:block;font-size:1.4rem;color:#2f5946;line-height:1.2;overflow-wrap:anywhere}.nm-metric span{display:block;font-size:.86rem;color:#655e54;margin-top:5px}.nm-bar{height:10px;border-radius:20px;background:#e7e2d5;overflow:hidden;margin:12px 0}.nm-bar i{display:block;background:#3a6b51;height:100%;border-radius:20px}.nm-table-wrap{overflow-x:auto}.nm-table{border-collapse:collapse;width:100%;font-size:.88rem;text-align:left}.nm-table th,.nm-table td{padding:9px 8px;border-bottom:1px solid #ebe4d9;vertical-align:top;overflow-wrap:anywhere}.nm-table th{background:#f1eee4;color:#435448;font-weight:700}.nm-caption{color:#777065;font-size:.86rem;margin:7px 0}.nm-warning{color:#855921;background:#fff3d7;border-radius:8px;padding:9px 11px;font-size:.88rem}.nm-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.nm-details>summary{cursor:pointer;font-weight:700;color:#43604e;padding:8px 0}.nm-daily{display:flex;align-items:end;gap:4px;min-height:94px;max-width:100%;overflow:auto;padding:6px 0}.nm-daybar{flex:1;min-width:19px;display:flex;align-items:center;flex-direction:column;justify-content:end;gap:3px}.nm-pillar{display:flex;flex-direction:column-reverse;width:80%;min-width:10px;max-width:35px;background:#efede4;border-radius:4px 4px 0 0;overflow:hidden}.nm-pillar i:first-child{background:#346a50}.nm-pillar i:last-child{background:#b5884e}.nm-daybar small{font-size:.7rem;color:#746e62;white-space:nowrap}.nm-legend{display:flex;gap:15px;font-size:.84rem;color:#6c6257;flex-wrap:wrap}.nm-legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px}.nm-report-text{width:100%;min-height:140px;white-space:pre-wrap}.nm-print{display:none}
@media(max-width:850px){.nm-layout{grid-template-columns:1fr}.nm-roster-list{max-height:230px;overflow:auto}.nm-controls{grid-template-columns:1fr 1fr}.nm-metrics{grid-template-columns:repeat(2,1fr)}}@media(max-width:540px){.nm-controls{grid-template-columns:1fr}.nm-section{padding:12px}.nm-metric strong{font-size:1.18rem}.nm-metric{padding:10px}}@media print{body.nm-printing header,body.nm-printing nav,body.nm-printing footer,body.nm-printing .nm-controls,body.nm-printing .nm-roster,body.nm-printing .nm-actions,body.nm-printing .nm-screen,body.nm-printing .nm-title{display:none!important}body.nm-printing .nm-layout{display:block}body.nm-printing .nm-section{break-inside:avoid;box-shadow:none}body.nm-printing .nm-print{display:block}}
`;document.head.append(styles);
const metric=(value,label)=>'<div class="nm-metric"><strong>'+html(value)+'</strong><span>'+html(label)+'</span></div>';
const warn=s=>'<p class="nm-warning">'+html(s)+'</p>';
const cap=s=>'<p class="nm-caption">'+html(s)+'</p>';
function table(headers,rows){return '<div class="nm-table-wrap"><table class="nm-table"><thead><tr>'+headers.map(h=>'<th>'+html(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+html(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
function details(title,body){return '<details class="nm-details"><summary>'+html(title)+'</summary>'+body+'</details>';}
const kindLabel=k=>k==='vocab'?'Từ vựng':'Ngữ pháp';
function sessionRows(st,k){
 const rows=st.sessions.filter(r=>r.kind===k);
 return rows.length?table(['Chủ đề','Bắt đầu','Kết thúc / ghi nhận cuối','Thời lượng trong kỳ'],rows.map(r=>[r.topic,full(r.a),full(r.complete?r.ended:r.seen)+(r.complete?'':' (chưa lưu kết thúc)'),secs(r.seconds)])):cap('Chưa có phiên được ghi nhận trong kỳ.');
}
function drawStudy(st,p){
 if(!st)return '<section class="nm-section"><h3>2. Tự học từ vựng</h3>'+warn('Chưa đọc được nhật ký tự học. Kiểm tra quyền Firestore hoặc kết nối; không coi là 0 phút.')+'</section><section class="nm-section"><h3>3. Tự học ngữ pháp</h3>'+warn('Chưa đọc được nhật ký tự học.')+'</section>';
 const max=Math.max(1,...st.daily.map(d=>d.vocab+d.grammar)),dayMap=new Map(st.daily.map(d=>[d.day,d]));
 let bars='';for(let d=p.start;d<p.cutoff;d+=DAY){const row=dayMap.get(d)||{vocab:0,grammar:0};bars+='<div class="nm-daybar" title="'+html(date(d)+' · Từ vựng '+secs(row.vocab)+' · Ngữ pháp '+secs(row.grammar))+'"><div class="nm-pillar" style="height:72px"><i style="height:'+72*row.vocab/max+'px"></i><i style="height:'+72*row.grammar/max+'px"></i></div><small>'+html(new Date(d+TZ).getUTCDate())+'</small></div>';}
 const shared='<section class="nm-section"><h3>Lịch tự học theo ngày</h3><div class="nm-metrics">'+metric(secs(st.total),'Tổng thời lượng không trùng')+metric(st.days+' ngày','Có thời lượng ghi nhận')+metric(st.sessions.length+' phiên','Phiên tự học')+'</div><div class="nm-daily" aria-label="Thời gian tự học từng ngày">'+bars+'</div><div class="nm-legend"><span><i style="background:#346a50"></i>Từ vựng</span><span><i style="background:#b5884e"></i>Ngữ pháp</span></div>'+(st.daily.length?table(['Ngày','Từ vựng','Ngữ pháp','Tổng (không trùng)'],st.daily.map(d=>[date(d.day),secs(d.vocab),secs(d.grammar),secs(d.total)])):cap('Chưa có thời lượng tự học được ghi nhận.'))+cap('Chỉ ghi thời gian trong màn hình học, tạm dừng khi rời trang hoặc không tương tác 3 phút. Nếu đóng trang bất ngờ, giờ kết thúc chỉ là lần ghi nhận cuối. Không đồng nghĩa với mức độ ghi nhớ.')+'</section>';
 return ['vocab','grammar'].map((k,i)=>'<section class="nm-section"><h3>'+(i+2)+'. Tự học '+kindLabel(k).toLowerCase()+'</h3><div class="nm-metrics">'+metric(secs(st[k]),'Thời lượng ghi nhận')+metric(st.sessions.filter(s=>s.kind===k).length+' phiên','Số phiên')+metric(st.daily.filter(d=>d[k]>0).length+' ngày','Có hoạt động')+'</div>'+sessionRows(st,k)+'</section>').join('')+shared;
}


const vocabLevel=k=>/^grade[1-9]$/.test(k)?'Flashcards lớp '+k.slice(5):({starters:'Starters Wordlist',movers:'Movers Wordlist',flyers:'Flyers Wordlist',ket:'KET Wordlist',pet:'PET Wordlist'}[k]||'');
function parseVocabProgress(docs){
 const by=new Map();
 for(const doc of docs){
  const r=doc.data(),name=vocabLevel(r.level);if(!name||!Array.isArray(r.groups)||r.groups.length>160||!Array.isArray(r.seen))continue;
  const groups=r.groups.filter(g=>g&&typeof g.id==='string'&&typeof g.title==='string'&&Number.isInteger(g.done)&&Number.isInteger(g.total)&&g.total>0&&g.done>=0&&g.done<=g.total);
  if(!groups.length||!groups.some(g=>g.done>0))continue;
  const seenAt=stamp(r.updatedAt);if(!seenAt)continue;
  const row={level:r.level,name,groups,seenAt,done:groups.reduce((n,g)=>n+g.done,0),total:groups.reduce((n,g)=>n+g.total,0),complete:groups.filter(g=>g.done===g.total).length};
  const prev=by.get(r.level);if(!prev||row.seenAt>prev.seenAt)by.set(r.level,row);
 }
 return [...by.values()].sort((a,b)=>a.name.localeCompare(b.name,'vi'));
}
async function loadVocabProgress(c,sid){
 if(!ok(c)||!sid||!auth?.currentUser?.uid)throw Error('Không có quyền xem tiến độ.');
 const viewer=auth.currentUser.uid;
 const snap=await api.getDocsFromServer(api.collection(db,'classes',c.id,'students',sid,'vocabProgress'));
 if(!ok(c)||auth?.currentUser?.uid!==viewer)throw Error('Phiên xem đã thay đổi.');
 return parseVocabProgress(snap.docs);
}
function drawVocabProgress(rows){
 const heading='<section class="nm-section"><h3>Tiến độ học Flashcards</h3>'+cap('Tiến độ tích lũy theo học sinh ở thời điểm xem, không giới hạn theo kỳ nhật ký. Hoàn thành nghĩa là đã lật đủ hai mặt thẻ, không phải kết quả kiểm tra.');
 if(rows===null)return heading+warn('Chưa đọc được tiến độ từ Firebase. Hãy kiểm tra quyền đồng bộ hoặc kết nối; không tính là chưa học.')+'</section>';
 if(!rows?.length)return heading+cap('Chưa có tiến độ flashcards đồng bộ lên Firebase. Học sinh cần mở lại bộ từ bằng tài khoản của mình để đồng bộ.')+'</section>';
 return heading+rows.map(r=>{
  const pct=Math.round(100*r.done/r.total);
  const i=r.groups.findIndex(g=>g.done<g.total);
  return '<div style="border-top:1px solid #e4ded0;padding:14px 0"><h4>'+html(r.name)+'</h4><div class="nm-metrics">'+metric(r.done+'/'+r.total,'Thẻ đã học')+metric(r.complete+'/'+r.groups.length,'Chủ đề / Unit hoàn thành')+metric(pct+'%','Tiến độ')+'</div><div class="nm-bar" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+pct+'%"></i></div>'+cap((i<0?'Đã hoàn thành cả bộ.':'Đang học: '+r.groups[i].title)+' · Đồng bộ cuối: '+full(r.seenAt))+details('Chi tiết từng chủ đề / Unit',table(['Chủ đề / Unit','Thẻ đã học','Hoàn thành','Trạng thái'],r.groups.map((g,j)=>[g.title,g.done+'/'+g.total,Math.round(100*g.done/g.total)+'%',g.done===g.total?'Đã hoàn thành':j===i?'Đang học':'Chưa hoàn thành'])))+'</div>';
 }).join('')+'</section>';
}
function vocabProgressText(rows){
 const lines=['','TIẾN ĐỘ FLASHCARDS (tích lũy tại thời điểm xem)'];
 if(rows===null)lines.push('Chưa đọc được tiến độ Firebase.');
 else if(!rows?.length)lines.push('Chưa có tiến độ được đồng bộ.');
 else for(const r of rows){const next=r.groups.find(g=>g.done<g.total);lines.push(r.name+': '+r.done+'/'+r.total+' thẻ ('+Math.round(100*r.done/r.total)+'%); '+r.complete+'/'+r.groups.length+' chủ đề/Unit hoàn thành. '+(next?'Đang học: '+next.title:'Đã hoàn thành cả bộ.')+' Đồng bộ cuối: '+full(r.seenAt));}
 return lines.join('\n');
}

async function loadStudy(c,sid,p){
 if(!ok(c)||!sid||!auth?.currentUser?.uid)throw Error('Không có quyền xem nhật ký.');
 const viewer=auth.currentUser.uid;
 const q=api.query(api.collection(db,'classes',c.id,'students',sid,'studySessions'),api.where('startedAt','>=',new Date(p.start-7200000)),api.where('startedAt','<',new Date(p.cutoff)),api.orderBy('startedAt','asc'));
 const snap=await api.getDocsFromServer(q);
 if(!ok(c)||auth?.currentUser?.uid!==viewer)throw Error('Phiên xem đã thay đổi.');
 return studyStats(snap.docs.map(d=>d.data()),p);
}
function mountInlineStudy(c,sid,node,alive){
 if(!ok(c)||!sid||!node?.isConnected||!alive())return;
 const viewer=auth?.currentUser?.uid;
 const safe=()=>node.isConnected&&alive()&&ok(c)&&auth?.currentUser?.uid===viewer;
 node.innerHTML='<div class="nm-controls"><label class="field">Kỳ nhật ký<select data-nm-period><option value="week">Tuần này</option><option value="lastWeek">Tuần trước</option><option value="month">Tháng này</option><option value="lastMonth">Tháng trước</option></select></label><button type="button" class="btn light small" data-nm-refresh>Làm mới</button><button type="button" class="btn green small" data-nm-full>Báo cáo học tập đầy đủ / PDF</button></div><p class="nm-caption" data-nm-period-caption></p><div data-nm-study-content></div>';
 const chooser=node.querySelector('[data-nm-period]'),refresh=node.querySelector('[data-nm-refresh]'),out=node.querySelector('[data-nm-study-content]'),caption=node.querySelector('[data-nm-period-caption]');
 let seq=0;
 async function load(){
  if(!safe())return;
  const token=++seq,p=period(chooser.value);
  caption.textContent='Kỳ báo cáo: '+p.label;
  out.innerHTML='<p role="status">Đang tải nhật ký tự học…</p>';
  const [stats,vocab]=await Promise.all([loadStudy(c,sid,p).catch(e=>{console.warn('Chưa tải được nhật ký:',e?.code||e?.message);return null}),loadVocabProgress(c,sid).catch(()=>null)]);
  if(!safe()||token!==seq)return;
  out.innerHTML=drawVocabProgress(vocab)+drawStudy(stats,p)+(stats&&!stats.sessions.length?cap('Chưa có phiên tự học nào được lưu trong kỳ này. Nhật ký chỉ có từ khi bật tính năng; học sinh cần vào đúng tài khoản cá nhân và màn hình học. Không thể kết luận học sinh không học dựa vào dữ liệu chưa được ghi.'):'');
 }
 chooser.onchange=load;refresh.onclick=load;
 node.querySelector('[data-nm-full]').onclick=()=>{if(safe())openReport(c.id,sid);};
 load();
}
window.NMStudyReports=Object.freeze({mount:mountInlineStudy});
function drawAssignments(st,p){
 const a=assignmentStats(st,p),x=st.cells.length;
 const flag=a.events.map(({title,e})=>[title,read.when(e.flaggedAt),read.durationText(e),read.duration(e)?read.when(e.returnedAt):'Chưa có giờ quay lại']);
 const pending=st.notSubmitted.filter(c=>deadlineMs(c.a)>0&&deadlineMs(c.a)<=Date.now()).length;
 return '<section class="nm-section"><h3>1. Bài tập giáo viên giao</h3><div class="nm-metrics">'+metric(x,'Bài đang giao')+metric(st.submitted,'Đã nộp')+metric(a.percent===null?'—':a.percent+'%','Hoàn thành hiện tại')+metric(st.notSubmitted.length,'Chưa nộp')+metric(pending,'Quá hạn hiện tại')+metric((st.incomplete?'≥ ':'')+a.events.length,'Lượt rời tab trong kỳ')+'</div><div class="nm-bar" role="progressbar" aria-valuenow="'+(a.percent||0)+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+(a.percent||0)+'%"></i></div>'+cap('Tỷ lệ hoàn thành = số bài đã nộp / số bài hiện còn được giao; không phải tỷ lệ đúng.')+(st.unverified?warn(st.unverified+' bài cần đối chiếu, chưa cộng vào số đã xác nhận nộp.'):'')+'<h4>Trong kỳ đã chọn</h4><div class="nm-metrics">'+metric(a.newCells.length,'Bài mới giao')+metric(a.submittedIn,'Bài nộp trong kỳ')+metric(a.periodPercent===null?'—':a.periodPercent+'%','Bài giao trong kỳ đã nộp đến cuối kỳ')+'</div>'+((a.uncertain||a.datesMissing)?warn('Một số bản ghi thiếu thời điểm hoặc cần đối chiếu. Thống kê kỳ chỉ dùng thời điểm xác nhận được.'):'')+'<h4>Chi tiết rời tab / cửa sổ trong kỳ</h4>'+(flag.length?table(['Bài tập','Rời lúc','Thời lượng','Quay lại'],flag):cap(st.incomplete?'Chưa tải đủ lịch sử.':'Chưa ghi nhận lượt rời tab trong kỳ.'))+((st.incomplete||a.eventTimeMissing)?warn('Lịch sử có thể thiếu dữ liệu hoặc thời điểm; không suy đoán phần chưa được ghi.'):'')+details('Xem '+x+' bài đang giao',x?table(['Bài tập','Trạng thái / điểm','Ngày nộp','Hạn nộp'],st.cells.map(c=>[c.a.title,c.label,stamp(c.r?.date)?full(stamp(c.r.date)):'—',vnDeadline(c.a)])):cap('Chưa có bài đang giao.'))+'</section>';
}
function parentText(c,s,st,study,p){
 const a=assignmentStats(st,p),lines=['NGOCMINH ENGLISH – BÁO CÁO HỌC TẬP','Học sinh: '+s.name,'Lớp: '+c.name,'Kỳ báo cáo: '+p.label,'','1. BÀI TẬP ĐƯỢC GIAO','Hiện tại: '+st.submitted+'/'+st.cells.length+' bài đã nộp'+(a.percent===null?'':' ('+a.percent+'%)')+'.','Trong kỳ: '+a.newCells.length+' bài mới được giao; '+a.submittedIn+' bài nộp trong kỳ.','Bài giao trong kỳ đã nộp đến hết kỳ: '+a.within+'/'+a.newCells.length+'.','Chưa nộp hiện tại: '+st.notSubmitted.length+' bài.'];
 if(st.unverified||a.datesMissing)lines.push('Có bản ghi cần đối chiếu hoặc thiếu ngày giờ.');
 lines.push('Rời tab/cửa sổ trong kỳ: '+(st.incomplete?'ít nhất ':'')+a.events.length+' lượt được ghi nhận.');
 a.events.forEach(({title,e})=>lines.push('• '+title+' | '+read.when(e.flaggedAt)+' | '+read.durationText(e)));
 if(st.incomplete||a.eventTimeMissing)lines.push('Lịch sử rời tab chưa đầy đủ.');
 if(st.notSubmitted.length){lines.push('Bài chưa nộp:');st.notSubmitted.forEach(x=>lines.push('• '+x.a.title+' – '+vnDeadline(x.a)));}
 for(const k of ['vocab','grammar']){
  lines.push('',(k==='vocab'?'2. TỰ HỌC TỪ VỰNG':'3. TỰ HỌC NGỮ PHÁP'));
  if(!study){lines.push('Chưa tải được nhật ký.');continue;}
  const rs=study.sessions.filter(r=>r.kind===k);lines.push('Tổng ghi nhận: '+secs(study[k])+' | '+rs.length+' phiên.');
  if(!rs.length)lines.push('Chưa có phiên được ghi nhận trong kỳ.');
  for(const d of study.daily.filter(d=>d[k]>0))lines.push('• '+date(d.day)+': '+secs(d[k]));
  for(const r of rs)lines.push('– '+r.topic+' | '+full(r.a)+' → '+full(r.complete?r.ended:r.seen)+(r.complete?'':' (lần ghi nhận cuối)')+' | '+secs(r.seconds)+' trong kỳ');
 }
 lines.push('','Lưu ý: Nhật ký ghi hoạt động trong trang; tự dừng sau 3 phút không tương tác. Thời lượng không phản ánh mức độ nắm kiến thức; dữ liệu chỉ có từ khi tính năng được bật.');
 return lines.join('\n');
}
let preferredClass='',preferredStudent='',epoch=0;
function openReport(cid,sid=''){const c=getClass(cid);if(!ok(c))return;preferredClass=cid;preferredStudent=sid;route('studyManager');}
staffPages.push('studyManager');pages.studyManager='Quản lý học tập';
const oldRender=render;
render=function(){if(current==='studyManager')return manager();return oldRender();};
const oldClass=classDetail;
classDetail=function(){oldClass();const c=getClass(cloud.classId);if(!ok(c))return;const head=app.querySelector('.page-heading');if(!head)return;const b=document.createElement('button');b.className='btn green';b.type='button';b.textContent='Quản lý học tập';b.onclick=()=>openReport(c.id);head.append(b);};
const oldRoster=renderRoster;
renderRoster=async function(cid,editing=null){await oldRoster(cid,editing);if(current!=='classDetail'||cloud.classId!==cid||!ok(getClass(cid)))return;app.querySelectorAll('[data-edit-student]').forEach(b=>{const sid=b.dataset.editStudent;if(!sid||b.parentElement.querySelector('[data-nm-student-report]'))return;const r=document.createElement('button');r.type='button';r.className='btn light small';r.dataset.nmStudentReport=sid;r.textContent='Báo cáo học tập';r.onclick=()=>openReport(cid,sid);b.after(r);});};
async function manager(){
 if(!isStaff())return route('login');
 const classes=cloud.classes.filter(ok),g=++epoch,uid=auth?.currentUser?.uid;
 const allowed=()=>current==='studyManager'&&g===epoch&&isStaff()&&auth?.currentUser?.uid===uid;
 app.innerHTML='<div class="page-heading nm-title"><h1>Quản lý học tập</h1><p>Hồ sơ học tập theo học sinh · NgocMinh English</p></div><section class="panel nm-controls"><label class="field">Lớp học<select id="nmClass"><option value="">Chọn lớp</option>'+classes.map(c=>'<option value="'+html(c.id)+'">'+html(c.name)+'</option>').join('')+'</select></label><label class="field">Kỳ báo cáo<select id="nmPeriod"><option value="week">Tuần này</option><option value="lastWeek">Tuần trước</option><option value="month">Tháng này</option><option value="lastMonth">Tháng trước</option></select></label><button class="btn light" id="nmRefresh">Làm mới</button></section><div class="nm-layout"><section class="panel nm-roster"><h2>Học sinh</h2><button type="button" class="btn green" id="nmClassOverview" style="width:100%;margin:0 0 10px" disabled>Tổng quan tự học cả lớp</button><input id="nmSearch" type="search" placeholder="Tìm tên học sinh" style="width:100%;padding:10px;border:1px solid #ddd5c7;border-radius:8px"><div class="nm-roster-list" id="nmRoster"></div></section><div id="nmProfile" class="nm-profile"><section class="nm-section">Chọn lớp và học sinh để xem báo cáo.</section></div></div>';
 const el=id=>app.querySelector('#'+id),cls=el('nmClass'),per=el('nmPeriod'),root=el('nmProfile'),roster=el('nmRoster'),search=el('nmSearch');const overviewButton=el('nmClassOverview');let seq=0,choice='',students=[],cached=null,selected='',overviewActive=false;
 function safe(c,token){return allowed()&&token===seq&&ok(c)&&cls.value===c.id;}
 function renderList(){
  roster.innerHTML='';const q=norm(search.value);
  for(const s of students.filter(s=>norm(s.name).includes(q))){const b=document.createElement('button');b.className='nm-student'+(s.id===selected?' chosen':'');b.type='button';b.innerHTML=html(s.name)+'<small>'+(s.active?'Xem báo cáo học tập':'Tạm dừng · Xem báo cáo')+'</small>';b.onclick=()=>{selected=s.id;overviewActive=false;renderList();report();};roster.append(b);}
  if(!roster.children.length)roster.textContent='Không tìm thấy học sinh.';
 }
 async function load(restoreOverview=false){
  const token=++seq,c=classes.find(x=>x.id===cls.value);students=[];cached=null;selected='';overviewActive=false;overviewButton.disabled=true;root.innerHTML='<section class="nm-section">Chọn học sinh để xem báo cáo riêng hoặc chọn Tổng quan tự học cả lớp.</section>';roster.textContent='';if(!ok(c))return;choice=c.id;preferredClass=c.id;roster.textContent='Đang tải học sinh…';
  try{const snap=await api.getDocsFromServer(rosterRef(c.id));if(!safe(c,token))return;students=snap.docs.map(d=>({...d.data(),id:d.id})).filter(s=>!s.archived).sort((a,b)=>String(a.name).localeCompare(String(b.name),'vi'));const wanted=preferredStudent;preferredStudent='';if(students.some(s=>s.id===wanted))selected=wanted;renderList();overviewButton.disabled=false;if(selected)report();else if(restoreOverview)overview();}
  catch(_){if(safe(c,token))roster.textContent='Không tải được danh sách học sinh.';}
 }
 async function overview(){
  const token=++seq,c=classes.find(x=>x.id===choice),p=period(per.value);if(!ok(c)||cls.value!==c.id)return;
  selected='';overviewActive=true;renderList();
  const rows=students.map(s=>({s,stats:null,loaded:false}));let cursor=0,completed=0;
  function loading(){root.innerHTML='<section class="nm-section" role="status"><h2>Tổng quan tự học · '+html(c.name)+'</h2>'+cap(p.label)+'<p>Đang tải nhật ký '+completed+'/'+rows.length+' học sinh…</p></section>';}loading();
  async function worker(){while(safe(c,token)){const i=cursor++;if(i>=rows.length)return;const r=rows[i];try{r.stats=await loadStudy(c,r.s.id,p);r.loaded=true;}catch(_){}completed++;if(safe(c,token))loading();}}
  await Promise.all(Array.from({length:Math.min(4,rows.length)},worker));if(!safe(c,token))return;
  const valid=rows.filter(r=>r.loaded),recorded=valid.filter(r=>r.stats.sessions.length>0),activeDays=valid.filter(r=>r.stats.total>0),failed=rows.length-valid.length,total=valid.reduce((n,r)=>n+r.stats.total,0);
  const cells=rows.map(({s,stats,loaded})=>{const recorded=loaded&&stats.sessions.length>0;const val=k=>recorded?secs(stats[k]):'—';return '<tr><td><strong>'+html(s.name)+'</strong>'+(!s.active?'<small style="display:block">Tạm dừng</small>':'')+'</td><td>'+html(val('vocab'))+'</td><td>'+html(val('grammar'))+'</td><td>'+html(val('total'))+'</td><td>'+html(recorded?stats.sessions.length:'—')+'</td><td>'+html(recorded?stats.days:'—')+'</td><td>'+html(!loaded?'Chưa đọc được':recorded?'Có nhật ký':'Chưa ghi nhận')+'</td><td><button type="button" class="btn light" data-nm-overview-sid="'+html(s.id)+'">Chi tiết</button></td></tr>';}).join('');
  root.innerHTML='<section class="nm-section"><h2>Tổng quan tự học · '+html(c.name)+'</h2>'+cap(p.label)+'<div class="nm-metrics">'+metric(recorded.length+'/'+rows.length,'Học sinh có nhật ký')+metric(activeDays.length+' học sinh','Có thời lượng ghi nhận')+metric(secs(total),'Tổng thời lượng của học sinh')+'</div>'+(failed?warn(failed+' học sinh chưa đọc được nhật ký. Tổng chỉ gồm dữ liệu đọc thành công.'):'')+'<div class="nm-table-wrap" style="margin-top:14px"><table class="nm-table"><thead><tr>'+['Học sinh','Từ vựng','Ngữ pháp','Tổng tự học','Phiên','Ngày','Trạng thái','Báo cáo'].map(h=>'<th>'+html(h)+'</th>').join('')+'</tr></thead><tbody>'+cells+'</tbody></table></div>'+(!rows.length?cap('Lớp chưa có học sinh.'):'')+cap('Tổng tự học không cộng trùng các phiên diễn ra đồng thời. Chưa ghi nhận không đồng nghĩa học sinh không học. Bài tập được giao nằm trong báo cáo riêng từng học sinh.')+'</section>';
  root.querySelectorAll('[data-nm-overview-sid]').forEach(btn=>btn.onclick=()=>{if(!safe(c,token))return;selected=btn.dataset.nmOverviewSid;overviewActive=false;renderList();report();});
 }
 async function report(){
  overviewActive=false;
  const token=++seq,c=classes.find(x=>x.id===choice),s=students.find(s=>s.id===selected),p=period(per.value);if(!ok(c)||!s)return;
  root.innerHTML='<section class="nm-section" role="status">Đang tải báo cáo '+html(s.name)+'…</section>';
  try{
   const studyPromise=loadStudy(c,s.id,p).catch(()=>null),vocabPromise=loadVocabProgress(c,s.id).catch(()=>null);
   if(!cached){const result=await read.loadClass(c,()=>safe(c,token));if(!safe(c,token)||!result)return;cached=result;}
   const student=cached.roster.find(r=>r.id===s.id);if(!student)throw Error('Không còn dữ liệu học sinh');
   const st=read.summarize(cached.lessons,student,cached.roster),study=await studyPromise,vocab=await vocabPromise;if(!safe(c,token)||selected!==s.id)return;
   const msg=parentText(c,student,st,study,p)+vocabProgressText(vocab);
   root.innerHTML='<section class="nm-section"><h2>'+html(student.name)+'</h2><p>'+html(c.name)+' · '+html(p.label)+'</p><p class="nm-print">NgocMinh English · Báo cáo riêng học sinh</p><div class="nm-actions"><button class="btn green" id="nmCopy" '+(!student.consent?'disabled':'')+'>Sao chép báo cáo phụ huynh</button><button class="btn light" id="nmPrint">In / Lưu PDF</button></div>'+cap(student.consent?'Giáo viên kiểm tra rồi tự gửi cho phụ huynh. Không tự động gửi.':'Chưa ghi nhận phụ huynh đồng ý nhận báo cáo qua Zalo; nút sao chép bị tắt.')+'</section>'+drawAssignments(st,p)+drawVocabProgress(vocab)+drawStudy(study,p);
   el('nmCopy').onclick=async()=>{if(!safe(c,token)||!student.consent)return;try{await navigator.clipboard.writeText(msg);toast('Đã sao chép báo cáo.');}catch(_){const box=document.createElement('textarea');box.className='nm-report-text';box.value=msg;box.readOnly=true;root.prepend(box);box.focus();box.select();toast('Chọn và sao chép văn bản báo cáo.');}};
   el('nmPrint').onclick=()=>{if(!safe(c,token))return;root.querySelectorAll('details').forEach(d=>d.open=true);document.body.classList.add('nm-printing');try{window.print();}finally{document.body.classList.remove('nm-printing');}};
  }catch(e){console.error('Learning report unavailable',e);if(safe(c,token))root.innerHTML='<section class="nm-section">'+warn('Chưa tải được báo cáo. Hãy kiểm tra kết nối và quyền truy cập, rồi chọn làm mới.')+'</section>';}
 }
 cls.onchange=()=>{preferredStudent='';search.value='';load();};per.onchange=()=>{if(selected)report();else if(overviewActive)overview();};overviewButton.onclick=overview;search.oninput=renderList;
 el('nmRefresh').onclick=()=>{preferredStudent=selected;load(overviewActive);};
 if(classes.some(c=>c.id===preferredClass))cls.value=preferredClass;
 else if(classes.some(c=>c.id===cloud.classId))cls.value=cloud.classId;
 else if(classes.length===1)cls.value=classes[0].id;
 if(cls.value)await load();
}
})();
