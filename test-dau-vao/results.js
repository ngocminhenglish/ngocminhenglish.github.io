(() => {
 'use strict';
 const cleanup=new WeakMap();
 window.nmEntranceResults=function(root,cid,aid){
  cleanup.get(root)?.();
  const uid=auth?.currentUser?.uid;
  const primary=aid==='nmTieuHoc20V1';
  const size=primary?20:40,level=primary?'Tiểu học':'THCS';
  const allowed=()=>!!uid&&uid===auth.currentUser?.uid&&uid===cloud.user?.uid&&isAdmin()&&nmIntakeClass(getClass(cid))&&canManage(cid)&&(primary||aid==='nmThcsCoBan40V1');
  if(!allowed()){root.textContent='Chỉ quản trị viên được chấm bài đầu vào.';return}
  const el=(parent,tag,text='',cls='')=>{const x=document.createElement(tag);x.textContent=text;x.className=cls;parent.append(x);return x};
  function button(parent,title,action){const b=el(parent,'button',title,'btn light small');b.type='button';b.onclick=action;return b}
  const panel=document.createElement('section');panel.className='panel';root.replaceChildren(panel);
  const header=el(panel,'div','','actions');el(header,'h2','Kết quả '+level);
  const csv=button(header,'Tải bảng điểm CSV',download);csv.disabled=true;
  const status=el(panel,'p','Đang tải bài đã nộp…','muted'),list=el(panel,'div'),desk=el(panel,'div');
  const unsubs=[];let disposed=false,rows=null,marks=null;
  const alive=()=>!disposed&&panel.isConnected&&root.contains(panel)&&allowed();
  const observer=new MutationObserver(()=>{if(!alive())stop()});
  const stop=()=>{if(disposed)return;disposed=true;observer.disconnect();for(const off of unsubs)off();panel.remove()};
  observer.observe(document.body,{childList:true,subtree:true});cleanup.set(root,stop);
  const dir=['curriculum',primary?'nmPrimaryDesk':'nmEntranceDesk','tasks'];
  const reason=r=>{const key=String(r.detail?.[0]?.exitReason||'');return new Map([['manual','Tự nộp'],['submit','Tự nộp'],['hidden','Rời màn hình'],['pagehide','Rời trang'],['interrupted','Gián đoạn'],['blur','Rời cửa sổ'],['tab','Rời tab']]).get(key)||key||'Đã nộp'};
  const stamp=r=>r.date?.toMillis?.()||0;
  const date=r=>stamp(r)?new Date(stamp(r)).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'';
  function draw(){
   if(!alive())return stop();
   if(!rows||!marks)return;
   list.replaceChildren();csv.disabled=!rows.length;
   status.textContent=rows.length?rows.length+' bài đã nộp. Kết quả vẫn được giữ khi học sinh rời lớp.':'Chưa có bài nộp.';
   for(const r of rows){
    const m=marks.get(r.sid);
    const line=el(list,'div','','actions');line.style.cssText='padding:14px 0;border-top:1px solid var(--line,#ddd)';
    const info=el(line,'div');info.style.cssText='flex:1 1 200px;overflow-wrap:anywhere';
    el(info,'strong',r.name);el(info,'p',[date(r),r.minutes+' phút',reason(r)].filter(Boolean).join(' · '),'muted mini');
    el(line,'span','Tự động '+r.score+'/'+size);el(line,'b',m?'Giáo viên '+m.score+'/'+size:'Chưa chấm');
    button(line,m?'Xem và sửa điểm':'Chấm bài',()=>open(r));
   }
  }
  function open(r){
   if(!alive()||!marks)return;
   const prior=marks.get(r.sid);
   desk.replaceChildren();list.hidden=true;header.hidden=true;status.hidden=true;
   button(desk,'‹ Danh sách kết quả',()=>{desk.replaceChildren();list.hidden=false;header.hidden=false;status.hidden=false;panel.scrollIntoView({block:'start'})});
   el(desk,'h2',r.name);el(desk,'p',date(r)+' · '+reason(r),'muted');
   const target=el(desk,'div');let expected=prior?JSON.stringify(prior):null;
   window.nmMark(target,{detail:r.detail,score:r.score,total:size,mark:prior},async mark=>{
    if(!alive()||!target.isConnected)return false;
    const ref=api.doc(db,...dir,'mark_'+r.sid),payload=JSON.stringify(mark);
    await api.runTransaction(db,async tx=>{
     const old=await tx.get(ref);
     if((old.data()?.payload??null)!==expected||!alive()||!target.isConnected)throw Error('Bài chấm đã thay đổi.');
     tx.set(ref,{index:1,payload});
    });
    expected=payload;
   });
   desk.scrollIntoView({block:'start'});
  }
  function download(){
   if(!alive()||!rows||!marks)return;
   const table=[['Họ tên','Ngày nộp','Số phút','Hình thức nộp','Điểm tự động /'+size,'Điểm giáo viên /'+size,'Nhận xét']];
   for(const r of rows){const m=marks.get(r.sid);table.push([r.name,date(r),r.minutes,reason(r),r.score,m?.score??'',m?.comment??''])}
   const quote=v=>'"'+String(v).replace(/^[\s]*[=+@-]/,m=>"'"+m).replace(/"/g,'""')+'"';
   const a=document.createElement('a');a.download=primary?'Diem-dau-vao-Tieu-hoc.csv':'Diem-dau-vao-THCS.csv';
   a.href=URL.createObjectURL(new Blob(['\ufeff',table.map(line=>line.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  }
  function error(){
   if(!alive())return stop();
   status.hidden=false;status.textContent='Không tải được kết quả. Hãy mở lại mục chấm bài.';csv.disabled=true;
   list.replaceChildren();desk.replaceChildren();rows=marks=null;
  }
  unsubs.push(api.onSnapshot(api.collection(db,'classes',cid,'assignments',aid,'results'),snap=>{
   if(!alive())return stop();
   rows=snap.docs.map(d=>({...d.data(),sid:d.id})).sort((a,b)=>stamp(b)-stamp(a));draw();
  },error));
  unsubs.push(api.onSnapshot(api.collection(db,...dir),snap=>{
   if(!alive())return stop();
   marks=new Map();
   for(const d of snap.docs)if(d.id.startsWith('mark_')){
    try{const mark=JSON.parse(d.data().payload);if(Array.isArray(mark.correct)&&mark.correct.length===size)marks.set(d.id.slice(5),mark)}catch{}
   }
   draw();
  },error));
  return stop;
 };
})();
