/* Private digital templates. Existing assignments/results are never modified. */
(function(){
'use strict';
const personal=typeof PROTECTED_BUILD!=='undefined';
const catsAD=personal?['grade2','grade3','grade4','grade5']:['starters','movers','flyers'];
const baseRefresh=refreshStaff,baseAccount=account,baseRole=checkRole;
const cache=new Map(),originals=new Map();
let session='',errors=[];
const wire=x=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
async function digest(x){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(wire(x))))].map(v=>v.toString(16).padStart(2,'0')).join('');}
function catOf(e){
 if(personal)return 'grade'+(Number(e.book)+1);
 if(e.book===1)return 'starters';if(e.book===3)return 'movers';if(e.book===4)return 'flyers';
 if(e.book===2){if(e.id==='as2-mid-test')return 'starters';if(e.id==='as2-end-test')return 'movers';const m=String(e.id).match(/^as2-(\d+)-/);return m?(+m[1]<=5?'starters':'movers'):null;}return null;
}
function scope(){
 return isAdmin()?catsAD:catsAD.filter(cat=>cloud.classes.some(c=>c.active&&!c.archived&&canManage(c.id)&&catForProgram(c.program)===cat));
}
function originalGroups(w){return w.stations.flatMap((s,si)=>!(s.as2||s.as3||s.as4)&&Array.isArray(s.activities)&&s.activities.length?s.activities.map(a=>({si,start:a.start,count:a.count})): [{si,start:0,count:s.questions.length}]);}
const validImage=x=>typeof x==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x);
function validate(e){
 if(!e||!/^([a-z0-9-]{1,80})$/.test(e.id)||![1,2,3,4].includes(e.book)||!catOf(e)||!Array.isArray(e.groups)||!e.groups.length)return false;
 const pictures=d=>[d.reference,...(d.referenceCards||[]).map(x=>x.image),...d.items.flatMap(x=>[x.image,...Object.values(x.optionImages||{})]),d.example?.image,...Object.values(d.example?.optionImages||{})].filter(Boolean);
 return e.groups.every(g=>Number.isInteger(g.si)&&Number.isInteger(g.start)&&Number.isInteger(g.count)&&/^[0-9a-f]{64}$/.test(g.sourceSignature)&&Array.isArray(g.questions)&&g.digital&&typeof g.digital.instruction==='string'&&Array.isArray(g.digital.items)&&g.digital.items.length===g.questions.length&&g.questions.every(q=>q&&typeof q.q==='string'&&typeof q.a==='string'&&(!q.o||Array.isArray(q.o)&&q.o.includes(q.a)||q.parts))&&pictures(g.digital).every(validImage))&&new TextEncoder().encode(JSON.stringify(e)).length<595000;
}
async function convert(w,e){
 if(!validate(e)||w.id!==e.id||w.cat!==catOf(e))throw Error('Sai mẫu hoặc chương trình');
 if(w.academyDigitalVersion===1)return w;
 const og=originalGroups(w);
 if(og.length!==e.groups.length)throw Error('Số Activity không khớp');
 for(let i=0;i<og.length;i++){const a=og[i],g=e.groups[i];if(a.si!==g.si||a.start!==g.start||a.count!==g.count||await digest(w.stations[a.si].questions.slice(a.start,a.start+a.count))!==g.sourceSignature)throw Error('Nguồn đã thay đổi: '+e.id);}
 const out=JSON.parse(JSON.stringify(w));
 out._art={};out.academyDigitalVersion=1;
 for(let si=0;si<out.stations.length;si++){
  const s=out.stations[si],groups=e.groups.filter(g=>g.si===si);
  if(!(s.as2||s.as3||s.as4)&&Array.isArray(s.activities)&&s.activities.length){
   let pos=0;s.activities=s.activities.map((a,i)=>{const g=groups[i],r={...a,start:pos,count:g.questions.length,digital:g.digital};pos+=g.questions.length;return r;});
   s.questions=groups.flatMap(g=>g.questions);
  }else {s.questions=groups[0].questions;s.digital=groups[0].digital;}
  delete s.as2Image;delete s.as3Image;delete s.as4Image;
 }
 if(new TextEncoder().encode(JSON.stringify(out)).length>640000)throw Error('Bài số hóa quá lớn');
 return out;
}
function restore(){if(originals.size)worksheets=worksheets.map(w=>originals.get(w.cat+'/'+w.id)||w);originals.clear();}
async function apply(cat){
 if(!isStaff())return;const who=cloud.user?.uid,rows=cache.get(cat)||[];
 for(const e of rows){if(cloud.user?.uid!==who||!isStaff())return;const i=worksheets.findIndex(w=>w.cat===cat&&w.id===e.id);if(i<0)continue;const old=worksheets[i];if(old.academyDigitalVersion===1)continue;
  try{const w=await convert(old,e);if(cloud.user?.uid!==who||!isStaff())return;const current=worksheets.findIndex(x=>x.cat===cat&&x.id===e.id&&x===old);if(current>=0){originals.set(cat+'/'+e.id,old);worksheets[current]=w;}}catch(err){errors.push(e.id+': '+err.message);console.warn('Academy digital:', e.id,err.message);}
 }
}
async function loadCat(cat,force=false){
 if(!isStaff()||!scope().includes(cat))return;
 const uid=cloud.user.uid;
 if(!cache.has(cat)||force){
  if(!isAdmin()){const c=cloud.classes.find(c=>c.active&&!c.archived&&canManage(c.id)&&catForProgram(c.program)===cat);if(!c)return;await api.setDoc(api.doc(db,'academyDigitalAccess',uid,'programs',cat),{cid:c.id});}
  const snap=await api.getDocsFromServer(api.collection(db,'academyDigital',cat,'items'));
  if(!isStaff()||cloud.user?.uid!==uid)return;
  const rows=snap.docs.map(d=>{try{return JSON.parse(d.data().payload);}catch(_){return null;}}).filter(e=>validate(e)&&catOf(e)===cat);
  cache.set(cat,rows);
 }
 await apply(cat);
}
checkRole=async function(u){restore();cache.clear();session='';errors=[];return baseRole(u);};
refreshStaff=async function(){await baseRefresh();if(!isStaff())return;if(session!==cloud.user.uid){cache.clear();session=cloud.user.uid;}await Promise.all(scope().map(cat=>loadCat(cat).catch(e=>console.warn('Kho số hóa chưa tải:',cat,e.code||e.message))));};
if(personal&&typeof ensureProgram==='function'){const base=ensureProgram;ensureProgram=async function(cat){await base(cat);if(isStaff()&&catsAD.includes(cat))await loadCat(cat).catch(e=>console.warn('Kho số hóa chưa tải:',cat,e.code||e.message));};}
function panel(){
 if(!isAdmin()||app.querySelector('#adFile'))return;
 app.insertAdjacentHTML('beforeend','<section class="panel"><h3>Đồng bộ Academy Stars – Bài đã số hóa</h3><p>Gói riêng đã kiểm tra. Chỉ cập nhật mẫu bài mới, không thay đổi bài đang giao hoặc điểm đã nộp.</p><label class="field">Tệp JSON riêng<input id="adFile" type="file" accept=".json,application/json"></label><button type="button" class="btn yellow" id="adImport" disabled>Đồng bộ bài số hóa</button><p id="adStatus" role="status">Đang có '+[...cache.values()].reduce((n,a)=>n+a.length,0)+' mẫu trong kho số hóa.</p></section>');
 const f=app.querySelector('#adFile'),b=app.querySelector('#adImport'),status=app.querySelector('#adStatus');
 f.onchange=()=>{b.disabled=!f.files?.length;status.textContent=f.files?.length?'Sẵn sàng kiểm tra.':'';};
 b.onclick=async()=>{if(!isAdmin()||!f.files?.[0])return;b.disabled=f.disabled=true;try{
  const p=JSON.parse(await f.files[0].text());if(p.format!=='academy-digitized-v1'||!Array.isArray(p.entries)||!p.entries.length||p.entries.length>248||!p.entries.every(validate)||new Set(p.entries.map(e=>e.id)).size!==p.entries.length)throw Error('Gói bài không hợp lệ.');
  for(const cat of new Set(p.entries.map(catOf)))if(personal)await ensureProgram(cat);
  // Fail closed before writing any entry if originals don't match.
  for(const e of p.entries){const w=worksheets.find(w=>w.cat===catOf(e)&&w.id===e.id);if(!w)throw Error('Không tìm thấy bài gốc: '+e.id);await convert(originals.get(w.cat+'/'+w.id)||w,e);}
  const checked=[];for(const e of p.entries){const ref=api.doc(db,'academyDigital',catOf(e),'items',e.id),payload=JSON.stringify(e),before=await api.getDocFromServer(ref);if(before.exists()&&before.data().payload!==payload)throw Error('Đã có bản số hóa khác: '+e.id);checked.push({ref,payload,exists:before.exists()});}
  for(const item of checked){if(!isAdmin())throw Error('Quyền quản trị hết hiệu lực');if(!item.exists)await api.setDoc(item.ref,{payload:item.payload,version:1});}
  for(const item of checked){const d=await api.getDocFromServer(item.ref);if(!d.exists()||d.data().payload!==item.payload)throw Error('Chưa xác nhận đủ dữ liệu.');}
  for(const cat of new Set(p.entries.map(catOf)))await loadCat(cat,true);
  const n=p.entries.filter(e=>worksheets.some(w=>w.id===e.id&&w.cat===catOf(e)&&w.academyDigitalVersion===1)).length;
  status.textContent='Đã xác nhận kho '+checked.length+' mẫu; giao diện đã nhận '+n+'/'+checked.length+' mẫu.'+(n!==checked.length?' Vui lòng báo quản trị viên.':'');toast(status.textContent);
 }catch(err){console.error(err);status.textContent='Chưa đồng bộ: '+(err.message||'Kiểm tra lại quyền và kết nối.');}finally{b.disabled=f.disabled=false;}};
}
account=function(){baseAccount();panel();};
})();
