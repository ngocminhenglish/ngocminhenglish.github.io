/* Additive teacher-created worksheets. No existing worksheet, assignment or result is migrated. */
(function(global){
"use strict";
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const searchKey=x=>norm(x).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");
const norm=x=>String(x??"").normalize("NFC").trim().replace(/\s+/g," ").toLocaleLowerCase("en");
const validTypes=["mc","tf","fill","manual"];
const maxSize=v=>new TextEncoder().encode(JSON.stringify(v)).length;
const keyList=s=>String(s??"").split("\n").map(x=>x.trim()).filter(Boolean);
const totals=(questions,answers,marks={})=>questions.map((q,i)=>{
 const given=String(answers[i]??"");
 const expected=keyList(q.key);
 const manual=q.type==="manual";
 const mark=manual?(Object.prototype.hasOwnProperty.call(marks,i)&&Number.isFinite(marks[i])?Math.min(1,Math.max(0,marks[i])):null):expected.some(x=>norm(x)===norm(given))?1:0;
 return {given,expected,manual,mark};
});
function applyNumberedKey(w){
 const items=[...w.keyText.matchAll(/(?:^|[;\s])(?:Câu[ \t]*)?(\d{1,3})[ \t]*[.):=–-][ \t]*(?!\d[0-9]*[.):=–-])([^\n;]+?)(?=\s+(?:Câu[ \t]*)?\d{1,3}[ \t]*[.):=–-]|[\n;]|$)/gi)];
 const updates=new Map(),seen=new Set();
 for(const m of items){
  const i=+m[1]-1,q=w.questions[i];if(!q)continue;
  if(seen.has(i)){updates.delete(i);continue}
  seen.add(i);let val=m[2].trim();
  if(q.type==="mc"&&/^[A-H]$/i.test(val))val=q.options[val.toUpperCase().charCodeAt(0)-65]||"";
  if(q.type==="tf"&&/^(T|F|đúng|sai)$/i.test(val))val=/^(T|đúng)$/i.test(val)?"True":"False";
  if(!val||(["mc","tf"].includes(q.type)&&!q.options.some(x=>norm(x)===norm(val))))continue;
  updates.set(i,val);
 }
 return [...updates];
}
function parseSubmission(answer,questions){
 let a;
 try{a=JSON.parse(answer)}catch{return null}
 return Array.isArray(a)&&a.length===questions.length&&a.every((v,i)=>typeof v==="string"&&v.trim().length>0&&v.length<=4000&&(!["mc","tf"].includes(questions[i].type)||questions[i].options.some(x=>x.trim()===v)))?a:null;
}
function validate(w){
 if(!w.title.trim()||w.title.length>160||w.unit.length>160||w.prompt.length>50000||w.keyText.length>50000||!w.questions.length||w.questions.length>120)throw Error("Nhập tên và 1–120 câu hỏi. Nội dung đề/đáp án tối đa 50.000 ký tự.");
 for(const [i,q] of w.questions.entries()){
 if(!validTypes.includes(q.type)||!q.text.trim()||q.text.length>4000||q.key.length>4000)throw Error("Kiểm tra nội dung câu "+(i+1)+".");
 if(q.type!=="manual"&&!keyList(q.key).length)throw Error("Câu "+(i+1)+" chưa có đáp án.");
 if(["mc","tf"].includes(q.type)){
 const o=q.options;if(o.length<2||o.length>8||o.some(x=>!x.trim()||x.length>500)||new Set(o.map(norm)).size!==o.length||!keyList(q.key).every(k=>o.some(x=>norm(x)===norm(k))))throw Error("Câu "+(i+1)+": đáp án phải trùng với một lựa chọn.");
 }
 }
 validateAudio(w);
 if(maxSize(w)>500000)throw Error("Phiếu quá lớn. Hãy chia nhỏ.");
}
const AUDIO_MAX=5*1024*1024,AUDIO_CHUNK=384*1024,AUDIO_COUNT=6;
const audioTypes={mp3:"audio/mpeg",wav:"audio/wav",m4a:"audio/mp4"};
const audioMime=name=>audioTypes[String(name).split(".").pop().toLowerCase()]||"";
const audioItems=w=>Array.isArray(w.audio)?w.audio:[];
function validateAudio(w){
 const files=audioItems(w);
 if(files.length>AUDIO_COUNT||files.reduce((n,f)=>n+f.size,0)>AUDIO_MAX)throw Error("Tối đa 6 file, tổng dung lượng 5 MB mỗi phiếu.");
 if(files.some(f=>!Number.isInteger(f.start)||f.start<1||f.start>w.questions.length||!Number.isInteger(f.size)||f.size<1||f.size>AUDIO_MAX||!audioMime(f.name)||audioMime(f.name)!==f.mime||!(/^[a-f0-9]{32}$/).test(f.id)||f.parts!==Math.ceil(f.size/AUDIO_CHUNK)))throw Error("Kiểm tra vị trí câu và định dạng file nghe.");
}
const publicPart=w=>({title:w.title,unit:w.unit,prompt:w.prompt,questions:w.questions.map(({type,text,options})=>({type,text,options})),...(audioItems(w).length?{audio:audioItems(w).map(({id,name,mime,start,size,parts})=>({id,name,mime,start,size,parts}))}:{})});
async function fileText(file){
 if(!file||file.size>8*1024*1024)throw Error("Chọn file tối đa 8 MB.");
 let name=file.name.toLowerCase(),s="";
 if(name.endsWith(".txt"))s=await file.text();
 else if(name.endsWith(".docx")){
 const b=await file.arrayBuffer(),d=new DataView(b);let end=-1;
 for(let i=b.byteLength-22;i>=Math.max(0,b.byteLength-65557);i--)if(d.getUint32(i,true)===0x06054b50){end=i;break}
 if(end<0)throw Error("Tệp Word không hợp lệ.");
 let at=d.getUint32(end+16,true),count=d.getUint16(end+10,true),xml;
 for(let n=0;n<count;n++){
 if(d.getUint32(at,true)!==0x02014b50)throw Error("Không đọc được DOCX.");
 const method=d.getUint16(at+10,true),size=d.getUint32(at+20,true),raw=d.getUint32(at+24,true),nl=d.getUint16(at+28,true),xl=d.getUint16(at+30,true),cl=d.getUint16(at+32,true),offset=d.getUint32(at+42,true);
 const part=new TextDecoder().decode(b.slice(at+46,at+46+nl));at+=46+nl+xl+cl;
 if(part!=="word/document.xml")continue;
 if(raw>15000000)throw Error("Word quá lớn.");
 const start=offset+30+d.getUint16(offset+26,true)+d.getUint16(offset+28,true),bytes=b.slice(start,start+size);
 if(method===0)xml=new TextDecoder().decode(bytes);
 else if(method===8)xml=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
 else throw Error("Kiểu nén Word chưa hỗ trợ.");
 break;
 }
 if(!xml)throw Error("Không tìm thấy văn bản Word.");
 const dom=new DOMParser().parseFromString(xml,"application/xml");
 if(dom.querySelector("parsererror"))throw Error("XML Word bị lỗi.");
 s=Array.from(dom.getElementsByTagNameNS("*","p")).map(p=>Array.from(p.getElementsByTagNameNS("*","t")).map(t=>t.textContent).join("")).join("\n");
 }else if(name.endsWith(".pdf")){
 // PDF.js reads the selected local file in-browser; no worksheet is sent to a conversion server.
 const pdfjs=await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs");
 pdfjs.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
 const doc=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;
 try{if(doc.numPages>80)throw Error("Tệp PDF tối đa 80 trang.");let pages=[];for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i),c=await p.getTextContent();pages.push(c.items.map(x=>(x.str||"")+(x.hasEOL?"\n":" ")).join(""));}s=pages.join("\n\n");}finally{await doc.destroy()}
 }else throw Error("Chỉ hỗ trợ DOCX, PDF và TXT.");
 s=s.trim();if(!s)throw Error("Không có văn bản đọc được. PDF scan cần OCR trước.");
 if(s.length>50000)throw Error("Văn bản quá dài. Chia thành các phiếu nhỏ hơn.");
 return s;
}
function install(A){
 if(document.getElementById("twv1-dialog"))return;
 const style=document.createElement("style");style.textContent=`
 #twv1-dialog{border:1px solid #d9cdb2;border-radius:18px;width:min(960px,95vw);max-height:92vh;color:#30291f;background:#fffefa;padding:0;box-shadow:0 18px 70px #0003;overflow:auto;font:inherit}#twv1-dialog::backdrop{background:#23252180}
 #twv1-dialog .tw-head{position:sticky;top:0;background:#fffefa;border-bottom:1px solid #e9e2d2;z-index:2;padding:13px 20px;display:flex;gap:10px;align-items:center;justify-content:space-between}#twv1-dialog .tw-body{padding:18px 20px 30px}#twv1-dialog h2,#twv1-dialog h3{margin:8px 0 13px}#twv1-dialog label{display:block;font-weight:650;margin:10px 0}#twv1-dialog textarea,#twv1-dialog input:not([type=checkbox]):not([type=radio]),#twv1-dialog select{box-sizing:border-box;width:100%;padding:10px;border:1px solid #bdbba9;border-radius:8px;background:white;font:inherit;color:inherit;margin-top:6px}#twv1-dialog textarea{resize:vertical;min-height:72px}
 #twv1-dialog button,.twv1-open{cursor:pointer;font:inherit;font-weight:700;border:1px solid #d5c9ae;background:#fffbed;color:#433a25;border-radius:9px;padding:9px 13px}#twv1-dialog button.tw-danger{background:#fff0ee;border-color:#d6a29d;color:#922b24}.twv1-folder{font:inherit;cursor:pointer;text-align:left;border:1px solid #d5c9ae;border-radius:14px;background:#fffbea;color:inherit;padding:18px;display:flex;align-items:center;gap:12px;min-height:90px;margin:10px 0}.twv1-folder strong{display:block}.twv1-folder small{display:block;margin-top:5px}.twv1-folder .tw-folder-icon{font-size:32px}#twv1-dialog button.tw-primary{background:#ffdc5c;border-color:#d8ad24}#twv1-dialog button:disabled{opacity:.5;cursor:not-allowed}#twv1-dialog .tw-row{display:flex;gap:9px;flex-wrap:wrap;align-items:center;margin:10px 0}#twv1-dialog .tw-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}#twv1-dialog .tw-card{background:white;border:1px solid #e4ddcb;border-radius:12px;margin:12px 0;padding:13px}#twv1-dialog .tw-muted{color:#605949;font-size:.92em}#twv1-dialog .tw-status{padding:7px 20px;color:#754b13;min-height:24px;border-bottom:1px solid #eee}#twv1-dialog pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}#twv1-dialog .tw-option{font-weight:450;padding:7px;border:1px solid #e9e1d2;border-radius:8px}#twv1-dialog .tw-option input{margin-right:9px}#twv1-dialog .tw-student{user-select:none;-webkit-user-select:none}#twv1-dialog .tw-student input,#twv1-dialog .tw-student textarea{user-select:text;-webkit-user-select:text}
 `;document.head.append(style);
 const dialog=document.createElement("dialog");dialog.id="twv1-dialog";dialog.innerHTML='<div class="tw-head"><div class="tw-row"><button type="button" data-tw-back>‹ Quay lại</button><strong>Phiếu bài tập do giáo viên tạo</strong></div><button type="button" data-tw-close>Đóng</button></div><div class="tw-status" role="status"></div><div class="tw-body"></div>';document.body.append(dialog);
 const body=dialog.querySelector(".tw-body"),status=dialog.querySelector(".tw-status");
 let mode="",context=null,view="",session=null,editor=null,epoch=0,stack=[],busy=false;
 const fs=()=>A.services(),ref=(...p)=>{const {F,db}=fs();return F.doc(db,A.root,...p)},col=(...p)=>{const {F,db}=fs();return F.collection(db,A.root,...p)};
 const stamp=()=>fs().F.serverTimestamp();
 const get=async(...p)=>{const s=await fs().F.getDocFromServer(ref(...p));return s.exists()?{id:s.id,...s.data()}:null};
 const rows=async(...p)=>(await fs().F.getDocsFromServer(col(...p))).docs.map(d=>({id:d.id,...d.data()}));
 const fresh=()=>global.crypto.randomUUID().replace(/-/g,"");
 const statusText=s=>status.textContent=s||"";
 const objectUrls=new Set(), localFiles=new Map(), audioPermission=new Map();
 const revokeAudio=()=>{body.querySelectorAll("audio").forEach(a=>{a.pause();a.removeAttribute("src");a.load()});for(const url of objectUrls)URL.revokeObjectURL(url);objectUrls.clear()};
 const audioRef=(cid,kind,id,f,i)=>ref(cid,kind,id,"listeningChunksV1",f.id+"_"+i);
 const loadAudio=async(f,origin)=>{
   if(localFiles.has(f.id))return localFiles.get(f.id);
   if(!origin?.id)throw Error("Không tìm thấy nguồn file nghe.");
   const data=await Promise.all(Array.from({length:f.parts},(_,i)=>get(origin.cid,origin.kind,origin.id,"listeningChunksV1",f.id+"_"+i)));
   if(data.some((d,i)=>!d||d.audioId!==f.id||d.part!==i||!d.bytes?.toUint8Array))throw Error("File nghe thiếu dữ liệu. Hãy liên hệ giáo viên.");
   const blob=new Blob(data.map(d=>d.bytes.toUint8Array()),{type:f.mime});
   if(blob.size!==f.size)throw Error("File nghe không đầy đủ.");
   return blob;
 };
 const mediaOrigin=(w,kind="teacherWorksheetsV1")=>w.audioOrigin||{cid:w.cid||context.cid,kind,id:w.id};
 const playable=async(blob)=>{
   const url=URL.createObjectURL(blob),a=new Audio();
   try{await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("Không đọc được file nghe. Hãy thử MP3.")),10000);a.onloadedmetadata=()=>{clearTimeout(timer);resolve()};a.onerror=()=>{clearTimeout(timer);reject(Error("File không phát được. Hãy chọn MP3, WAV hoặc M4A hợp lệ."))};a.preload="metadata";a.src=url;});}
   finally{a.removeAttribute("src");a.load();URL.revokeObjectURL(url)}
 };
 const putAudio=async(batch,w,cid,kind,id)=>{
   const {F}=fs(),out=[];
   for(const f of audioItems(w)){
     const blob=await loadAudio(f,mediaOrigin(w));
     if(!guard())throw Error("Phiên đăng nhập đã thay đổi.");
     const meta={id:fresh(),name:f.name,mime:f.mime,start:f.start,size:f.size,parts:f.parts};
     for(let i=0;i<meta.parts;i++){
       const bytes=F.Bytes.fromUint8Array(new Uint8Array(await blob.slice(i*AUDIO_CHUNK,(i+1)*AUDIO_CHUNK).arrayBuffer()));
       batch.set(audioRef(cid,kind,id,meta,i),{audioId:meta.id,part:i,bytes});
     }
     out.push(meta);
   }
   return out;
 };
 const audioMarkup=(f,editorMode=false)=>'<div class="tw-card tw-audio" data-tw-audio="'+esc(f.id)+'"><strong>🎧 '+esc(f.name)+'</strong><p class="tw-muted">'+(editorMode?"Gắn trước câu "+f.start:"Bài nghe từ câu "+f.start)+' · '+(f.size/1048576).toFixed(2)+' MB</p><button type="button" data-tw-play>Nghe / tải audio</button><audio controls controlsList="nodownload noremoteplayback" disableRemotePlayback preload="none" hidden style="width:100%;margin-top:7px"></audio><p role="status" class="tw-audio-status"></p></div>';
 function bindAudio(w,origin){
   body.querySelectorAll("[data-tw-audio]").forEach(box=>{
    const f=audioItems(w).find(a=>a.id===box.dataset.twAudio);
    const button=box.querySelector("[data-tw-play]"),a=box.querySelector("audio"),msg=box.querySelector(".tw-audio-status");
    if(!f)return;button.onclick=async()=>{
      if(!guard()||button.disabled)return;
      button.disabled=true;msg.textContent="Đang tải bài nghe…";
      try{const blob=await loadAudio(f,origin);if(!guard()||!box.isConnected)return;
       const url=URL.createObjectURL(blob);objectUrls.add(url);a.src=url;a.hidden=false;msg.textContent="";button.hidden=true;body.querySelectorAll("audio").forEach(other=>{if(other!==a)other.pause()});
       a.onerror=()=>{msg.textContent="Không phát được. Hãy tải lại audio.";button.hidden=false;button.disabled=false};
       await a.play().catch(()=>{msg.textContent="Bấm nút Play để nghe."});
      }catch(e){if(box.isConnected){msg.textContent="Chưa tải được bài nghe. Thử lại hoặc báo giáo viên.";button.disabled=false}}
    };
   });
 }
 function audioEditor(w){
   return '<section class="tw-card"><h3>🎧 Listening Audio</h3><p class="tw-muted">MP3, WAV, M4A · tối đa 6 file, tổng 5 MB mỗi phiếu. Chọn câu bắt đầu của từng phần nghe.</p><label>Thêm file nghe<input id="tw-audio-file" type="file" multiple accept=".mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/mp4"></label>'+audioItems(w).map((f,i)=>audioMarkup(f,true)+'<div class="tw-row"><label>Phát trước câu số <input type="number" min="1" max="'+w.questions.length+'" value="'+f.start+'" data-tw-audio-start="'+i+'"></label><button type="button" data-tw-audio-remove="'+i+'">Xóa file</button></div>').join("")+'</section>';
 }
 function bindAudioEditor(w){
   bindAudio(w,mediaOrigin(w));
   const input=body.querySelector("#tw-audio-file"),section=input.closest("section");
   input.disabled=true;
   const checkKey=context.uid+":"+w.cid;
   const allowed=audioPermission.get(checkKey);
   const enable=()=>{if(input.isConnected&&guard()&&editor===w)input.disabled=false};
   if(allowed)enable();
   else{const note=document.createElement("p");note.textContent="Đang kiểm tra quyền lưu file nghe…";note.className="tw-muted";section.append(note);
     get(w.cid,"teacherWorksheetsV1","audio-permission-check","listeningChunksV1","probe")
       .then(()=>{audioPermission.set(checkKey,true);note.remove();enable()})
       .catch(()=>{if(note.isConnected)note.textContent="Chưa bật quyền lưu file nghe. Quản trị viên cần cập nhật Firebase Rules."});
   }

   body.querySelector("#tw-audio-file").onchange=e=>op(async()=>{
     const files=[...e.target.files],old=audioItems(w);e.target.value="";
     if(old.length+files.length>AUDIO_COUNT||old.reduce((n,f)=>n+f.size,0)+files.reduce((n,f)=>n+f.size,0)>AUDIO_MAX)throw Error("Tối đa 6 file, tổng 5 MB. Nén file sang MP3 hoặc chia phiếu.");
     const added=[];
     for(const file of files){const name=file.name.trim().slice(-180),mime=audioMime(name);if(!mime||!file.size)throw Error("Chỉ hỗ trợ MP3, WAV, M4A.");
       const blob=new Blob([file],{type:mime});await playable(blob);if(!guard()||editor!==w)return;
       const f={id:fresh(),name,mime,start:1,size:file.size,parts:Math.ceil(file.size/AUDIO_CHUNK)};
       added.push([f,blob]);
     }
     for(const [f,blob] of added)localFiles.set(f.id,blob);
     w.audio=[...old,...added.map(x=>x[0])];renderEditor();statusText("Đã thêm file nghe. Bấm Nghe để kiểm tra rồi lưu phiếu.");
   });
   body.querySelectorAll("[data-tw-audio-start]").forEach(el=>el.onchange=()=>{audioItems(w)[+el.dataset.twAudioStart].start=Number(el.value)});
   body.querySelectorAll("[data-tw-audio-remove]").forEach(b=>b.onclick=()=>{const old=audioItems(w)[+b.dataset.twAudioRemove];localFiles.delete(old.id);w.audio=audioItems(w).filter(f=>f!==old);renderEditor()});
 }

 const fail=e=>{console.warn("Teacher worksheet",e?.code||e?.name);statusText(e?.code==="permission-denied"?"Chưa được cấp quyền phiếu mới. Quản trị viên cần bổ sung Rules Firebase đúng website. Phiếu cũ không bị ảnh hưởng.":e?.message||"Chưa thực hiện được.")};
 const guard=()=>dialog.open&&!!context&&A.identity()===context.uid&&((mode==="staff")===!!A.staff());
 const same=(ticket)=>guard()&&ticket===epoch;
 const set=(name,markup)=>{if(!guard())return;view=name;revokeAudio();body.innerHTML=markup;if(name!=="editor")dialog.scrollTop=0;statusText("");dialog.querySelector("[data-tw-back]").disabled=!stack.length};
 const on=(sel,fn)=>body.querySelector(sel)?.addEventListener("click",fn);
 const nav=async(fn,back=true)=>{if(!guard())return;if(back&&view)stack.push(view);let token=++epoch;statusText("Đang tải…");try{await fn(token)}catch(e){if(same(token))fail(e)}};
 const op=async(fn)=>{if(busy||!guard())return;const owner=context;busy=true;const locked=view==="editor"?[...body.querySelectorAll("input,textarea,select,button")].filter(el=>!el.disabled):[];locked.forEach(el=>el.disabled=true);try{await fn()}catch(e){if(guard()&&owner===context)fail(e)}finally{if(owner===context){busy=false;locked.forEach(el=>{if(el.isConnected)el.disabled=false})}}};
 const activeClasses=()=>A.classes().filter(c=>c.active&&!c.archived);
 const groupsOf=program=>activeClasses().filter(c=>c.program===program);
 const classOptions=(list,selected)=>list.map(c=>'<option value="'+esc(c.id)+'" '+(c.id===selected?'selected':'')+'>'+esc(c.name)+'</option>').join("");
 const newQ=()=>({type:"mc",text:"",options:["","","",""],key:""});
 const buttons='<div class="tw-row"><button type="button" data-tw-home>Danh sách phiếu</button><button type="button" data-tw-edit-new class="tw-primary">＋ Tạo phiếu mới</button><button type="button" data-tw-assigned>Bài đã giao / Kết quả</button></div>';
 function bindStaffNav(){on("[data-tw-home]",()=>nav(staffLibrary,false));on("[data-tw-edit-new]",()=>{editor={id:"",cid:context.cid,program:context.program,title:"",unit:"",prompt:"",keyText:"",questions:[newQ()]};nav(async()=>renderEditor(),true)});on("[data-tw-assigned]",()=>nav(staffAssigned));}
 async function staffLibrary(t){
 if(A.prepare)await A.prepare();if(!same(t))return;
 const cs=activeClasses(),requested=context.program;
 const pref=cs.find(x=>x.id===context.cid&&(!requested||x.program===requested))||cs.find(c=>!requested||c.program===requested);
 if(!pref){set("library",'<h2>Worksheet do giáo viên tạo</h2><p>Chưa có nhóm lớp đang hoạt động trong chương trình này. Tạo nhóm lớp trước khi tạo phiếu.</p>');return}
 context.cid=pref.id;context.program=pref.program;
 const list=groupsOf(context.program);
 const all=(await Promise.all(list.map(async c=>(await rows(c.id,"teacherWorksheetsV1")).map(w=>({...w,cid:c.id,className:c.name}))))).flat();
 if(!same(t))return;const legacy=A.legacy?await A.legacy(context.program):[];
 if(!same(t))return;
 const active=w=>!w.archived&&!w.deleted;
 const archived=w=>w.archived&&!w.deleted;
 const trash=w=>!!w.deleted;
 const tab=context.folderTab||"active",filter=tab==="trash"?trash:tab==="archive"?archived:active;
 const shown=all.filter(filter),oldShown=legacy.filter(filter);
 const actions=tab==="active"?["Xem trước","Sửa","Nhân bản","Giao bài","Lưu trữ","Xóa worksheet"]:["Khôi phục"];
 const cards=shown.map(w=>'<article class="tw-card" data-tw-text="'+esc(searchKey(w.title+" "+(w.unit||"")))+'"><strong>'+esc(w.title)+'</strong><p class="tw-muted">'+esc(w.unit||"Không theo Unit")+' · '+w.questions.length+' câu · '+esc(w.className)+'</p><div class="tw-row">'+actions.map((x,i)=>'<button type="button" '+(x==="Xóa worksheet"?'class="tw-danger" ':'')+'data-tw-library="'+(tab==="active"?i:6)+'" data-cid="'+esc(w.cid)+'" data-wid="'+esc(w.id)+'">'+x+'</button>').join("")+'</div></article>').join("");
 const legacyCards=oldShown.map((w,i)=>'<article class="tw-card" data-tw-text="'+esc(searchKey(w.title+" "+(w.unit||"")))+'"><strong>'+esc(w.title)+'</strong><pre>'+esc(w.prompt)+'</pre><div class="tw-row">'+(tab==="active"?'<button data-tw-legacy="'+i+'">Tạo bản nâng cấp</button>'+(A.legacyState?'<button class="tw-danger" data-tw-old-state="'+i+'">Xóa worksheet</button>':''):(A.legacyState?'<button data-tw-old-state="'+i+'">Khôi phục</button>':''))+'</div></article>').join("");
 set("library",'<h2>📁 Worksheet do giáo viên tạo</h2><p class="tw-muted">'+esc(A.programLabel?.(context.program)||context.program)+'</p><label>'+(context.fixedProgram?"Nhóm lớp":"Chương trình / lớp")+'<select id="tw-class">'+classOptions(context.fixedProgram?list:cs,context.cid)+'</select></label>'+buttons+'<div class="tw-row" aria-label="Thư mục"><button data-tw-tab="active" '+(tab==="active"?'class="tw-primary"':'')+'>Đang sử dụng ('+all.filter(active).length+' + '+legacy.filter(active).length+')</button><button data-tw-tab="archive" '+(tab==="archive"?'class="tw-primary"':'')+'>Lưu trữ</button><button data-tw-tab="trash" '+(tab==="trash"?'class="tw-primary"':'')+'>Thùng rác</button></div>'+(tab==="trash"?'<p class="tw-muted">Phiếu đã xóa không còn trong thư viện để giao bài. Có thể khôi phục tại đây. Bài đã giao và điểm cũ không thay đổi.</p>':'')+'<label>Tìm phiếu<input id="tw-search" placeholder="Tên phiếu hoặc Unit"></label><div id="tw-list">'+(!shown.length&&!oldShown.length?'<p class="tw-muted">Không có phiếu trong thư mục này.</p>':"")+cards+(oldShown.length?'<h3>Phiếu văn bản cũ</h3><p class="tw-muted">Có thể tạo bản nâng cấp với đáp án.</p>'+legacyCards:"")+'</div>');
 body.querySelector("#tw-class").onchange=e=>{context.cid=e.target.value;context.program=cs.find(c=>c.id===context.cid).program;context.folderTab="active";nav(staffLibrary,false)};
 body.querySelectorAll("[data-tw-tab]").forEach(b=>b.onclick=()=>{context.folderTab=b.dataset.twTab;nav(staffLibrary,false)});
 body.querySelector("#tw-search").oninput=e=>body.querySelectorAll("[data-tw-text]").forEach(el=>el.hidden=!el.dataset.twText.includes(searchKey(e.target.value)));
 bindStaffNav();body.querySelectorAll("[data-tw-library]").forEach(b=>b.onclick=()=>op(async()=>{
 const w=all.find(x=>x.id===b.dataset.wid&&x.cid===b.dataset.cid);if(!w||!guard())return;
 const action=b.dataset.twLibrary;
 if(action==="0")return nav(async()=>preview(w));
 if(action==="1"||action==="2"){editor=structuredClone(w);editor.audioOrigin={cid:w.cid,id:w.id,kind:"teacherWorksheetsV1"};editor.originalAudio=audioItems(w).map(f=>({...f}));if(action==="2"){editor.id="";editor.title=(editor.title+" (bản sao)").slice(0,160);editor.cid=context.cid}return nav(async()=>renderEditor())}
 if(action==="3")return nav(async()=>assignForm(w));
 const change=action==="4"?{archived:true,deleted:false}:action==="5"?{archived:true,deleted:true}:{archived:false,deleted:false};
 const msg=action==="4"?"Lưu trữ phiếu":action==="5"?"Xóa worksheet (chuyển vào Thùng rác)":"Khôi phục phiếu";
 if(!confirm(msg+' “'+w.title+'”? Bài đã giao và kết quả cũ được giữ nguyên.'))return;
 await fs().F.updateDoc(ref(w.cid,"teacherWorksheetsV1",w.id),{...change,updatedAt:stamp()});
 if(guard()){await nav(staffLibrary,false);statusText(msg+" thành công.")}
 }));
 body.querySelectorAll("[data-tw-legacy]").forEach(b=>b.onclick=()=>{const w=oldShown[+b.dataset.twLegacy];editor={id:"",cid:context.cid,program:context.program,title:w.title,unit:w.unit||"",prompt:w.prompt||"",keyText:"",questions:[{type:"manual",text:"Câu trả lời",options:[],key:""}]};nav(async()=>renderEditor())});
 body.querySelectorAll("[data-tw-old-state]").forEach(b=>b.onclick=()=>op(async()=>{const w=oldShown[+b.dataset.twOldState],remove=tab==="active";if(!w||!A.legacyState||!confirm((remove?"Xóa worksheet (chuyển vào Thùng rác)":"Khôi phục worksheet")+' “'+w.title+'”? Bài đã giao và kết quả cũ được giữ nguyên.'))return;
 await A.legacyState(w,remove);if(guard())await nav(staffLibrary,false)}));
 }
 function renderEditor(){
 const w=editor;set("editor",'<h2>'+(w.id?"Sửa phiếu":"Tạo phiếu mới")+'</h2><p class="tw-muted">Đặt đáp án trong ô riêng bên dưới để học sinh chỉ thấy đề. Mọi chỉnh sửa chỉ áp dụng cho lần giao tiếp theo.</p><div class="tw-grid"><label>Tên phiếu<input id="tw-title" maxlength="160" value="'+esc(w.title)+'"></label><label>Unit / Chủ đề<input id="tw-unit" maxlength="160" value="'+esc(w.unit)+'"></label></div><label>Nội dung đề chung <textarea id="tw-prompt" rows="5">'+esc(w.prompt)+'</textarea></label><label>Nhập văn bản đề từ Word (.docx), PDF hoặc TXT<input type="file" id="tw-prompt-file" accept=".docx,.pdf,.txt"></label><label>Đáp án GV / hướng dẫn chấm riêng<textarea id="tw-keytext" rows="4">'+esc(w.keyText)+'</textarea></label>'+audioEditor(w)+'<label>Nhập văn bản đáp án từ Word, PDF, TXT<input type="file" id="tw-key-file" accept=".docx,.pdf,.txt"></label><p class="tw-muted">Tệp nhập chỉ lấy văn bản; ảnh, bảng phức tạp và PDF scan cần kiểm tra lại. Điền đáp án đúng từng câu để tự chấm.</p><div class="tw-row"><button id="tw-create-numbered" type="button">Tạo ô trả lời theo số câu</button><button id="tw-apply-key" type="button">Điền đáp án theo số câu</button></div><div id="tw-questions">'+w.questions.map((q,i)=>'<div class="tw-card" data-tw-q="'+i+'"><div class="tw-row"><strong>Câu '+(i+1)+'</strong><button type="button" data-tw-remove="'+i+'">Xóa câu</button></div><label>Dạng câu<select data-tw-field="type">'+[["mc","Trắc nghiệm"],["tf","Đúng / Sai"],["fill","Điền từ"],["manual","Tự luận / Viết lại câu"]].map(([v,n])=>'<option value="'+v+'" '+(q.type===v?'selected':'')+'>'+n+'</option>').join("")+'</select></label><label>Câu hỏi<textarea data-tw-field="text">'+esc(q.text)+'</textarea></label>'+(q.type==="mc"?'<label>Lựa chọn (mỗi dòng 1 đáp án)<textarea data-tw-field="options">'+esc(q.options.join("\n"))+'</textarea></label>':"")+'<label>'+(q.type==="manual"?"Đáp án mẫu / tiêu chí (không bắt buộc)":"Đáp án đúng (mỗi dòng một phương án được chấp nhận)")+'<textarea data-tw-field="key">'+esc(q.key)+'</textarea></label></div>').join("")+'</div><div class="tw-row"><button id="tw-add">＋ Thêm câu</button><button id="tw-preview">Xem trước</button><button id="tw-save" class="tw-primary">Lưu vào thư viện</button></div>');
 bindAudioEditor(w);
 on("#tw-apply-key",()=>{const updates=applyNumberedKey(w);if(!updates.length)return statusText("Không nhận dạng được đáp án theo số câu. Mỗi dòng ví dụ: 1. A");if(confirm("Điền "+updates.length+" đáp án nhận dạng được? Kiểm tra từng câu trước khi lưu.")){updates.forEach(([i,v])=>w.questions[i].key=v);renderEditor();statusText("Đã điền "+updates.length+" đáp án. Vui lòng kiểm tra.")}});
 on("#tw-create-numbered",()=>{const n=Number(prompt("Số câu trả lời (1–120)","20"));if(!Number.isInteger(n)||n<1||n>120)return;if(!confirm("Thay danh sách câu hỏi hiện tại bằng "+n+" ô trả lời? Đề chung và đáp án dạng văn bản được giữ nguyên."))return;w.questions=Array.from({length:n},(_,i)=>({type:"mc",text:"Trả lời câu "+(i+1)+" trong đề chung.",options:["A","B","C","D"],key:""}));renderEditor()});
 for(const [id,k] of [["title","title"],["unit","unit"],["prompt","prompt"],["keytext","keyText"]])body.querySelector("#tw-"+id).oninput=e=>w[k]=e.target.value;
 for(const [id,k] of [["prompt-file","prompt"],["key-file","keyText"]])body.querySelector("#tw-"+id).onchange=e=>op(async()=>{const file=e.target.files[0];if(!file)return;statusText("Đang đọc tệp…");let txt=await fileText(file);if(!guard()||editor!==w)return;if(w[k]&&!confirm("Thay văn bản hiện tại bằng văn bản đọc từ tệp?"))return;w[k]=txt;renderEditor();statusText("Đã nhập văn bản. Vui lòng kiểm tra đề và đáp án từng câu.")});
 body.querySelectorAll("[data-tw-field]").forEach(el=>el.oninput=()=>{const q=w.questions[+el.closest("[data-tw-q]").dataset.twQ],k=el.dataset.twField;q[k]=k==="options"?el.value.split("\n"):el.value;if(k==="type"){q.options=q.type==="tf"?["True","False"]:q.type==="mc"?["","","",""]:[];q.key="";renderEditor()}});
 body.querySelectorAll("[data-tw-remove]").forEach(b=>b.onclick=()=>{if(w.questions.length>1){w.questions.splice(+b.dataset.twRemove,1);renderEditor()}});
 on("#tw-add",()=>{if(w.questions.length<120){w.questions.push(newQ());renderEditor()}});
 on("#tw-preview",()=>nav(async()=>{validate(w);preview(w,true)}));
 on("#tw-save",()=>op(async()=>{validate(w);if(!guard())return;const {F}=fs(),id=w.id||fresh(),fields={title:w.title.trim(),unit:w.unit.trim(),prompt:w.prompt,keyText:w.keyText,questions:w.questions,program:w.program,archived:false,updatedAt:stamp()};
 const batch=F.writeBatch(fs().db);
 if(audioItems(w).length||w.originalAudio?.length){
   statusText("Đang lưu file nghe…");
   fields.audio=await putAudio(batch,w,w.cid,"teacherWorksheetsV1",id);
   if(w.id)for(const f of w.originalAudio||[])for(let i=0;i<f.parts;i++)batch.delete(audioRef(w.cid,"teacherWorksheetsV1",id,f,i));
 }
 if(!guard()||editor!==w)return;
 if(w.id)batch.update(ref(w.cid,"teacherWorksheetsV1",id),fields);else batch.set(ref(w.cid,"teacherWorksheetsV1",id),{...fields,createdAt:stamp()});
 await batch.commit();
 if(!guard()||editor!==w)return;editor=null;localFiles.clear();stack=[];context.folderTab="active";await nav(staffLibrary,false);statusText("Đã lưu phiếu vào thư viện.")}));
 }
 function questionHTML(q,i,value="",disabled=false){return '<div class="tw-card"><strong>Câu '+(i+1)+'</strong><pre>'+esc(q.text)+'</pre>'+ (["mc","tf"].includes(q.type)?q.options.map((o,j)=>'<label class="tw-option"><input type="radio" name="q'+i+'" value="'+esc(o)+'" '+(o===value?'checked':'')+' '+(disabled?'disabled':'')+'>'+esc(o)+'</label>').join(""):'<label>Câu trả lời<textarea name="q'+i+'" maxlength="4000" '+(disabled?'readonly':'')+'>'+esc(value)+'</textarea></label>')+'</div>'}
 function paper(w,answers=[],disabled=false){return '<h2>'+esc(w.title)+'</h2><p class="tw-muted">'+esc(w.unit)+'</p><pre>'+esc(w.prompt)+'</pre>'+w.questions.map((q,i)=>audioItems(w).filter(f=>f.start===i+1).map(f=>audioMarkup(f)).join("")+questionHTML(q,i,answers[i],disabled)).join("")}
 function preview(w,fromEditor=false){set("preview",'<p class="tw-muted">Xem trước như học sinh · Không lưu câu trả lời.</p>'+paper(publicPart(w))+'<button id="tw-preview-back">‹ Quay lại</button>');bindAudio(w,mediaOrigin(w));on("#tw-preview-back",()=>{stack.pop();fromEditor?renderEditor():nav(staffLibrary,false)})}
 function assignForm(w){const date=new Date(Date.now()+7*86400000);date.setMinutes(date.getMinutes()-date.getTimezoneOffset());set("assign",'<h2>Giao bài · '+esc(w.title)+'</h2><label>Lớp nhận bài<select id="tw-target">'+classOptions(groupsOf(w.program),context.cid)+'</select></label><label>Hạn nộp<input type="datetime-local" id="tw-due" value="'+date.toISOString().slice(0,16)+'"></label><button class="tw-primary" id="tw-assign">Giao bài</button><p class="tw-muted">Hệ thống lưu riêng đề và đáp án tại thời điểm giao.</p>');
 on("#tw-assign",()=>op(async()=>{const owner=context,cid=body.querySelector("#tw-target").value,due=Date.parse(body.querySelector("#tw-due").value),F=fs().F;if(!groupsOf(w.program).some(c=>c.id===cid)||!Number.isFinite(due)||due<=Date.now())throw Error("Kiểm tra lớp và hạn nộp.");
 validate(w);if(!confirm("Giao phiếu cho "+activeClasses().find(c=>c.id===cid)?.name+"?"))return;
 const id=fresh(),batch=F.writeBatch(fs().db),pub=publicPart(w);
 if(audioItems(w).length){statusText("Đang lưu bản audio của bài giao…");pub.audio=await putAudio(batch,w,cid,"teacherAssignmentsV1",id);}
 batch.set(ref(cid,"teacherAssignmentsV1",id),{...pub,sourceId:w.id,sourceClass:w.cid,active:true,dueAt:F.Timestamp.fromMillis(due),createdAt:stamp()});
 batch.set(ref(cid,"teacherAnswerKeysV1",id),{keys:w.questions.map(q=>q.key),keyText:w.keyText,createdAt:stamp()});
 if(!guard()||owner!==context)return;await batch.commit();if(!guard()||owner!==context)return;context.cid=cid;stack=[];await nav(staffAssigned,false);statusText("Đã giao bài.")}));
 }
 async function staffAssigned(t){const list=await rows(context.cid,"teacherAssignmentsV1");if(!same(t))return;set("assigned",'<h2>Bài đã giao / Kết quả</h2><label>Nhóm lớp<select id="tw-result-class">'+classOptions(context.fixedProgram?groupsOf(context.program):activeClasses(),context.cid)+'</select></label>'+buttons+list.map(w=>'<article class="tw-card"><strong>'+esc(w.title)+'</strong><p>'+esc(w.unit)+' · '+(w.active?"Đang giao":"Đã thu hồi")+' · Hạn '+esc(w.dueAt?.toDate?.().toLocaleString("vi-VN"))+'</p><div class="tw-row"><button data-tw-results="'+esc(w.id)+'">Xem / chấm bài đã nộp</button><button data-tw-recall="'+esc(w.id)+'" '+(!w.active?"disabled":"")+'>Thu hồi</button></div></article>').join("")+(list.length?"":"<p>Chưa giao phiếu mới cho lớp.</p>"));
 bindStaffNav();body.querySelector("#tw-result-class").onchange=e=>{context.cid=e.target.value;context.program=activeClasses().find(c=>c.id===context.cid).program;nav(staffAssigned,false)};
 body.querySelectorAll("[data-tw-results]").forEach(b=>b.onclick=()=>nav(t=>staffResults(t,list.find(x=>x.id===b.dataset.twResults))));
 body.querySelectorAll("[data-tw-recall]").forEach(b=>b.onclick=()=>op(async()=>{if(confirm("Thu hồi? Kết quả cũ vẫn giữ nguyên.")){await fs().F.updateDoc(ref(context.cid,"teacherAssignmentsV1",b.dataset.twRecall),{active:false});await nav(staffAssigned,false)}}))
 }
 async function staffResults(t,w){
 const owner=context,cid=context.cid,[key,attempts,reviews,pupils]=await Promise.all([get(cid,"teacherAnswerKeysV1",w.id),rows(cid,"teacherAssignmentsV1",w.id,"attempts"),rows(cid,"teacherAssignmentsV1",w.id,"reviews"),A.roster(cid)]);
 if(!same(t))return;if(!key)throw Error("Thiếu bảng đáp án riêng.");
 const questions=w.questions.map((q,i)=>({...q,key:key.keys[i]||""}));
 set("results",'<h2>Kết quả · '+esc(w.title)+'</h2><details><summary>Đáp án và hướng dẫn chấm GV</summary><pre>'+esc(key.keyText)+'</pre>'+questions.map((q,i)=>'<p>'+ (i+1)+'. '+esc(q.key||"Chấm thủ công")+'</p>').join("")+'</details><p class="tw-muted">Các câu có đáp án được chấm tự động khi mở kết quả. Giáo viên chấm câu tự luận từ 0 đến 1 điểm. Công bố để học sinh xem.</p>'+pupils.map(p=>{const a=attempts.find(x=>x.id===p.id),r=reviews.find(x=>x.id===p.id);if(p.removed&&a?.status!=="submitted")return "";if(a?.status!=="submitted")return '<div class="tw-card"><strong>'+esc(p.name)+'</strong> · '+esc(a?.status==="locked"?"Đã khóa":a?.status==="running"?"Đang làm":"Chưa nộp")+(["locked","running"].includes(a?.status)?'<button data-tw-unlock="'+esc(p.id)+'">Mở lại</button>':"")+'</div>';
 const answers=parseSubmission(a.answer,questions);if(!answers)return '<p class="tw-card">'+esc(p.name)+' · Bài nộp có dữ liệu không hợp lệ. Cần kiểm tra thủ công.</p>';const marks=r?.marks||{},details=totals(questions,answers,marks);
 return '<details class="tw-card" data-tw-student="'+esc(p.id)+'"><summary>'+esc(p.name)+' · '+details.reduce((n,d)=>n+(d.mark??0),0)+'/'+details.length+' điểm'+(details.some(d=>d.mark===null)?" · Chờ chấm":"")+(r?" · Đã công bố":"")+'</summary>'+details.map((d,i)=>'<div class="tw-card"><strong>Câu '+(i+1)+'</strong><pre>'+esc(questions[i].text)+'</pre><p>Trả lời: '+esc(d.given)+'</p><p>Đáp án: '+esc(d.expected.join(" / ")||"Chấm theo nội dung")+'</p>'+(d.manual?'<label>Điểm (0–1)<input type="number" min="0" max="1" step="0.25" data-tw-mark="'+i+'" value="'+(d.mark??"")+'"></label>':'<p>'+ (d.mark===1?"Đúng":"Sai")+'</p>')+'</div>').join("")+'<label>Nhận xét<textarea class="tw-comment" maxlength="3000">'+esc(r?.comment||"")+'</textarea></label><label><input type="checkbox" class="tw-show-key" '+(r?.showKey?"checked":"")+'> Cho học sinh xem đáp án đúng</label><button class="tw-primary" data-tw-publish="'+esc(p.id)+'">Công bố kết quả</button></details>'}).join(""));
 body.querySelectorAll("[data-tw-unlock]").forEach(b=>b.onclick=()=>op(async()=>{const sid=b.dataset.twUnlock,F=fs().F;await F.runTransaction(fs().db,async tx=>{const rr=ref(cid,"teacherAssignmentsV1",w.id,"attempts",sid),s=await tx.get(rr);if(!guard()||context!==owner||!s.exists()||!["locked","running"].includes(s.data().status))throw Error("Trạng thái đã thay đổi.");tx.update(rr,{status:"ready",updatedAt:stamp()})});if(!guard()||context!==owner)return;await nav(t=>staffResults(t,w),false)}));
 body.querySelectorAll("[data-tw-publish]").forEach(b=>b.onclick=()=>op(async()=>{const sid=b.dataset.twPublish,card=b.closest("[data-tw-student]"),a=attempts.find(x=>x.id===sid),marks={};for(const el of card.querySelectorAll("[data-tw-mark]")){if(el.value===""||!Number.isFinite(+el.value)||+el.value<0||+el.value>1)throw Error("Chấm đủ các câu tự luận (0–1 điểm).");marks[el.dataset.twMark]=+el.value}
 const details=totals(questions,parseSubmission(a.answer,questions),marks),showKey=card.querySelector(".tw-show-key").checked;
 const r={score:details.reduce((n,x)=>n+x.mark,0),total:details.length,marks,comment:card.querySelector(".tw-comment").value,showKey,details:details.map(x=>({mark:x.mark,...(showKey?{expected:x.expected}:{})})),publishedAt:stamp()};
 await fs().F.setDoc(ref(cid,"teacherAssignmentsV1",w.id,"reviews",sid),r);if(!guard()||context!==owner)return;await nav(t=>staffResults(t,w),false);statusText("Đã công bố kết quả.")}));
 }
 async function studentList(t){const p=A.student();if(!p||p.cid!==context.cid||p.sid!==context.sid)throw Error("Phiên học đã thay đổi.");
 const {F}=fs();const list=(await F.getDocsFromServer(F.query(col(p.cid,"teacherAssignmentsV1"),F.where("active","==",true)))).docs.map(d=>({id:d.id,...d.data()}));if(!same(t))return;
 set("student",'<h2>Bài tập giáo viên tạo</h2><p>'+esc(p.name)+' · '+esc(p.className)+'</p>'+list.map(w=>'<div class="tw-card"><strong>'+esc(w.title)+'</strong><p>'+esc(w.unit)+' · Hạn '+esc(w.dueAt?.toDate?.().toLocaleString("vi-VN"))+'</p><button data-tw-student-open="'+esc(w.id)+'">Mở bài / xem kết quả</button></div>').join("")+(list.length?"":"<p>Chưa có phiếu mới được giao.</p>"));
 body.querySelectorAll("[data-tw-student-open]").forEach(b=>b.onclick=()=>nav(t=>studentOpen(t,list.find(w=>w.id===b.dataset.twStudentOpen))));
 }
 const attemptRef=s=>ref(s.cid,"teacherAssignmentsV1",s.w.id,"attempts",s.sid);
 async function lock(s){if(!s||s.state!=="running")return;s.state="locked";try{const {F,db}=fs();await F.runTransaction(db,async tx=>{const r=attemptRef(s),snap=await tx.get(r);if(snap.exists()&&snap.data().status==="running"&&snap.data().token===s.token)tx.update(r,{status:"locked",updatedAt:stamp()})})}catch(e){console.warn("Lock pending; abandoned session will lock on next open",e?.code)}}
 async function studentOpen(t,w){
 const p=context,a=await get(p.cid,"teacherAssignmentsV1",w.id,"attempts",p.sid);
 if(!same(t))return;
 session={cid:p.cid,sid:p.sid,w,state:a?.status||"ready",token:a?.token||""};const s=session;
 if(s.state==="running"){await lock(s);if(!same(t))return;}
 if(a?.status==="submitted"){
 const r=await get(p.cid,"teacherAssignmentsV1",w.id,"reviews",p.sid);if(!same(t))return;
 const answers=parseSubmission(a.answer,w.questions);if(!answers){set("studentWork","<p>Không thể đọc bài đã nộp. Hãy báo giáo viên kiểm tra.</p>");return}
 set("studentWork",'<div class="tw-student"><p>Đã nộp · '+(r?"Điểm "+r.score+"/"+r.total:"Chờ giáo viên công bố kết quả")+'</p>'+(r?'<p>Nhận xét: '+esc(r.comment)+'</p>':"")+paper(w,answers,true)+(r?'<h3>Chi tiết kết quả</h3>'+r.details.map((x,i)=>'<p>Câu '+(i+1)+': '+x.mark+'/1'+(r.showKey?' · Đáp án: '+esc((x.expected||[]).join(" / ")):"")+'</p>').join(""):"")+'</div>');bindAudio(w,mediaOrigin(w,'teacherAssignmentsV1'));return;
 }
 if(s.state==="locked"){set("studentWork","<h2>Bài đã khóa</h2><p>Liên hệ giáo viên để mở lại.</p>");return}
 if(!w.active||w.dueAt?.toMillis?.()<=Date.now()){set("studentWork","<p>Bài đã hết hạn.</p>");return}
 set("studentWork",'<h2>'+esc(w.title)+'</h2><p>'+w.questions.length+' câu. Không chuyển tab hoặc đóng bài trước khi nộp.</p><button class="tw-primary" id="tw-start">Bắt đầu làm bài</button>');
 on("#tw-start",()=>op(async()=>{if(!confirm("Bắt đầu? Rời phiếu khi chưa nộp sẽ khóa bài."))return;const F=fs().F,token=fresh();s.state="starting";s.interrupted=false;
 await F.runTransaction(fs().db,async tx=>{const rr=attemptRef(s),snap=await tx.get(rr);if(snap.exists()&&snap.data().status!=="ready")throw Error("Bài không còn sẵn sàng.");tx.set(rr,{status:"running",token,updatedAt:stamp(),answer:""})});s.state="running";s.token=token;if(!guard()||session!==s||s.interrupted||document.hidden){await lock(s);if(guard()&&session===s)set("studentWork","<h2>Bài đã khóa</h2><p>Liên hệ giáo viên để mở lại.</p>");return;}
 set("studentWork",'<div class="tw-student"><form id="tw-paper">'+paper(w)+'<button class="tw-primary" type="submit">Nộp bài</button></form></div>');
 bindAudio(w,mediaOrigin(w,"teacherAssignmentsV1"));
 body.querySelector("#tw-paper").onsubmit=e=>{e.preventDefault();op(async()=>{if(s.state!=="running"||document.hidden||!guard())throw Error("Bài đã khóa.");const f=new FormData(e.target),answers=w.questions.map((_,i)=>String(f.get("q"+i)||"").trim());if(answers.some(x=>!x))throw Error("Vui lòng trả lời đủ tất cả câu hỏi.");const answer=JSON.stringify(answers);if(answer.length>120000)throw Error("Bài làm quá dài.");if(!confirm("Nộp bài? Không thể sửa sau khi nộp."))return;
 await F.runTransaction(fs().db,async tx=>{const rr=attemptRef(s),snap=await tx.get(rr);if(s.state!=="running"||document.hidden||!guard()||!snap.exists()||snap.data().status!=="running"||snap.data().token!==s.token)throw Error("Bài đã bị khóa.");tx.update(rr,{status:"submitted",answer,updatedAt:stamp()})});s.state="submitted";if(!guard()||session!==s)return;await nav(t=>studentOpen(t,w),false);statusText("Đã nộp bài.")})};
 }));
 }
 function invalidate(){if(session?.state==="starting")session.interrupted=true;else if(session?.state==="running"){const s=session;void lock(s);if(dialog.open)set("studentWork","<h2>Bài đã khóa</h2><p>Em đã rời bài khi chưa nộp. Liên hệ giáo viên để mở lại.</p>")}}
 function cleanDialog(){revokeAudio();localFiles.clear();epoch++;stack=[];context=null;session=null;editor=null;view="";mode="";busy=false;body.replaceChildren();statusText("");dialog.close()}
 function close(){if(["running","starting"].includes(session?.state)){if(!confirm("Rời bài sẽ khóa bài. Tiếp tục?"))return;invalidate()}cleanDialog()}
 dialog.querySelector("[data-tw-close]").onclick=close;
 dialog.addEventListener("cancel",e=>{e.preventDefault();close()});
 dialog.querySelector("[data-tw-back]").onclick=()=>{if(["running","starting"].includes(session?.state)){if(!confirm("Rời bài sẽ khóa bài. Tiếp tục?"))return;invalidate()}let prev=stack.pop();if(mode==="student")nav(studentList,false);else if(prev==="editor"&&editor)renderEditor();else if(prev==="assigned")nav(staffAssigned,false);else nav(staffLibrary,false)};
 document.addEventListener("visibilitychange",()=>{if(document.hidden)invalidate()});global.addEventListener("pagehide",invalidate);
 for(const event of ["copy","cut","paste","contextmenu","dragstart","drop"])dialog.addEventListener(event,e=>{if(mode==="student")e.preventDefault()},true);
 function open(program=""){if(dialog.open)return;const uid=A.identity();if(!uid)return;const p=A.student();mode=A.staff()?"staff":p?"student":"";if(!mode)return;if(A.examRunning?.())return alert("Hãy hoàn tất bài đang làm trước.");
 context=mode==="staff"?{uid,cid:A.selected()||"",program:typeof program==="string"?program:"",fixedProgram:!!program,folderTab:"active"}:{uid,...p};stack=[];session=null;body.replaceChildren();statusText("");dialog.showModal();nav(mode==="staff"?staffLibrary:studentList,false)}
 // Existing navigation and study screens stay intact. Only append one entry point for the appropriate role.
 const mount=()=>{const host=A.mount();const enabled=!!host&&!!A.identity()&&(A.staff()||A.student())&&!A.examRunning?.();if(dialog.open&&!guard()){invalidate();cleanDialog();}
 document.querySelectorAll(".twv1-open").forEach(b=>{if(!enabled||b.parentNode!==host)b.remove()});
 if(enabled&&!host.querySelector(".twv1-open")){const b=document.createElement("button");b.type="button";b.className="twv1-open";b.textContent=A.staff()?"＋ Phiếu bài tập do giáo viên tạo":"📁 Worksheet do giáo viên tạo";b.onclick=()=>open();host.prepend(b)}
 const folders=!!A.identity()&&A.staff()&&!A.examRunning?.()?(A.folders?.()||[]):[];
 document.querySelectorAll(".twv1-folder").forEach(b=>{if(!folders.some(x=>x.host===b.parentNode&&x.program===b.dataset.twProgram))b.remove()});
 for(const {host:dest,program,before} of folders){if(!dest||!program||[...dest.children].some(b=>b.classList.contains("twv1-folder")&&b.dataset.twProgram===program))continue;const b=document.createElement("button");b.type="button";b.className="twv1-folder";b.dataset.twProgram=program;b.innerHTML='<span class="tw-folder-icon" aria-hidden="true">📁</span><span><strong>Worksheet do giáo viên tạo</strong><small>Mở thư mục →</small></span>';b.onclick=()=>open(program);if(before&&before.parentNode===dest)dest.insertBefore(b,before);else dest.append(b)}
 };
 const mo=new MutationObserver(mount);mo.observe(document.body,{childList:true,subtree:true});global.setInterval(mount,1500);mount();
 return {open};
}
global.TeacherWorksV1={install,validate,totals,publicPart,applyNumberedKey,parseSubmission};
})(globalThis);
