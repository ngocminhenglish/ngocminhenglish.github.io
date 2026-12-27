/* Dedicated YLE test library. The existing class catalogue and assignment
   permissions remain authoritative; this file only changes navigation. */
(function installCambridgePractice(){
'use strict';
const hali=typeof window.haliCanOpenCode==='function';
const ROOT='cambridgePractice', NAME='Luyện đề Cambridge';
const LEVELS=['starters','movers','flyers'];
const isLevel=id=>LEVELS.includes(id);
const level=id=>cats.find(c=>c.id===id);
const currentRoot=()=>hali?selectedCourse===ROOT:libraryGroup===ROOT;
const BOOKS=[['mini-trainer','Mini Trainer Starters Test',1],['oxford','Oxford Starters Test',4],['practice','Practice Test Starters',0],['skill-builder-1','Skill Builder Starters 1',0],['skill-builder-2','Skill Builder Starters 2',0],['success','Starters Success Test',0],['starters-1','Starters Test 1',0],['starters-2','Starters Test 2',0],['starters-3','Starters Test 3',0],['starters-4','Starters Test 4',0],['collins','Starters Test Collins',0]];
const MOVERS_BOOKS=[['movers-mini-trainer','Mini Trainer Movers Test',0],['movers-success','Mover Success Test',0],['movers-collins','Mover Test Collins',0],['movers-1','Mover Test Vol 1',0],['movers-2','Mover Test Vol 2',0],['movers-3','Mover Test Vol 3',0],['movers-4','Mover Test Vol 4',0],['movers-oxford','Oxford Movers Test',0],['movers-practice','Practice Test Movers',0],['movers-skill-builder-1','Skill Builder Movers 1',0],['movers-skill-builder-2','Skill Builder Movers 2',0]];
const FLYERS_BOOKS=[["flyers-collins","Flyer Collin tests",0],["flyers-success","Flyer test succeed",0],["flyers-1","Flyers test vol 1",0],["flyers-2","Flyers test vol 2",0],["flyers-3","Flyers test vol 3",0],["flyers-4","Flyers test vol 4",0],["flyers-mini-trainer","Mini trainer test",0],["flyers-oxford","Oxford flyer test",0],["flyers-practice","Practice test flyers",0],["flyers-skill-builder-1","skill builder flyer test 1",0],["flyers-skill-builder-2","skill builder flyer test 2",0]];
const booksFor=id=>id==='starters'?BOOKS:id==='movers'?MOVERS_BOOKS:id==='flyers'?FLYERS_BOOKS:[];
const additional=id=>window.StartersBooksConfig?.[id]||window.MoversBooksConfig?.[id]||window.FlyersBooksConfig?.[id];
const bookInfo=id=>[...BOOKS,...MOVERS_BOOKS,...FLYERS_BOOKS].find(b=>b[0]===id);
const bookAt=(id,b)=>booksFor(id).some(x=>x[0]===b);
const countBook=b=>additional(b[0])?Object.keys(additional(b[0]).tests).length:b[2];
let view={level:'',book:'',test:'',part:''}, navEpoch=0;
const textKey=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const matches=(q,s)=>!q||textKey(s).includes(q);
const canBrowse=id=>isLevel(id)&&(hali?!!window.haliCanOpenCode(id,'vocab'):canProgram(id));
const canTests=id=>canBrowse(id)&&isStaff();
const isTagged=w=>isLevel(w?.cat)&&Number.isInteger(Number(w.cambridgeTest))&&Number(w.cambridgeTest)>0;
const isOldPractice=w=>isLevel(w?.cat)&&!isTagged(w)&&(hali?w.section==='exam':(w.section||'unit')==='unit');
const belongs=w=>isTagged(w)||isOldPractice(w);
const tasks=id=>worksheets.filter(w=>w.cat===id&&belongs(w)&&!w.flash&&Array.isArray(w.stations)&&w.stations.length&&numQ(w)>0);
const words=id=>worksheets.filter(w=>w.cat===id&&isTagged(w)&&Array.isArray(w.flash)&&w.flash.length);
const byTest=(rows,test,book=view.book)=>rows.filter(w=>test==='sample'?isOldPractice(w):isTagged(w)&&Number(w.cambridgeTest)===Number(test)&&(book?w.cambridgeBook===book:!['movers','flyers'].includes(view.level)||!bookAt(view.level,w.cambridgeBook)));
const testNumbers=(id,book)=>[...new Set([...(additional(book)?Object.keys(additional(book).tests).map(Number):Array.from({length:bookInfo(book)?.[2]||0},(_,i)=>i+1)),...worksheets.filter(w=>w.cat===id&&isTagged(w)&&(!book||w.cambridgeBook===book)).map(w=>Number(w.cambridgeTest))])].sort((a,b)=>a-b);
const testName=t=>t==='sample'?'Bài luyện mẫu':(additional(view.book)?.label||'Test')+' '+t;
const partName=p=>p==='test'?'Bài test':'Từ vựng';
const empty=msg=>'<div class="panel empty">'+esc(msg)+'</div>';
const folder=(path,name,desc,tint='worksheet',locked=false)=>asFolderCard('data-cp-nav',path,name,desc,tint).replace('class="as-folder-card','class="as-folder-card cp-folder'+(locked?' cp-locked':''));
const crumb=(path,label)=>'<button type="button" class="back" data-cp-nav="'+esc(path)+'">'+esc(label)+'</button>';
const breadcrumbs=()=>{
 if(!view.level)return '';
 const crumbs=[crumb('root',NAME)];
 if(view.level)crumbs.push(crumb(view.level,level(view.level).name));
 if(view.book)crumbs.push(crumb(view.level+'|'+view.book,bookInfo(view.book)[1]));
 if(view.test)crumbs.push(crumb(view.level+'|'+(view.book?view.book+'|':'')+view.test,testName(view.test)));
 if(view.part)crumbs.push('<span aria-current="page">'+partName(view.part)+'</span>');
 return '<nav class="cp-breadcrumb" aria-label="Đường dẫn luyện đề">'+crumbs.join('<span aria-hidden="true">/</span>')+'</nav>';
};
const baseModes=modesFor;
modesFor=function(c){return baseModes(c).filter(m=>!isLevel(c.id)||m.id!==(hali?'exam':'unit'));};
const baseItems=modeItems;
modeItems=function(cat,mode){
 const xs=baseItems(cat,mode);
 return isLevel(cat)?xs.filter(w=>!isTagged(w)&&!isOldPractice(w)):xs;
};
const baseSource=assignmentSource,baseSourceLabel=assignmentSourceLabel;
assignmentSource=function(w){return belongs(w)&&!w.flash?'cambridgePractice':baseSource(w)};
assignmentSourceLabel=function(s){return s==='cambridgePractice'?NAME:baseSourceLabel(s)};
const MINI_HASH='cc18e7bf671386795e0afa1c435dbc9b856ade8981c6867c8f563088caba7802';
const miniView=()=>view.level==='starters'&&view.book==='mini-trainer'&&view.test==='1'&&!!view.part;
function miniPanel(){return isAdmin()&&miniView()?'<section class="panel" id="miniPrivatePanel"><h3>Xem thử Mini Trainer – Test 1</h3><p>Chọn gói JSON riêng quản trị để thử Training, Exam Practice và flashcards. Dữ liệu chỉ mở trên thiết bị này; chưa giao bài hoặc lưu điểm thật.</p><label class="field">Gói riêng Test 1<input type="file" id="miniPreviewFile" accept=".json,application/json"></label><button type="button" class="btn yellow" id="miniPreviewOpen" disabled>Mở bản xem thử</button><p id="miniPreviewStatus" role="status"></p><div id="miniPreviewMount"></div></section>':'';}
function wireMini(){
 if(window.MiniTrainerLive){if(miniView()&&isAdmin()&&!window.MiniTrainerLive.ready())window.MiniTrainerLive.panel();return;}
 if(!miniView()||!isAdmin())return;
 const f=app.querySelector('#miniPreviewFile'),b=app.querySelector('#miniPreviewOpen'),status=app.querySelector('#miniPreviewStatus'),mount=app.querySelector('#miniPreviewMount');
 if(!f||!b||!status||!mount)return;
 f.onchange=()=>{b.disabled=!f.files?.[0];status.textContent='';mount.replaceChildren();};
 b.onclick=async()=>{if(!isAdmin()||!miniView()||!f.files?.[0])return;b.disabled=true;status.textContent='Đang kiểm tra gói riêng…';try{
 const file=f.files[0];if(file.size>30000000)throw Error('Tệp quá lớn.');
 const bytes=await file.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(hash!==MINI_HASH)throw Error('Gói không đúng bản Test 1 đã kiểm tra.');
 if(!isAdmin()||!miniView()||!currentRoot()||!mount.isConnected)return;
 const data=JSON.parse(new TextDecoder().decode(bytes));window.MiniTrainerPreview.mount(mount,data,{logo:document.querySelector(hali?'.hali-logo':'.nm-logo')?.src||'',can:()=>isAdmin()&&currentRoot()&&miniView()&&mount.isConnected});
 status.textContent='Đã mở bản xem thử riêng. Không lưu điểm thật.';
 }catch(e){status.textContent='Chưa mở được: '+(e.message||'Vui lòng thử lại.');}finally{b.disabled=false;}};
}
function rowsForView(){
 const c=level(view.level);
 if(!c||!canBrowse(c.id))return empty('Tài khoản chưa được cấp quyền vào cấp độ này.');
 const rows=view.part==='vocab'?byTest(words(c.id),view.test):byTest(tasks(c.id),view.test);
 if(view.part==='test'&&!canTests(c.id))return '<div class="panel"><p>🔒 Bài test chỉ mở khi giáo viên giao.</p><button type="button" class="btn yellow" data-page="'+(hali?'classInbox':'myAssignments')+'">Bài tập được giao</button></div>';
 const q=textKey(query.trim());
 const filtered=rows.filter(w=>matches(q,w.title+' '+w.unit));
 const ox=view.book==='oxford'&&window.OxfordStartersLive;const extra=window.StartersBooksLive?.[view.book]||window.MoversBooksLive?.[view.book]||window.FlyersBooksLive?.[view.book];const manual=view.part==='test'?(ox?ox.manualRows(Number(view.test)):extra?extra.manualRows(Number(view.test)):miniView()&&window.MiniTrainerLive?window.MiniTrainerLive.manualRows():[]):[];
 if(!filtered.length&&!manual.length)return (window.MiniTrainerLive?empty(rows.length?'Không tìm thấy nội dung phù hợp.':'Chưa có học liệu. Nội dung sẽ được bổ sung sau.'):miniPanel()||empty('Chưa có học liệu.'));
 if(view.part==='test'){
  const forms=filtered.length?asAssignmentList(c,filtered).replace('Chọn cả Unit','Chọn tất cả bài trong Test'):'';
  return forms+(manual.length?'<section class="panel"><h3>Speaking và các hoạt động giáo viên hướng dẫn</h3><p>Không có đáp án cố định; giáo viên hướng dẫn và đánh giá trực tiếp, không tự chấm.</p>'+manual.map(t=>'<div class="as-lesson-row"><div><strong>'+esc(t.group+' · '+t.name)+(t.manualQuestions?.length?' <small>('+t.manualQuestions.length+' câu giáo viên đánh giá)</small>':'')+'</strong></div><button class="btn light" data-mini-manual="'+esc(t.id)+'">Mở bài →</button></div>').join('')+'</section>':'');
 }
 return '<div class="as-lesson-list">'+filtered.map(w=>'<article class="as-lesson-row"><div class="as-lesson-info"><strong>'+esc(w.title)+'</strong><small>'+w.flash.length+' thẻ từ vựng</small></div><button type="button" class="btn light" data-flash="'+esc(w.id)+'">Học từ vựng →</button></article>').join('')+'</div>';
}
function practiceGroups(){
 const q=textKey(query.trim());
 const header=breadcrumbs();
 let cards=[];
 if(!view.level){
  cards=LEVELS.filter(id=>matches(q,NAME+' '+level(id).name+' '+level(id).desc+' Test 1 Test 2 Test 3')).map(id=>{
   const c=level(id),locked=!canBrowse(id);
   return folder(id,c.name,c.desc+(locked?' · 🔒 Chưa có quyền':''),'worksheet',locked);
  });
 }else if(!canBrowse(view.level)){
  return header+empty('Tài khoản chưa được cấp quyền vào cấp độ này.');
 }else if(booksFor(view.level).length&&!view.book&&!view.test){
  const id=view.level;
  cards=booksFor(id).filter(b=>matches(q,b[1])).map(b=>folder(id+'|'+b[0],b[1],countBook(b)?countBook(b)+' '+(additional(b[0])?.label||'Test'):'Chờ tài liệu','test'));
  if(id==='movers'||id==='flyers'){
   const legacy=[...new Set(worksheets.filter(w=>w.cat===id&&isTagged(w)&&!bookAt(id,w.cambridgeBook)).map(w=>Number(w.cambridgeTest)))].sort((a,b)=>a-b);
   cards.push(...legacy.filter(n=>matches(q,'Test '+n+' Nội dung luyện tập cũ')).map(n=>folder(id+'|'+n,'Test '+n,'Nội dung luyện tập cũ','worksheet')));
  }
  if(matches(q,'Bài luyện mẫu'))cards.push(folder(id+'|sample','Bài luyện mẫu','Nội dung luyện tập cũ','worksheet'));
 }else if(!view.test){
  const id=view.level,prefix=id+'|'+(view.book?view.book+'|':'');
  cards=testNumbers(id,view.book).filter(n=>matches(q,testName(n)+' '+level(id).name)).map(n=>folder(prefix+n,testName(n),'Bài test · Từ vựng','test'));
  if(!view.book&&matches(q,'Bài luyện mẫu '+level(id).name))cards.push(folder(id+'|sample','Bài luyện mẫu','Nội dung luyện tập cũ','worksheet'));
  if(!cards.length)return header+empty('Đang chờ tài liệu để xác định số lượng Test.');
 }else if(!view.part){
  const key=view.level+'|'+(view.book?view.book+'|':'')+view.test+'|';
  if(matches(q,'Bài test '+testName(view.test)))cards.push(folder(key+'test','Bài test',canTests(view.level)?'Mở đề và giao bài':'🔒 Chỉ làm bài được giao','test',!canTests(view.level)));
  if(matches(q,'Từ vựng '+testName(view.test)))cards.push(folder(key+'vocab','Từ vựng','Flashcards · Nghe phát âm','worksheet'));
 }else return header+rowsForView();
 return header+(cards.length?'<div class="as-folder-grid cp-grid">'+cards.join('')+'</div>':empty('Không tìm thấy thư mục phù hợp.'));
}
function wire(){
 wireMini();
 app.querySelectorAll('[data-mini-manual]').forEach(b=>b.onclick=()=>{
  const v={...view},generic=window.StartersBooksLive?.[v.book]||window.MoversBooksLive?.[v.book]||window.FlyersBooksLive?.[v.book],back=()=>show(v.level+'|'+v.book+'|'+v.test+'|test',true);
  if(v.book==='oxford')return window.OxfordStartersLive.manual(Number(v.test),b.dataset.miniManual,back);
  if(generic)return generic.manual(Number(v.test),b.dataset.miniManual,back);
  if(miniView())return window.MiniTrainerLive.manual(b.dataset.miniManual,back);
 });
 if(currentRoot()&&view.part==='test'&&canTests(view.level)){const c=level(view.level),rows=byTest(tasks(c.id),view.test);if(c)asWireAssignment(c,rows);if(['movers','flyers'].includes(view.level)){const training=new Set(rows.filter(w=>String(w.unit||'').endsWith(' · Training')).map(w=>w.id));const all=[...app.querySelectorAll('[data-as-pick]')];const exam=all.find(x=>!training.has(x.value)),first=all.find(x=>training.has(x.value));if(first&&exam){for(const [input,name] of [[exam,'Exam Practice'],[first,'Training']]){const art=input.closest('.as-lesson-row');if(art){const h=document.createElement('h3');h.textContent=name;h.style.margin='16px 0 8px';art.before(h);}}}}}
}
const baseGroups=courseGroups;
if(hali){
 const card=()=>'<button type="button" class="cam-root-card" data-cp-nav="root"><span aria-hidden="true" class="cam-cover subject-art cp-cover" data-art="exam"></span><span class="cam-root-copy"><strong>'+NAME+'</strong><small>Starters · Movers · Flyers</small><span class="cam-open">Mở thư mục →</span></span></button>';
 courseGroups=function(){if(currentRoot())return practiceGroups();const old=baseGroups();if(selectedCourse!=='all'||!matches(textKey(query.trim()),NAME+' Starters Movers Flyers Test'))return old;return old.includes('cam-root-grid')?old.replace(/<\/div>\s*$/,card()+'</div>'):'<div class="cam-root-grid">'+card()+'</div>';};
 const baseTabs=gradeTabs;
 gradeTabs=function(){let h=baseTabs();if(currentRoot())h=h.replace('class="class-tab active" data-select-course="all" aria-pressed="true"','class="class-tab " data-select-course="all" aria-pressed="false"');return h.replace('</div>','<button type="button" class="class-tab '+(currentRoot()?'active':'')+'" data-cp-nav="root" aria-pressed="'+currentRoot()+'">'+NAME+'</button></div>');};
}else{
 LIBRARY_GROUPS.push({id:ROOT,name:NAME,subtitle:'Starters · Movers · Flyers',ids:[],cover:'cambridge',accent:'#396C8B'});
 const baseCard=programCard;
 programCard=function(g){return g.id===ROOT?baseCard(g).replace('data-library-group="'+ROOT+'"','data-cp-nav="root"'):baseCard(g);};
 courseGroups=function(){return currentRoot()?practiceGroups():baseGroups();};
 const baseTabs=gradeTabs;gradeTabs=function(){return currentRoot()?'':baseTabs()};
}
const baseLib=library;
library=function(){baseLib();if(!currentRoot())return;if(!hali)app.querySelector('.program-group-heading')?.remove();const heading=app.querySelector('.library-searchbar h2');const p=app.querySelector('.library-searchbar p');if(heading)heading.textContent=view.part?partName(view.part):view.test?testName(view.test):view.book?bookInfo(view.book)[1]:view.level?level(view.level).name:NAME;if(p)p.textContent=view.part?'':view.test?'Chọn bài test hoặc từ vựng.':view.book?'Chọn Test.':booksFor(view.level).length?'Chọn bộ đề.':view.level?'Chọn Test.':'Chọn cấp độ luyện thi.';const q=app.querySelector('#search');if(q){q.placeholder='Tìm cấp độ, bộ đề hoặc Test...';q.addEventListener('input',wire);}wire();};
function show(path,loaded=false){
 const segments=path.split('|'),id=segments.shift(),book=bookAt(id,segments[0])?segments.shift():'',t=segments.shift()||'',part=segments.shift()||'';
 if(id==='root'){
  navEpoch++;view={level:'',book:'',test:'',part:''};
  if(hali){selectedCourse=ROOT;camFolder='';}else resetLibraryGroup(ROOT);
  query='';route('library');return;
 }
 if(!isLevel(id)||t&&t!=='sample'&&!/^\d+$/.test(t)||part&&!['test','vocab'].includes(part))return;
 if(!canBrowse(id)){
  toast('Chỉ học sinh và giáo viên được cấp quyền cấp độ này mới có thể mở.');
  if(hali?!window.haliCodeMember?.()&&!isStaff():!isStudent()&&!isStaff())route(hali?'haliStudentLogin':'studentLogin');
  return;
 }
 const epoch=++navEpoch;
 if(window.FlyersBooksLive?.[book]&&!loaded){(async()=>{try{if(t)await window.FlyersBooksLive[book].load(Number(t));}catch(e){console.warn('Kho đề Flyers chưa đồng bộ',e);}if(epoch===navEpoch&&currentRoot()&&current==='library'&&canBrowse(id))show(path,true);})();return;}
 if(window.MoversBooksLive?.[book]&&!loaded){(async()=>{try{if(t)await window.MoversBooksLive[book].load(Number(t));}catch(e){console.warn('Kho đề Movers chưa đồng bộ',e);}if(epoch===navEpoch&&currentRoot()&&current==='library'&&canBrowse(id))show(path,true);})();return;}
 if(window.StartersBooksLive?.[book]&&!loaded){(async()=>{try{if(t)await window.StartersBooksLive[book].load(Number(t));}catch(e){console.warn('Kho đề chưa đồng bộ',e);}if(epoch===navEpoch&&currentRoot()&&current==='library'&&canBrowse(id))show(path,true);})();return;}
 if(book==='oxford'&&window.OxfordStartersLive&&!loaded){(async()=>{try{if(t)await window.OxfordStartersLive.load(Number(t));}catch(e){console.warn('Oxford chưa đồng bộ',e);}if(epoch===navEpoch&&currentRoot()&&current==='library'&&canBrowse(id))show(path,true);})();return;}
 if(book==='mini-trainer'&&window.MiniTrainerLive&&!loaded){
  (async()=>{try{await window.MiniTrainerLive.load();}catch(e){console.warn('Mini Trainer chưa đồng bộ',e);}if(epoch===navEpoch&&currentRoot()&&current==='library'&&canBrowse(id))show(path,true);})();return;
 }
 if(!hali&&!loaded){
  (async()=>{try{if(isStudent()&&!await verifyMember(true)){route('studentLogin');return;}await ensureProgram(id);if(epoch===navEpoch&&currentRoot()&&current==='library'&&canBrowse(id))show(path,true);}
  catch(e){if(epoch===navEpoch&&currentRoot()&&current==='library'){if((!part||isAdmin()&&book==='mini-trainer'&&t==='1')&&canBrowse(id))show(path,true);else toast('Không tải được học liệu. Vui lòng thử lại.');console.error(e);}}})();return;
 }
 view={level:id,book,test:t,part};query='';route('library');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-cp-nav]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();show(b.dataset.cpNav);
},true);
const baseCategory=category;
category=function(){if(currentRoot()&&view.level&&courseId===view.level&&((active&&belongs(active))||selectedMode===(hali?'exam':'unit')))return route('library');return baseCategory();};
const style=document.createElement('style');
style.textContent='.cp-breadcrumb{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:12px 0 18px;color:inherit}.cp-breadcrumb .back{margin:0;padding:5px 7px;font-size:14px}.cp-grid .cp-folder{min-height:97px}.cp-locked .as-folder-label small{font-weight:600}.cam-cover.cp-cover{height:84px;min-height:0;width:112px;flex:0 0 112px;border-radius:9px;background-size:cover;background-position:center}@media(max-width:500px){.cam-cover.cp-cover{width:94px;height:71px;flex-basis:94px}}';
document.head.append(style);
// The main page was initially rendered before this optional module loaded.
if(current==='library')library();
})();

