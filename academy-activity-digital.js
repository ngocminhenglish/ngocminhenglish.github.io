/* Academy Stars 1–4: activity-by-activity review, preserving stored station and scoring formats. */
(function(){
'use strict';
const baseWorkbook=workbookQuiz,baseTest=testTaking,baseAS2=as2Quiz,baseIntro=intro;
const h=v=>esc(String(v??''));
const isAS1Workbook=w=>!!w?.stations?.[0]?.workbook&&!w.grade1Book&&!w.grade2Book&&w.stations.some(s=>/^as1-ws-/.test(s.art||''));
const isAS1Test=w=>!!w?.stations?.[0]?.test&&w.stations.some(s=>s.activities?.some(a=>/^starters-test-/.test(a.art||'')));
const modern=s=>!!(s?.as2||s?.as3||s?.as4);
function groups(w){
 return w.stations.flatMap((s,si)=>!modern(s)&&Array.isArray(s.activities)&&s.activities.length?
 s.activities.map(a=>({si,start:a.start,len:a.count,name:'Activity '+a.number,art:a.art,tip:a.tip||s.tip,manual:'',key:si+':'+a.start+':'+a.count,oldTest:true,digital:a.digital})):
 [{si,start:0,len:s.questions.length,name:s.name||'Activity '+(si+1),art:s.art,tip:s.tip,manual:s.manual||s.note||'',key:si+':0:'+s.questions.length,digital:s.digital}]);
}
function locked(g){return !!(draft.checked[g.si]||draft.asActivityChecked?.[g.key]);}
function sourceImage(w,g){
 const s=w.stations[g.si];
 if(modern(s)){const img=x=>x.as2Image||x.as3Image||x.as4Image;return img(s)||img(w.stations.find(x=>x.page===s.page&&img(x))||{})||'';}
 if(w._art?.[g.art])return w._art[g.art];
 if(g.oldTest)return typeof STARTER_TEST_ART!=='undefined'?STARTER_TEST_ART[g.art]||'':'';
 return typeof ACADEMY_WORKSHEET_ART!=='undefined'?ACADEMY_WORKSHEET_ART[g.art]||'':'';
}
const style=document.createElement('style');
style.textContent='.asr-wrap{display:grid;gap:12px}.asr-nav{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.asr-nav button{min-width:44px;min-height:44px}.asr-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;align-items:start}.asr-figure{min-width:0;position:relative}.asr-figure img{width:100%;height:auto;display:block;border-radius:8px}.asr-figure .as2-sheet{width:100%;position:relative;max-width:none}.asr-controls{min-width:0}.asr-fields{display:grid;gap:12px}.asr-question{display:grid;gap:8px;padding:12px;border:1px solid #b8b8b8;border-radius:10px}.asr-question input[type=text],.asr-question select{width:100%;min-height:44px;font-size:16px;box-sizing:border-box}.asr-options{display:flex;flex-wrap:wrap;gap:8px}.asr-options label{display:flex;align-items:center;gap:6px;min-height:44px;padding:4px 10px;border:1px solid #c4c4c4;border-radius:8px;cursor:pointer}.asr-options input{width:20px;height:20px;accent-color:#256747}.asr-correct{background:#e5f5e9;border-color:#42864b}.asr-wrong{background:#fff0ed;border-color:#b95242}.asr-feedback{font-weight:600;overflow-wrap:anywhere}.asr-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px}.asr-status{font-weight:600}.asr-jump{display:none}.asr-canvas{display:block;width:100%;height:auto;border:1px solid #bbc2c8;background:white;touch-action:none;border-radius:8px}.asr-manual textarea{width:100%;min-height:65px;font-size:16px;box-sizing:border-box}.asr-zoom .asr-layout{grid-template-columns:1fr}.asr-zoom .asr-figure{max-width:100%}@media(max-width:760px){.asr-layout{grid-template-columns:minmax(0,1fr)}.asr-jump{display:inline-flex}.asr-actions .btn{min-height:48px}.asr-question{padding:10px}}';
style.textContent+="/* Read and answer in the same workspace. Keep source image proportions and tick coordinates intact. */\nbody:has(.asr-wrap) .topbar{position:static}\n.asr-layout{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);align-items:start}\n.asr-figure.asr-has-source{position:sticky;top:8px;align-self:start;z-index:4;background:#fff;border:1px solid #b9c8d3;border-radius:10px;padding:8px;box-shadow:0 2px 9px #16324f12;min-width:0}\n.asr-source-tools{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px}\n.asr-source-tools strong{font-size:14px}\n.asr-source-actions{display:flex;gap:6px;flex-wrap:wrap}\n.asr-source-actions .btn{min-height:38px;font-size:13px;padding:6px 9px}\n.asr-source-scroll{overflow:auto;overscroll-behavior:contain;max-height:min(65vh,720px);max-height:min(65dvh,720px);border-radius:6px;background:#fafafa;scrollbar-width:thin;touch-action:pan-x pan-y}\n.asr-source-scroll .as2-sheet{width:100%;min-width:0;margin:0;max-width:none}\n.asr-figure.asr-source-zoom .as2-sheet{width:150%;min-width:150%}\n.asr-figure.asr-source-collapsed .asr-source-scroll,.asr-figure.asr-source-collapsed .asr-source-hint{display:none}\n.asr-source-hint{font-size:12px;line-height:1.3;color:#526477;margin-top:4px}\n.asr-figure.asr-source-collapsed #asrZoom{display:none}\n.asr-controls h3{font-size:17px;margin-bottom:8px}\n.asr-question strong{font-size:16px;line-height:1.45}\n.asr-question{scroll-margin-top:12px}\n.asr-options label{min-width:44px}\n.asr-options label:has(input:checked){background:#e9f4ee;border:2px solid #357451;padding:3px 9px}\n.asr-options label:has(input:focus-visible){outline:2px solid currentColor;outline-offset:3px}\n@media(max-width:760px){\n .asr-layout{display:flex;flex-direction:column;gap:10px;align-items:stretch}\n .asr-figure.asr-has-source{top:0;width:100%;padding:6px;border-radius:8px}\n .asr-source-scroll{max-height:min(34vh,300px);max-height:min(34dvh,300px)}\n .asr-source-actions .btn{min-height:40px;font-size:12px;padding:5px 8px}\n .asr-source-hint{display:none}\n .asr-source-tools{margin-bottom:4px}\n .asr-controls{width:100%;min-width:0;scroll-margin-top:min(40vh,348px);scroll-margin-top:min(40dvh,348px)}\n .asr-question{scroll-margin-top:min(42vh,360px);scroll-margin-top:min(42dvh,360px)}\n .asr-figure.asr-source-zoom .as2-sheet{width:160%;min-width:160%}\n .asr-figure.asr-source-zoom .asr-source-scroll{max-height:min(44dvh,370px)}\n .asr-status{font-size:14px}\n}\n@media(max-width:760px) and (max-height:450px){\n .asr-source-scroll,.asr-figure.asr-source-zoom .asr-source-scroll{max-height:25dvh}\n .asr-source-tools{margin-bottom:0}\n .asr-source-actions .btn{min-height:32px}\n}\n";
style.textContent+=`.asr-digital.asr-layout{display:block}.asr-digital .asr-controls{width:100%}.asr-digital .asr-question{scroll-margin-top:12px}.asr-digital-instruction{font-size:20px;font-weight:700;line-height:1.45;margin:6px 0 14px}.asr-digital-img{display:block;max-width:100%;max-height:260px;object-fit:contain;margin:0 auto}.asr-digital .asr-options:has(img){display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr))}.asr-digital .asr-options label:has(img){flex-direction:column;justify-content:center;padding:10px;min-height:110px}.asr-digital .asr-options img{max-width:100%;height:130px;object-fit:contain}.asr-digital-reference{background:#f7f8fc;border:1px solid #ced6df;border-radius:10px;padding:12px;margin-bottom:16px}.asr-digital-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(95px,1fr));gap:10px}.asr-digital-grid figure{margin:0;text-align:center;padding:6px;background:white;border-radius:8px}.asr-digital-grid img{height:90px;max-width:100%;object-fit:contain}.asr-digital-example{border-left:4px solid #8298a8;background:#f0f4f5;padding:8px 12px;margin-bottom:12px}.asr-digital-example .asr-digital-img{max-height:100px}.asr-digital-example .asr-digital-grid{max-width:250px}.asr-digital-bank{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.asr-digital-bank span{background:#f3ebcb;border-radius:7px;padding:6px 10px}.asr-digital-paired{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.asr-digital-paired label{display:grid;gap:5px}.asr-digital .asr-controls h3{display:none}@media(max-width:500px){.asr-digital-img{max-height:210px}.asr-digital .asr-options img{height:105px}.asr-digital-instruction{font-size:18px}}`;
style.textContent+=`.asr-digital-shared.asr-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:16px;align-items:start}.asr-digital-shared .asr-digital-reference{position:sticky;top:8px;max-height:65vh;overflow:auto;overscroll-behavior:contain;z-index:4}.asr-digital-shared .asr-digital-reference .asr-digital-img{max-height:55vh}.asr-digital-shared .asr-controls{min-width:0}@media(max-width:760px){.asr-digital-shared.asr-layout{display:flex;flex-direction:column;align-items:stretch;gap:8px}.asr-digital-shared .asr-digital-reference{top:0;max-height:34vh;max-height:34dvh;width:100%;margin:0;background:#fff;border:2px solid #b8cbd6}.asr-digital-shared .asr-digital-reference .asr-digital-img{max-height:30vh;max-height:30dvh}.asr-digital-shared .asr-digital-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.asr-digital-shared .asr-digital-grid img{height:75px}.asr-digital-shared .asr-question{scroll-margin-top:37vh}}`;
document.head.appendChild(style);
const goodPic=x=>typeof x==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x);
const pic=(x,alt='')=>goodPic(x)?'<img class="asr-digital-img" src="'+h(x)+'" alt="'+h(alt)+'" draggable="false">':'';
const gallery=cards=>Array.isArray(cards)&&cards.length?'<div class="asr-digital-grid">'+cards.map(c=>'<figure>'+pic(c.image,c.label)+'<figcaption>'+h(c.label)+'</figcaption></figure>').join('')+'</div>':'';
function digitalReference(d){return d?.reference||d?.referenceCards?.length?'<aside class="asr-digital-reference" aria-label="Hình dùng chung">'+pic(d.reference,'Hình dùng chung')+gallery(d.referenceCards)+'</aside>':'';}
function digitalHeader(d){if(!d)return '';const ex=d.example;return '<div class="asr-digital-instruction">'+h(d.instruction)+'</div>'+(ex?'<div class="asr-digital-example"><strong>Ví dụ</strong><p>'+h(ex.label)+'</p>'+pic(ex.image)+gallery(Object.entries(ex.optionImages||{}).map(([label,image])=>({label,image})))+'</div>':'')+(d.wordBank?.length?'<div class="asr-digital-bank">'+d.wordBank.map(x=>'<span>'+h(x)+'</span>').join('')+'</div>':'')+(d.manualPrompts?.length?'<ul>'+d.manualPrompts.map(x=>'<li>'+h(x)+'</li>').join('')+'</ul>':'');}
let manualDraft=null,manualCache={},lastReferenceKey='',referenceView={};
function render(){
 const w=active;if(!w||!draft)return route('library');
 const gs=groups(w);if(!gs.length)return;
 if(manualDraft!==draft){manualDraft=draft;manualCache={};lastReferenceKey='';referenceView={};}
 const ix=Math.max(0,Math.min(gs.length-1,Number(draft.asActivityIndex)||0));
 const g=gs[ix],s=w.stations[g.si],qs=s.questions.slice(g.start,g.start+g.len),done=gs.filter(locked).length,checked=locked(g),all=done===gs.length;
 const digit=g.digital&&Array.isArray(g.digital.items)&&g.digital.items.length===qs.length?g.digital:null;
 station=g.si;
 if(lastReferenceKey!==g.key){lastReferenceKey=g.key;referenceView={};}
 const countAnswers=()=>qs.reduce((n,q,j)=>n+(testComplete(q,draft.answers[g.si][g.start+j])?1:0),0);
 const field=(q,j)=>{
  const k=g.start+j,val=draft.answers[g.si][k]||'',label=String(q.q||'Câu '+(j+1)).replace(/^Activity \d+ · /,'');
  const item=digit?.items[j]||{};const disabled=checked?' disabled':'';
  const select=(opts,v,pi)=>'<select data-asr-input="'+k+'"'+(pi===undefined?'':' data-asr-part="'+pi+'"')+' aria-label="'+h(label)+'"'+disabled+'><option value="">Chọn đáp án</option>'+opts.map(o=>'<option value="'+h(o)+'" '+(String(o)===String(v)?'selected':'')+'>'+h(o)+'</option>').join('')+'</select>';
  let inp;
  if(item.paired&&q.o?.every(o=>String(o).split(', ').length===2)){
   const values=String(val).split(', ');inp='<div class="asr-digital-paired">'+[0,1].map(i=>'<label>Lựa chọn '+(i+1)+'<select data-asr-combo="'+k+'" data-asr-combo-part="'+i+'"'+disabled+'><option value="">Chọn</option>'+[...new Set(q.o.map(o=>o.split(', ')[i]))].map(o=>'<option value="'+h(o)+'" '+(o===values[i]?'selected':'')+'>'+h(o)+'</option>').join('')+'</select></label>').join('')+'</div>';
  } else if(digit?.referenceCards?.length&&q.type==='mc')inp=select(q.o||[],val);
  else if(q.parts)inp='<div class="test-parts">'+q.parts.map((p,i)=>'<label>'+h(p.label||'Lựa chọn '+(i+1))+select(p.o||[],String(val).split(' | ')[i]||'',i)+'</label>').join('')+'</div>';
  else if(q.type==='mc'||q.as2Tick)inp='<div class="asr-options" role="group" aria-label="'+h(label)+'">'+(q.o||[]).map((o,i)=>'<label><input type="radio" name="asr-'+k+'" data-asr-input="'+k+'" value="'+h(o)+'" '+(String(o)===String(val)?'checked':'')+disabled+'>'+pic(item.optionImages?.[o],String(o))+h(o)+'</label>').join('')+'</div>';
  else inp='<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" data-asr-input="'+k+'" aria-label="'+h(label)+'" placeholder="Nhập đáp án" value="'+h(val)+'"'+disabled+'>';
  const ok=checked&&isCorrect(q,val);
  return '<div class="asr-question '+(checked?(ok?'asr-correct':'asr-wrong'):'')+'"><strong>'+h(label)+'</strong>'+pic(item.image)+inp+(checked?'<div class="asr-feedback">'+(ok?'✓ Đúng':'✗ Chưa đúng')+' · Đáp án: '+h(q.a)+'</div>':'')+'</div>';
 };
 const image=digit?'':sourceImage(w,g);
 const marks=digit?'':qs.map((q,j)=>q.as2Tick?.point?.map((p,k)=>{
  const index=g.start+j,v=draft.answers[g.si][index]||'',one=q.as2Tick.kind==='tf',on=one?!!v:String(v)===String(q.o[k]);
  const x=Array.isArray(p)?p[0]:p.x,y=Array.isArray(p)?p[1]:p.y;
  if(!Number.isFinite(x)||!Number.isFinite(y))return '';
  return '<button type="button" class="as2-mark '+(one?'as2-toggle':'')+'" data-asr-mark="'+index+'-'+k+'" aria-label="'+h(q.q)+'" aria-pressed="'+on+'" '+(checked?'disabled':'')+' style="left:'+x+'%;top:'+y+'%">'+(on?(one?h(v):'✓'):'')+'</button>';
 }).join('')||'').join('');
 const manual=!qs.length||!!s.manual;
 const scratch=manualCache[g.key]||{};
 app.innerHTML='<button class="back" data-page="library">‹ Thư viện</button><div class="page-heading"><h1>'+h(w.title)+'</h1><p>'+h(draft.name)+' · '+h(draft.className)+' · '+numQ(w)+' điểm</p></div><div class="notice">Làm hết câu trong mỗi Activity, bấm <strong>Kiểm tra đáp án</strong> để xem đúng/sai. Activity đã kiểm tra sẽ khóa. Hoàn thành tất cả Activity rồi mới nộp bài cho giáo viên. Câu ví dụ không tính điểm.</div><section class="panel asr-wrap"><div><strong>'+done+'/'+gs.length+' Activity đã hoàn thành</strong><div class="progress-bar"><span style="width:'+100*done/gs.length+'%"></span></div><div class="asr-nav">'+gs.map((a,i)=>'<button type="button" class="station-button '+(locked(a)?'done ':'')+(i===ix?'active':'')+'" data-asr-nav="'+i+'" aria-label="'+h(a.name)+'">'+(locked(a)?'✓ ':'')+'Activity '+(i+1)+'</button>').join('')+'</div></div><div class="test-activity-top"><h2>'+h(g.name)+'</h2><span class="tag">'+(qs.length?qs.length+' câu':'Tự thực hành')+'</span></div><div>'+(digit?digitalHeader(digit):(g.tip?'<p class="muted">'+h(g.tip)+'</p>':'')+'<button type="button" class="btn light small asr-jump" id="asrJump">↓ Đến ô trả lời</button>')+'</div><div class="asr-layout '+(digit?'asr-digital'+(digit.reference||digit.referenceCards?.length?' asr-digital-shared':''):'')+'">'+(digit?digitalReference(digit):'<div class="asr-figure '+(image?'asr-has-source':'')+'">'+(image?'<div class="asr-source-tools"><strong>Đề bài</strong><div class="asr-source-actions"><button type="button" class="btn light small" id="asrZoom" aria-pressed="false">Phóng to</button><button type="button" class="btn light small" id="asrCollapse" aria-expanded="true" aria-controls="asrSource">Thu gọn đề</button></div></div><div class="asr-source-scroll" id="asrSource" tabindex="0" aria-label="Cuộn đề bài"><div class="as2-sheet"><img src="'+h(image)+'" alt="Hình đề gốc" draggable="false">'+marks+'</div></div><p class="asr-source-hint">Cuộn trong khung để xem toàn bộ đề; đề vẫn ở cạnh ô trả lời.</p>':'<p class="notice">Hình đề không có hoặc chưa tải được. Nếu câu hỏi cần hình, báo giáo viên trước khi làm.</p>')+'</div>')+'<div class="asr-controls" id="asrAnswers"><h3>'+(qs.length?'Trả lời tại đây':'Thực hành tại đây')+'</h3><div class="asr-fields">'+qs.map(field).join('')+'</div>'+(manual?'<div class="asr-manual"><p class="notice">'+h(g.manual||'Bài vẽ, tô màu hoặc trả lời cá nhân theo đề gốc.')+' Phần này không tự chấm điểm; ghi/vẽ thử ở đây hoặc làm theo hướng dẫn của giáo viên. Nội dung thực hành không được gửi cùng điểm.</p><label>Viết thử<textarea id="asrScratch" '+(checked?'disabled':'')+'>'+h(scratch.text||'')+'</textarea></label><label>Màu bút <input id="asrColor" type="color" value="#225e99" '+(checked?'disabled':'')+'></label><canvas id="asrCanvas" class="asr-canvas" width="640" height="360" aria-label="Khung vẽ thực hành"></canvas><button type="button" id="asrClear" class="btn light small" '+(checked?'disabled':'')+'>Xóa hình vẽ</button></div>':'')+'<p class="asr-status" id="asrStatus" role="status"></p><div class="asr-actions">'+(!checked?'<button type="button" class="btn yellow" id="asrCheck" disabled>'+(qs.length?'Kiểm tra đáp án':'Đánh dấu đã thực hành')+'</button>':'<span class="tag">✓ Activity đã khóa</span>')+(checked&&ix<gs.length-1?'<button type="button" class="btn light" data-asr-nav="'+(ix+1)+'">Activity tiếp theo →</button>':'')+'</div></div></div></section><div class="panel test-submit"><p>'+(all?'Đã hoàn thành tất cả Activity.':'Hoàn thành '+(gs.length-done)+' Activity còn lại để nộp bài.')+'</p><button class="btn green" type="button" id="submit" '+(all?'':'disabled')+'>'+(numQ(w)?'Nộp bài cho giáo viên':'Hoàn thành luyện tập')+'</button><p class="muted mini">Chỉ nộp một lần.</p></div><p class="muted mini test-credit">Academy Stars · Tài liệu giáo viên cung cấp.</p>';
 function update(){
  const n=countAnswers(),check=app.querySelector('#asrCheck'),status=app.querySelector('#asrStatus');
  if(checked){const result=qs.reduce((n,q,j)=>n+(isCorrect(q,draft.answers[g.si][g.start+j])?(q.weight||1):0),0),total=qs.reduce((n,q)=>n+(q.weight||1),0);status.textContent=qs.length?'Điểm Activity: '+result+'/'+total+' · Đã khóa':'✓ Đã thực hành';}
  else status.textContent=qs.length?n+'/'+qs.length+' câu đã trả lời':'Thực hành xong rồi đánh dấu hoàn thành.';
  if(check)check.disabled=n!==qs.length;
 }
 function set(k,v){
  if(locked(g))return;draft.answers[g.si][k]=v;persistDraft();
  app.querySelectorAll('[data-asr-input="'+k+'"][type=radio]').forEach(el=>el.checked=el.value===v);
  const q=s.questions[k];
  app.querySelectorAll('[data-asr-mark^="'+k+'-"]').forEach(b=>{const i=+b.dataset.asrMark.split('-')[1],one=q.as2Tick.kind==='tf',on=one?!!v:String(q.o[i])===String(v);b.setAttribute('aria-pressed',String(on));b.textContent=on?(one?v:'✓'):'';});
  /* If a chosen answer has a position on the scanned page, keep that exact spot in view. */
  const marksForQuestion=[...app.querySelectorAll('[data-asr-mark^="'+k+'-"]')],source=app.querySelector('#asrSource');
  if(source&&marksForQuestion.length&&source.clientHeight){
   const target=marksForQuestion.find(m=>m.getAttribute('aria-pressed')==='true')||marksForQuestion[0],r=target.getBoundingClientRect(),box=source.getBoundingClientRect();
   if(r.top<box.top||r.bottom>box.bottom)source.scrollTop+=r.top-box.top-(box.height-r.height)/2;
   if(r.left<box.left||r.right>box.right)source.scrollLeft+=r.left-box.left-(box.width-r.width)/2;
  }
  update();
 }
 app.querySelectorAll('[data-asr-input]').forEach(el=>{
  el.addEventListener(el.tagName==='SELECT'||el.type==='radio'?'change':'input',()=>{
   if(el.type==='radio'&&!el.checked)return;
   const k=+el.dataset.asrInput,q=s.questions[k];
   if(el.dataset.asrPart!==undefined){const p=Array.from({length:q.parts.length},(_,i)=>String(draft.answers[g.si][k]||'').split(' | ')[i]||'');p[+el.dataset.asrPart]=el.value;set(k,p.join(' | '));}
   else set(k,el.value);
  });
 });
 app.querySelectorAll('[data-asr-combo]').forEach(el=>el.onchange=()=>{const k=+el.dataset.asrCombo,parts=[...app.querySelectorAll('[data-asr-combo="'+k+'"]')].map(e=>e.value);set(k,parts.every(Boolean)?parts.join(', '):'');});
 app.querySelectorAll('[data-asr-mark]').forEach(b=>b.onclick=()=>{let [k,i]=b.dataset.asrMark.split('-').map(Number),q=s.questions[k],v=draft.answers[g.si][k];set(k,q.as2Tick.kind==='tf'?(v===q.o[0]?q.o[1]:q.o[0]):q.o[i]);});
 app.querySelectorAll('[data-asr-nav]').forEach(b=>b.onclick=()=>{draft.asActivityIndex=+b.dataset.asrNav;persistDraft();quiz();window.scrollTo(0,0);});
 const jump=app.querySelector('#asrJump');if(jump)jump.onclick=()=>app.querySelector('#asrAnswers').scrollIntoView({block:'start'});
 const zoom=app.querySelector('#asrZoom'),collapse=app.querySelector('#asrCollapse'),figure=app.querySelector('.asr-has-source');
 if(zoom&&collapse&&figure){
  const source=app.querySelector('#asrSource');
  if(referenceView.zoom){figure.classList.add('asr-source-zoom');zoom.textContent='Thu nhỏ';zoom.setAttribute('aria-pressed','true');}
  if(referenceView.collapsed){figure.classList.add('asr-source-collapsed');collapse.textContent='Hiện đề';collapse.setAttribute('aria-expanded','false');}
  if(source){source.scrollTop=referenceView.top||0;source.scrollLeft=referenceView.left||0;source.onscroll=()=>{referenceView.top=source.scrollTop;referenceView.left=source.scrollLeft;};}
  zoom.onclick=()=>{const on=figure.classList.toggle('asr-source-zoom');zoom.textContent=on?'Thu nhỏ':'Phóng to';zoom.setAttribute('aria-pressed',String(on));referenceView.zoom=on;};
  collapse.onclick=()=>{const on=figure.classList.toggle('asr-source-collapsed');collapse.textContent=on?'Hiện đề':'Thu gọn đề';collapse.setAttribute('aria-expanded',String(!on));referenceView.collapsed=on;};
 }
 if(manual){
  const canvas=app.querySelector('#asrCanvas'),ctx=canvas.getContext('2d'),ta=app.querySelector('#asrScratch');
  manualCache[g.key]=scratch;
  if(scratch.image){const img=new Image();img.onload=()=>ctx.drawImage(img,0,0);img.src=scratch.image;}
  ta.oninput=()=>{scratch.text=ta.value};
  let drawing=false;const pos=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height]};
  function stop(){if(drawing){drawing=false;scratch.image=canvas.toDataURL();}}
  canvas.onpointerdown=e=>{if(checked)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);drawing=true;ctx.strokeStyle=app.querySelector('#asrColor').value;ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(...pos(e));};
  canvas.onpointermove=e=>{if(drawing){ctx.lineTo(...pos(e));ctx.stroke();}};
  canvas.onpointerup=stop;canvas.onpointercancel=stop;
  app.querySelector('#asrClear').onclick=()=>{if(checked)return;ctx.clearRect(0,0,canvas.width,canvas.height);delete scratch.image;};
 }
 const check=app.querySelector('#asrCheck');
 if(check)check.onclick=()=>{
  if(check.disabled||locked(g)||countAnswers()!==qs.length)return;
  draft.asActivityChecked=draft.asActivityChecked||{};draft.asActivityChecked[g.key]=true;
  draft.checked[g.si]=gs.filter(a=>a.si===g.si).every(locked);persistDraft();quiz();
  app.querySelector('#asrAnswers')?.scrollIntoView({block:'start'});
 };
 const btn=app.querySelector('#submit');
 btn.onclick=async()=>{if(btn.disabled||!gs.every(locked)||!draft.checked.every(Boolean))return;btn.disabled=true;
  try{if(numQ(w)>0)await submit();else{if(active.assigned)throw Error('Phiếu chỉ có phần thực hành, không có điểm tự chấm.');const allDrafts=load('drafts',{});delete allDrafts[draft.attempt];save('drafts',allDrafts);app.innerHTML='<div class="panel success"><h1>✓ Đã hoàn thành luyện tập</h1><p>Không có câu tính điểm.</p><button class="btn light" data-page="library">Về thư viện</button></div>';}}
  catch(e){showError(e);if(btn.isConnected)btn.disabled=false;}
 };
 update();
}
intro=function(){
 baseIntro();const w=active;if(!w||!(isAS1Workbook(w)||isAS1Test(w)||modern(w.stations?.[0])))return;
 const form=app.querySelector('#begin');if(!form)return;
 const ul=form.querySelector('ul');if(ul)ul.innerHTML='<li>Hoàn thành mọi câu trong từng Activity rồi bấm Kiểm tra đáp án.</li><li>Hệ thống hiển thị đúng/sai, đáp án và điểm; Activity đã kiểm tra không sửa được.</li><li>Hoàn thành đủ '+groups(w).length+' Activity rồi nộp một lần. Câu ví dụ không tính điểm.</li>';
 form.querySelectorAll('.notice').forEach(p=>{if(p.textContent.includes('Phần tô màu, vẽ, khoanh âm'))p.textContent='Bài vẽ, tô màu hoặc viết tự do: thực hành trên khung luyện tập hoặc trong vở. Chỉ những câu có đáp án xác định được tự động tính điểm.';});
};
workbookQuiz=function(){return isAS1Workbook(active)||modern(active?.stations?.[0])?render():baseWorkbook();};
testTaking=function(){return isAS1Test(active)||modern(active?.stations?.[0])?render():baseTest();};
as2Quiz=function(){return modern(active?.stations?.[0])?render():baseAS2();};
})();
