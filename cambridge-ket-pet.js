/* KET/PET: separate Cambridge vocabulary libraries. No Global Success curriculum changes. */
(()=>{
'use strict';
const CONFIG=[{"level":"ket","title":"KET Wordlist","n":1226,"t":18,"parts":3,"hash":"72f37d47684ffd535d3ac406fc43b5ca7a9b3838e1f43ff7f9b37c573bef131d"},{"level":"pet","title":"PET Wordlist","n":1281,"t":15,"parts":3,"hash":"e55f36f6ec86a0ec4b84a431f6f1a025582ce22f87a299ebf54cca0720aa2e8b"}];
const PHOTO_SHEETS=new Set('body_clothes25 commonanimals25 commonfoodveg25 food25 fruit24 home25 school25 transport25 jobs25 commonobjects25 animals25 fooddrink2 actions25 descriptions25 nature25 sportsvehicle25 objects2 communication25 wildanimals25'.split(' '));
const AMBIGUOUS=new Set('read live close wind bow lead row tear minute present record use bass content object produce project desert polish wound does refuse contract conduct entrance excuse invalid resume sow subject graduate separate house address'.split(' '));
const photos=new Map();
async function showPhoto(c,box){
 const [sheet,index]=c.photo;
 if(!PHOTO_SHEETS.has(sheet)||!Number.isInteger(index)||index<0||index>24)return false;
 const url=new URL('wordlist-photos-v2/'+sheet+'.webp?v=4',document.baseURI).href;
 if(!photos.has(url)){const p=new Promise(resolve=>{const im=new Image();const timer=setTimeout(()=>resolve(false),4500);im.onload=()=>{clearTimeout(timer);resolve(true)};im.onerror=()=>{clearTimeout(timer);resolve(false)};im.src=url});photos.set(url,p);p.then(ok=>{if(!ok&&photos.get(url)===p)photos.delete(url)})}
 if(!await photos.get(url))return false;
 if(!box.isConnected)return true;
 const p=document.createElement('span');p.className='wl-photo';p.setAttribute('role','img');p.setAttribute('aria-label',c.vi);p.style.backgroundImage='url("'+url+'")';p.style.backgroundPosition=(index%5)*25+'% '+Math.floor(index/5)*25+'%';box.append(p);return true;
}
function install(cfg){
const {level:LEVEL,title:TITLE,n:N,t:T,parts:PARTS,hash:HASH}=cfg,PREFIX='wl-'+LEVEL+'-',PAGE=LEVEL+'Wordlist';
const eligible=c=>c?.active&&!c.archived&&canManage(c.id);
const staffAllowed=()=>isAdmin()||(isStaff()&&cloud.classes.some(eligible));
const partRef=i=>api.doc(db,'wordlistBundles',LEVEL,'parts',PREFIX+String(i).padStart(4,'0'));
const grantRef=cid=>api.doc(db,'classes',cid,'wordlists',LEVEL);
const digest=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))).map(x=>x.toString(16).padStart(2,'0')).join('');
function check(data){
 if(data?.version!==1||data.level!==LEVEL||data.title!==TITLE||!Array.isArray(data.topics)||data.topics.length!==T)throw Error('Không đúng gói Wordlist của cấp độ này.');
 const cards=data.topics.flatMap(t=>{if(!t.title||!Array.isArray(t.cards)||!t.cards.length)throw Error('Thiếu chủ đề');return t.cards});
 if(cards.length!==N||new Set(cards.map(c=>c.id)).size!==N||cards.some(c=>!c.word||!c.pos||!c.ipa||!c.vi||!new RegExp('^'+LEVEL+'-\\d{4}$').test(c.id)||(c.photo&&(!Array.isArray(c.photo)||c.photo.length!==2||!PHOTO_SHEETS.has(c.photo[0])||!Number.isInteger(c.photo[1])||c.photo[1]<0||c.photo[1]>24))))throw Error('Dữ liệu thẻ không hợp lệ.');
 return data;
}
function split(raw){let chunks=[];for(let i=0;i<raw.length;){let end=Math.min(i+75000,raw.length);if(end<raw.length&&/[\uD800-\uDBFF]/.test(raw[end-1]))end--;chunks.push(raw.slice(i,end));i=end}if(chunks.length!==PARTS)throw Error('Số phần dữ liệu không đúng.');return chunks}
async function read(){
 const parts=await Promise.all(Array.from({length:PARTS},(_,i)=>api.getDocFromServer(partRef(i))));
 if(parts.every(p=>!p.exists()))return null;
 if(parts.some((p,i)=>!p.exists()||p.data().index!==i||typeof p.data().payload!=='string'))throw Error('Wordlist chưa đồng bộ đủ.');
 const raw=parts.map(p=>p.data().payload).join('');
 if(await digest(raw)!==HASH)throw Error('Wordlist chưa đúng bản đã kiểm tra.');
 return check(JSON.parse(raw))
}
async function save(file,status){
 if(!isAdmin())throw Error('Chỉ quản trị viên được nhập Wordlist.');
 const raw=await file.text();
 if(await digest(raw)!==HASH)throw Error('Không đúng gói Wordlist đã kiểm tra.');
 check(JSON.parse(raw));const chunks=split(raw);
 const old=await Promise.all(chunks.map((_,i)=>api.getDocFromServer(partRef(i))));
 for(let i=0;i<old.length;i++)if(old[i].exists()&&(old[i].data().index!==i||old[i].data().payload!==chunks[i]))throw Error('Có bản khác trong kho. Không ghi đè.');
 const batch=api.writeBatch(db);let n=0;
 chunks.forEach((payload,index)=>{if(!old[index].exists()){batch.set(partRef(index),{index,payload});n++}});
 status.textContent='Đang lưu '+n+' phần vào kho bảo vệ…';
 if(n)await batch.commit();
 const result=await read();if(!result)throw Error('Chưa xác minh được dữ liệu.');return result;
}
let bundle=null,topic=-1,card=0,flipped=false,epoch=0,playing=null,load=null,grantWatch=null;
const stop=()=>{if(playing){playing.pause();playing=null}if(load){load.abort();load=null}};
const reset=()=>{stop();bundle=null;topic=-1;card=0;flipped=false;epoch++;if(grantWatch){grantWatch();grantWatch=null}};
const add=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const button=(label,fn,cls='btn light')=>{const b=add('button',cls,label);b.type='button';b.onclick=fn;return b};
const link=(label,href)=>{const a=add('a','',label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a};
const heading=()=>{const back=button('‹ '+(isStudent()?'Bài được giao':'Cambridge'),()=>{if(isStudent())route('myAssignments');else{libraryGroup='cambridge';selectedCourse='all';query='';route('library')}},'back');const h=add('div','page-heading');h.append(add('h1','',TITLE),add('p','',T+' chủ đề · '+N.toLocaleString('vi-VN')+' flashcards · Học từ vựng'));app.replaceChildren(back,h);};
async function canStudent(){
 if(!isStudent()||!await verifyMember(true))return false;
 const g=await api.getDocFromServer(grantRef(enrollment.classId));
 return g.exists()&&g.data().active===true&&g.data().level===LEVEL
}
function showBlock(msg){heading();app.append(add('div','panel notice',msg))}
async function open(){
 if(!staffAllowed()&&!isStudent())return showBlock('Hãy đăng nhập giáo viên hoặc học sinh được cấp quyền.');
 heading();const status=add('div','panel','Đang kiểm tra quyền và tải Wordlist…');app.append(status);const token=++epoch;
 try{
  if(isStudent()){const allowed=await canStudent();if(token!==epoch||current!==PAGE)return;if(!allowed)return showBlock('Giáo viên chưa mở Wordlist cho lớp của em.');}
  const result=await read();if(token!==epoch||current!==PAGE)return;
  if(!result){status.textContent='Wordlist đang chờ nhập vào kho.';if(isAdmin())importPanel(status);return}
  bundle=result;
  if(isStudent()&&!grantWatch&&typeof api.onSnapshot==='function')grantWatch=api.onSnapshot(grantRef(enrollment.classId),snap=>{if(snap.metadata.fromCache)return;if(!snap.exists()||snap.data().active!==true||snap.data().level!==LEVEL){reset();if(current===PAGE)showBlock('Giáo viên đã đóng Wordlist cho lớp của em.')}},()=>{reset();if(current===PAGE)showBlock('Không thể xác minh quyền đọc Wordlist.')});
  catalog();
 }catch(e){if(token!==epoch||current!==PAGE)return;status.textContent='Chưa thể mở Wordlist: '+(e.code==='permission-denied'?'Quyền đọc chưa được cập nhật.':e.message);if(isAdmin())importPanel(status)}
}
function importPanel(status){
 const section=add('section','panel');section.append(add('h3','','Nhập gói Wordlist đã kiểm tra'),add('p','muted','Chỉ nhập một lần vào Firebase bảo vệ. Không thay đổi học liệu cũ.'));
 const input=add('input');input.type='file';input.accept='.json,application/json';input.setAttribute('aria-label','Tệp '+TITLE+' JSON');
 const b=button('Nhập Wordlist',async()=>{if(!input.files?.[0]){status.textContent='Hãy chọn tệp Wordlist.';return}b.disabled=input.disabled=true;try{const result=await save(input.files[0],status);if(current===PAGE){bundle=result;catalog()}toast('Đã xác minh '+N+' thẻ Wordlist.')}catch(e){status.textContent='Không nhập được: '+e.message;b.disabled=input.disabled=false}},'btn yellow');
 section.append(input,b);app.append(section)
}
async function classPanel(){
 const section=add('section','panel');section.append(add('h3','','Mở Wordlist cho lớp'),add('p','muted','Chọn lớp được phân công. Mở cả bộ '+N.toLocaleString('vi-VN')+' thẻ, không thay đổi chương trình Global Success và không tạo bài kiểm tra.'));
 const list=add('div','wl-class-list');section.append(list);app.append(section);
 const classes=cloud.classes.filter(eligible).sort((a,b)=>String(a.program).localeCompare(String(b.program),'vi')||String(a.name).localeCompare(String(b.name),'vi'));
 if(!classes.length){list.textContent='Chưa có lớp đang hoạt động được phân công.';return}
 for(const c of classes){
  const row=add('div','wl-class-row');const description=add('div');description.append(add('strong','',c.name),add('p','muted mini',c.program));const togg=button('Đang kiểm tra…',()=>{});togg.disabled=true;row.append(description,togg);list.append(row);
  try{
   const snap=await api.getDocFromServer(grantRef(c.id));if(!row.isConnected)return;
   let active=snap.exists()&&snap.data().active===true;
   const refresh=()=>{togg.textContent=active?'Đang mở · Đóng':'Đang đóng · Mở';togg.className='btn '+(active?'light':'yellow');togg.disabled=false};
   refresh();togg.onclick=async()=>{if(!eligible(c))return;togg.disabled=true;try{await api.setDoc(grantRef(c.id),{active:!active,level:LEVEL});const v=await api.getDocFromServer(grantRef(c.id));active=v.exists()&&v.data().active===true;refresh();toast(active?'Đã mở Wordlist cho '+c.name:'Đã đóng Wordlist cho '+c.name)}catch(e){refresh();toast('Chưa lưu được quyền mở lớp. Kiểm tra Firebase.')}};
  }catch(e){togg.textContent='Chưa có quyền Firebase';togg.disabled=true}
 }
}
function orderPlan(){return isStudent()&&bundle?window.NMFlashOrder?.wordlist(LEVEL,HASH,bundle.topics):null}
window.addEventListener('nm-flash-sync',e=>{
 if(!bundle||current!==LEVEL+'Wordlist'||!isStudent())return;
 const p=orderPlan();if(!p||e.detail!==p.scopeId)return;
 if(topic<0&&!p.loading?.()&&app.querySelector('.wl-grid'))catalog();
 else if(topic>=0){const n=app.querySelector('.nm-order-card');if(n)n.textContent=window.NMFlashOrder.cardStatus(p,'topic:'+topic,card)}
});
function chooseTopic(i){
 if(!bundle?.topics[i])return catalog();
 const p=orderPlan(),id='topic:'+i;
 if(isStudent()&&!p?.allowed(id)){toast('Em cần hoàn thành chủ đề trước để mở chủ đề này.');return}
 topic=i;card=p?p.firstMissing(id):0;flipped=false;showCard()
}
function catalog(){
 stop();topic=-1;flipped=false;if(!bundle)return open();heading();
 if(staffAllowed())classPanel();
 const p=orderPlan();if(isStudent()&&!p)return showBlock('Chưa tải được quy tắc học theo thứ tự. Em hãy tải lại trang.');
 if(p)app.append(add('p','nm-order-summary',window.NMFlashOrder.summary(p,'chủ đề')));
 if(p?.loading?.()){
  const pending=bundle,page=current,uid=auth?.currentUser?.uid;
  p.ready().then(()=>{if(bundle===pending&&current===page&&topic<0&&auth?.currentUser?.uid===uid)catalog()});
  return;
 }
 const grid=add('div','wl-grid');bundle.topics.forEach((t,i)=>{
  const b=button('',()=>chooseTopic(i),'wl-topic');b.append(add('strong','',p?(i+1)+'. '+t.title:t.title),add('small','',t.cards.length+' thẻ →'));
  if(p){const st=p.status('topic:'+i);b.disabled=!st.allowed;b.classList.toggle('nm-order-locked',!st.allowed);b.classList.toggle('nm-order-done',st.complete);b.append(add('small','nm-order-status',window.NMFlashOrder.statusText(st)))}
  grid.append(b)
 });
 app.append(add('h2','','Chọn chủ đề'),grid)
}
function assetKey(word){const index=window.AS_FLASH_INDEX||{},lower=word.toLowerCase();return index[word]?word:index[lower]?lower:Object.keys(index).find(k=>k.toLowerCase()===lower)}
async function asset(c){const key=assetKey(c.word);return key?asGetAsset(key).catch(()=>({})):{}}
const posText=p=>{const labels={n:'danh từ',v:'động từ',adj:'tính từ',adv:'trạng từ',prep:'giới từ',pron:'đại từ',det:'từ hạn định',conj:'liên từ',num:'số từ',ord:'số thứ tự','proper n.':'danh từ riêng','n. phr.':'cụm danh từ','n.pl':'danh từ số nhiều','phr.v':'cụm động từ',expr:'cụm từ','expr.':'cụm từ',interj:'thán từ',modal:'động từ khuyết thiếu',phr:'cụm từ'};return p.replace(/ \(US\)$/,'').split(/[\/,]/).map(x=>labels[x.trim()]).filter(Boolean).join(' / ')};
const dictLink=c=>typeof c.dictionary==='string'&&c.dictionary.startsWith('https://dictionary.cambridge.org/')?c.dictionary:'https://dictionary.cambridge.org/dictionary/english/'+encodeURIComponent(c.word.toLowerCase().replace(/ /g,'-'));
async function picture(c,box,credit){
 if(c.photo&&await showPhoto(c,box))return;
 // A mother illustration cannot identify the marital relationship; leave a text-only back for wife.
 if(bundle?.topics[topic]?.title==='Family & people'&&c.word.toLowerCase()==='wife')c={...c,picture:undefined,academyPic:false,emoji:undefined};
 const image=(src,alt)=>{const img=add('img','wl-picture');img.alt=alt;img.src=src;img.onerror=()=>img.remove();box.append(img);return img};
 
 if(c.color&&/^#[0-9a-f]{3,8}$/i.test(c.color)){const b=add('span','wl-color');b.style.background=c.color;box.append(b);return}
 if(c.number!==undefined){box.append(add('span','wl-number',String(c.number)));return}
 if(c.academyPic){const a=await asset(c);if(!box.isConnected)return;const p=a.pic;if(p?.src){image(p.src,c.vi);asCredit(credit,p);return}if(p?.position){box.innerHTML=asDiagram(p.position);return}if(p?.color){const b=add('span','wl-color');b.style.background=p.color;box.append(b);return}if(p?.number!==undefined){box.append(add('span','wl-number',String(p.number)));return}}
 if(c.emoji){const code=Array.from(c.emoji).map(x=>x.codePointAt(0).toString(16).toUpperCase()).filter((x,i,a)=>x!=='FE0F'||a.includes('200D')).join('-');const img=image('https://openmoji.org/data/color/svg/'+code+'.svg',c.vi);img.onerror=()=>{if(img.isConnected)img.replaceWith(add('span','wl-emoji',c.emoji))};credit.append(link('OpenMoji · CC BY-SA 4.0','https://openmoji.org/'))}
}
function existingAudio(c,a){const key=c.word.toLowerCase();return a.audio||window.OPW1_AUDIO?.[c.word]||window.OPW1_AUDIO?.[key]||window.G9_NATIVE?.[key]||window.G8_NATIVE?.[key]||window.G7_NATIVE?.[key]||window.G6_NATIVE?.[key]}
async function openRecording(c,signal){
 const key=c.word.toLowerCase().trim();if(!/^[a-z]+(?:[ -][a-z]+)*$/.test(key)||['read','live','close','wind','bow','lead','row','tear','minute','present','record','use','bass','content','object','produce','project','desert','polish','wound','does','refuse','contract','conduct','entrance','excuse','invalid','resume','sow','subject','graduate','separate','house','address'].includes(key)||bundle?.topics[topic]?.title==='Names')return null;
 const response=await fetch('https://api.opendictionary.dev/api/v3/entries/en/'+encodeURIComponent(key),{signal,credentials:'omit',referrerPolicy:'no-referrer'});
 if(!response.ok)return null;const data=await response.json();
 const rows=(data.entries||[]).flatMap(e=>e.audio||[]);
 const valid=rows.filter(r=>/^https:\/\/upload\.wikimedia\.org\//.test(r.mp3Url||r.oggUrl||'')&&/^(CC0|CC BY(?:-SA)?\b|Public Domain)/i.test(r.license?.name||''));
 valid.sort((a,b)=>Number((b.accents||[]).includes('UK'))-Number((a.accents||[]).includes('UK')));
 const r=valid[0];return r?{src:r.mp3Url||r.oggUrl,source:r.sourceUrl,author:typeof r.author==='string'?r.author:'Wikimedia Commons',license:r.license.name,licenseUrl:r.license.url,accent:(r.accents||[]).join(', ')}:null
}
async function play(c,status,credit,b){
 stop();const controller=new AbortController();load=controller;const timer=setTimeout(()=>controller.abort(),7000);b.disabled=true;status.textContent='Đang tìm bản thu…';credit.replaceChildren();try{
  const a=AMBIGUOUS.has(c.word.toLowerCase().trim())?{}:await asset(c);let rec=c.audio&&!AMBIGUOUS.has(c.word.toLowerCase().trim())?existingAudio(c,a):null;
  if(!rec?.src)rec=await openRecording(c,controller.signal).catch(()=>null);
  if(controller.signal.aborted||!status.isConnected)return;
  if(!rec?.src){status.replaceChildren(document.createTextNode('Chưa có bản thu trong kho. '),link('Nghe trên Cambridge Dictionary',dictLink(c)));return}
  playing=new Audio(rec.src);playing.addEventListener('error',()=>{if(status.isConnected)status.replaceChildren(document.createTextNode('Chưa phát được bản thu. '),link('Nghe trên Cambridge Dictionary',dictLink(c)))});await playing.play();status.textContent='Bản thu '+(rec.accent||'người bản ngữ');asCredit(credit,rec);
 }catch(e){if(status.isConnected)status.replaceChildren(document.createTextNode('Không phát được bản thu. '),link('Nghe trên Cambridge Dictionary',dictLink(c)))}finally{clearTimeout(timer);if(b.isConnected){b.disabled=false;if(status.textContent==='Đang tìm bản thu…')status.replaceChildren(link('Nghe trên Cambridge Dictionary',dictLink(c)))}}
}
function showCard(){
 stop();heading();if(!bundle||topic<0)return catalog();const t=bundle.topics[topic],p=orderPlan(),id='topic:'+topic;
 if(isStudent()&&!p?.allowed(id))return catalog();
 if(p&&card>0){const st=p.status(id),deck=p.lookup.get(id);if(deck.keys.slice(0,card).some(k=>!st.saved.has(k))){card=p.firstMissing(id);flipped=false}}
 const c=t.cards[card],last=card===t.cards.length-1;
 const top=add('div','wl-toolbar');top.append(button('‹ Tất cả chủ đề',catalog,'back'),add('strong','',t.title),add('span','muted',(card+1)+'/'+t.cards.length));app.append(top);
 const flip=button('',()=>{if(p&&!flipped&&!p.mark(id,card)){toast('Em cần học lần lượt từng thẻ.');return}flipped=!flipped;showCard()},'wl-flip '+(flipped?'wl-back':'wl-front'));flip.setAttribute('aria-label',flipped?'Lật sang mặt tiếng Anh':'Lật sang mặt nghĩa tiếng Việt');
 const credit=add('p','wl-credit muted mini');if(flipped){const visual=add('div','wl-visual');flip.append(visual,add('strong','wl-meaning',c.vi),add('small','','Bấm để lật lại'));picture(c,visual,credit)}else{flip.append(add('strong','wl-word',c.word),add('span','wl-pos',c.pos+(posText(c.pos)?' · '+posText(c.pos):'')),add('span','wl-ipa',c.ipa),add('small','','Bấm để xem nghĩa'))}
 const brandSource=document.querySelector('.topbar .nm-logo');if(brandSource?.src){const mark=add('img','wl-brand-mark');mark.src=brandSource.src;mark.alt='NgocMinh English';mark.draggable=false;flip.append(mark)}
 const panel=add('section','wl-study');panel.append(flip,credit);if(flipped){for(const value of [c.example,c.family,c.note])if(value)panel.append(add('p','muted mini',value));}
 const foot=add('div','wl-toolbar'),status=add('p','muted mini'),audioCredit=add('p','wl-credit muted mini');const hear=button('🔊 Nghe phát âm',()=>play(c,status,audioCredit,hear),'btn yellow');
 const prev=button('← Trước',()=>move(-1)),next=button(p&&last?(topic===bundle.topics.length-1?'✓ Hoàn thành bộ từ':'Chủ đề tiếp theo →'):'Tiếp →',()=>move(1));prev.disabled=card===0;next.disabled=p?!p.seen(id,card):last;foot.append(prev,hear,next);
 if(p){const progress=add('p','nm-order-card',window.NMFlashOrder.cardStatus(p,id,card));progress.setAttribute('role','status');panel.append(progress)}
 panel.append(foot,status,audioCredit);app.append(panel);
}
async function move(delta){
 const oldBundle=bundle,oldTopic=topic,oldCard=card;
 if(isStudent()){try{if(!await canStudent()){if(current!==LEVEL+'Wordlist')return;reset();return showBlock('Giáo viên đã đóng Wordlist cho lớp của em.')}}catch(e){if(current!==LEVEL+'Wordlist')return;reset();return showBlock('Không thể xác minh quyền đọc Wordlist.')}}
 if(current!==LEVEL+'Wordlist'||!bundle||topic<0||bundle!==oldBundle||topic!==oldTopic||card!==oldCard)return;
 const p=orderPlan(),id='topic:'+topic;
 if(isStudent()&&!p?.allowed(id))return catalog();
 if(p&&delta>0){if(!p.seen(id,card))return;if(card===bundle.topics[topic].cards.length-1){if(!p.status(id).complete)return catalog();return topic+1<bundle.topics.length?chooseTopic(topic+1):catalog()}}
 card=Math.max(0,Math.min(bundle.topics[topic].cards.length-1,card+delta));flipped=false;showCard()
}
pages[PAGE]=TITLE;
const oldRender=render;render=function(){if(current===PAGE){if(bundle)return topic<0?catalog():showCard();return open()}return oldRender()};
const oldClear=clearPrivate;clearPrivate=function(){reset();return oldClear()};
const oldRoute=route;route=function(p){if(p!==PAGE)reset();return oldRoute(p)};
const oldMyAssignments=myAssignments;myAssignments=async function(){await oldMyAssignments();if(current!=='myAssignments'||!isStudent())return;try{if(await canStudent()&&current==='myAssignments'&&!app.querySelector('#wl-open-'+LEVEL)){const box=add('section','panel');box.id='wl-open-'+LEVEL;box.append(add('h3','',TITLE),add('p','muted','Flashcards được giáo viên mở cho lớp của em.'),button(TITLE,()=>route(PAGE),'btn yellow'));app.append(box)}}catch(e){}};
}
CONFIG.forEach(install);
const group=LIBRARY_GROUPS.find(g=>g.id==='cambridge');
if(group)group.subtitle='Starters · Movers · Flyers · KET · PET';
const prevGroups=courseGroups;
courseGroups=function(){
 const old=prevGroups();
 if(libraryGroup!=='cambridge'||(!old.includes('academy-level-grid')&&!old.includes('Không tìm thấy cấp độ phù hợp.')))return old;
 if(!isStaff())return old;
 const q=libraryText(query.trim());
 const cards=CONFIG.filter(c=>!q||libraryText(c.title+' '+(c.level==='ket'?'A2 Key':'B1 Preliminary')+' Học từ vựng flashcards').includes(q)).map(c=>asFolderCard('data-advanced-wordlist',c.level,c.title,(c.level==='ket'?'A2 Key':'B1 Preliminary')+' · '+c.t+' chủ đề · '+c.n.toLocaleString('vi-VN')+' thẻ','worksheet')).join('');
 if(!cards)return old;
 return old.includes('academy-level-grid')?old.replace(/<\/div>\s*$/,cards+'</div>'):'<div class="as-folder-grid academy-level-grid">'+cards+'</div>';
};
window.addEventListener('click',e=>{const b=e.target.closest('[data-advanced-wordlist]');if(!b||!CONFIG.some(c=>c.level===b.dataset.advancedWordlist))return;e.preventDefault();e.stopImmediatePropagation();route(b.dataset.advancedWordlist+'Wordlist')},true);
})();
