(() => {
 'use strict';
 const css=`
 .nm-mark{color:var(--ink,#342b25);font-size:16px;line-height:1.55;overflow-wrap:anywhere;max-width:100%}
 .nm-mark .nmm-head,.nm-mark .nmm-options,.nm-mark .nmm-save{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap}
 .nm-mark .nmm-head{background:#f4ede2;border-radius:12px;padding:12px 16px;margin:14px 0;color:var(--forest,#29493b);justify-content:space-between}
 .nm-mark h3{font-size:18px;color:var(--forest,#29493b);margin:17px 0 7px}
 .nm-mark .nmm-row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:7px 16px;padding:13px 4px;border-bottom:1px solid var(--line,#e0d5c5)}
 .nm-mark .nmm-row p{margin:3px 0}
 .nm-mark .nmm-answer{font-weight:600;color:var(--forest,#29493b);white-space:pre-wrap}
 .nm-mark .nmm-ref{font-size:14px;color:#6c6056}
 .nm-mark .nmm-changed{font-size:14px;color:var(--wine,#763345);font-weight:600}
 .nm-mark .nmm-options{gap:6px}
 .nm-mark button{padding:8px 13px;border-radius:10px;border:1px solid #cbbbaf;min-height:41px;background:#fff;color:#42372e;font-weight:650;font-size:15px}
 .nm-mark .nmm-options [aria-pressed=true],.nm-mark .nmm-save button{background:var(--forest,#29493b);color:white;border-color:transparent}
 .nm-mark .nmm-options .nmm-no[aria-pressed=true]{background:var(--wine,#763345)}
 .nm-mark .nmm-note{display:block;font-weight:650;margin:18px 0 12px}
 .nm-mark textarea{display:block;box-sizing:border-box;width:100%;max-width:100%;min-height:90px;margin:6px 0;padding:10px;border:1px solid #bdac98;border-radius:10px;color:inherit;background:white;font:inherit;font-weight:400;resize:vertical}
 .nm-mark .nmm-save{margin-bottom:16px}
 @media(max-width:670px){.nm-mark .nmm-row{grid-template-columns:1fr}.nm-mark .nmm-options button{flex:1}.nm-mark .nmm-head{align-items:flex-start;flex-direction:column}}
 `;
 const titles={1:'I. Tìm và sửa lỗi sai',5:'II. Chia động từ trong ngoặc',13:'III. Chọn đáp án đúng',21:'IV. Tìm và sửa lỗi sai',29:'V. Chia động từ theo ngữ cảnh',37:'VI. Chọn đáp án đúng'};
 window.nmMark=function(root,result,onSave){
  function add(parent,tag,cls='',text=''){
   const node=document.createElement(tag);
   if(cls)node.className=cls;
   node.textContent=text;parent.append(node);return node;
  }
  const panel=document.createElement('div');panel.className='nm-mark';root.replaceChildren(panel);
  if(!document.getElementById('nm-mark-css'))add(document.head,'style','',css).id='nm-mark-css';
  const rows=result?.items||result?.detail;
  const size=result?.total===20?20:40;
  if(!Array.isArray(rows)||rows.length!==size||rows.some(r=>typeof r?.correct!=='boolean')){
   add(panel,'p','','Chưa có đủ dữ liệu '+size+' câu để chấm. Vui lòng tải lại bài làm.');return;
  }
  const prev=result.mark?.correct?.length===size?result.mark:{},auto=rows.map(x=>x.correct),marks=auto.map((v,i)=>typeof prev.correct?.[i]==='boolean'?prev.correct[i]:v);
  const total=()=>marks.filter(Boolean).length;
  const banner=add(panel,'div','nmm-head');
  add(banner,'span','','Điểm tự động '+auto.filter(Boolean).length+'/'+size);
  const current=add(banner,'strong');current.setAttribute('aria-live','polite');
  const buttons=[];let saving=false;
  function button(parent,cls,label,click){
   const b=add(parent,'button',cls,label);b.type='button';b.onclick=click;buttons.push(b);return b;
  }
  rows.forEach((item,i)=>{
   const n=i+1;
   if(titles[n])add(panel,'h3','',titles[n]);
   const row=add(panel,'div','nmm-row'),body=add(row,'div');
   const line=add(body,'p');add(line,'strong','','Câu '+n+'. ');line.append(String(item.question||''));
   add(body,'p','nmm-answer','Bài làm của học sinh — '+(String(item.answer??'').trim()||'Chưa trả lời'));
   const hint=add(body,'p','nmm-ref','Máy chấm '+(auto[i]?'đúng':'sai'));
   const diff=add(hint,'span','nmm-changed',' · Giáo viên đã điều chỉnh');
   const tools=add(row,'div','nmm-options');tools.setAttribute('role','group');tools.setAttribute('aria-label','Chấm câu '+n);
   const yes=button(tools,'nmm-yes','Đúng',()=>change(true)), no=button(tools,'nmm-no','Sai',()=>change(false));
   function paint(){
    yes.setAttribute('aria-pressed',String(marks[i]));no.setAttribute('aria-pressed',String(!marks[i]));diff.hidden=marks[i]===auto[i];
   }
   function change(v){
    if(saving||marks[i]===v)return;
    marks[i]=v;paint();refresh();dirty();
   }
   paint();
  });
  const label=add(panel,'label','nmm-note','Nhận xét của giáo viên');
  const comment=add(label,'textarea');comment.rows=3;comment.maxLength=2000;comment.value=String(prev.comment??'');comment.oninput=dirty;
  const bar=add(panel,'div','nmm-save'),score=add(bar,'strong');
  const save=button(bar,'','Lưu điểm và nhận xét',async()=>{
   if(saving)return;
   saving=true;comment.disabled=true;buttons.forEach(b=>b.disabled=true);
   status.textContent='Đang lưu…';
   try{
    const response=await onSave({score:total(),correct:marks.slice(),comment:comment.value.trim()});
    if(response===false)throw new Error();
    status.textContent='Đã lưu điểm và nhận xét.';
   }catch{
    status.textContent='Chưa lưu được. Vui lòng kiểm tra kết nối và thử lại.';
   }finally{
    saving=false;comment.disabled=false;buttons.forEach(b=>b.disabled=false);
   }
  });
  const status=add(bar,'span','nmm-ref',Array.isArray(prev.correct)?'Đã chấm':'');status.setAttribute('role','status');
  function dirty(){status.textContent='Có thay đổi chưa lưu.'}
  function refresh(){current.textContent=score.textContent='Điểm giáo viên '+total()+'/'+size}
  refresh();
 };
})();
