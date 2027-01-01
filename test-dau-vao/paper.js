// Bài Test đầu vào • Tiểu học và THCS • Ngọc Minh
window.nmBuildPaper=function(data){
 'use strict';
 const {questions,story,checks}=data;
 const count=questions.length,primary=count===20;
 const prefix=primary?'nm-primary-1|':'nm-thcs-1|';
 const twoBlanks=n=>!primary&&n===9;
 const text=v=>typeof v==='string'?v.slice(0,240):'';
 const norm=v=>text(v).trim().toLowerCase().replace(/[‘’ʼ`]/g,"'").replace(/\s+/g,' ').replace(/[.?!]$/,'').trim();
 const split=(s,sep)=>{const a=text(s).split(sep);return [a.length>1?a.shift().trim():'',a.join(sep).trim()]};
 const repair=n=>n<=4||(!primary&&n>=21&&n<=28);
 const complete=(n,v)=>{
  if(repair(n)||twoBlanks(n))return split(v,twoBlanks(n)?'|':'→').every(Boolean);
  if(questions[n-1][2].length)return /^[A-D]$/i.test(norm(v));
  return !!norm(v);
 };
 const missing=a=>questions.filter(([n])=>!complete(n,a?.[n-1])).map(([n])=>n);
 async function grade(answers){
  const items=await Promise.all(questions.map(async ([number,question,options],i)=>{
   const raw=text(answers?.[i]).trim();
   let answer=raw, candidate=norm(raw), correct=false;
   if(options.length&&/^[A-D]$/i.test(raw))answer=raw.toUpperCase()+'. '+options[raw.toUpperCase().charCodeAt(0)-65];
   if(twoBlanks(number))answer=split(raw,'|').map(x=>x||'___').join(' … ');
   if(repair(number)&&raw)answer=split(raw,'→').map(x=>x||'___').join(' → ');
   if(complete(number,raw)){
    if(repair(number)||twoBlanks(number)){
     const sep=twoBlanks(number)?'|':'→';
     candidate=split(raw,sep).map(norm).join(' '+sep+' ');
    }
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(prefix+number+'|'+candidate));
    correct=checks[i].includes(btoa(String.fromCharCode(...new Uint8Array(digest))));
   }
   return {number,question,answer:raw?answer:'',correct};
  }));
  return {score:items.filter(x=>x.correct).length,items};
 }
 const css=`
 .nme-paper {--fg:var(--forest,#29493b);--ac:var(--wine,#763345);--edge:var(--line,#e0d5c5);color:var(--ink,#342b25);font-size:16px;min-width:0;line-height:1.6}
 .nme-paper section {margin:19px 0;padding:0 20px;border:1px solid var(--edge);background:#fffdf9ed;border-radius:16px}
 .nme-paper section>h3 {margin:0;padding:14px 0 5px;color:var(--fg);font-size:18px;line-height:1.4;text-align:left}
 .nme-paper .nme-note {color:#65594f;font-size:14px;line-height:1.6;margin:0 0 12px}
 .nme-paper .nme-q {display:grid;grid-template-columns:2.35rem minmax(0,1fr);padding:15px 0;gap:5px;border-top:1px solid var(--edge);scroll-margin-top:130px}
 .nme-paper .nme-id {display:inline-grid;place-items:center;background:#f3e8d7;color:#65472e;border-radius:10px;min-width:31px;height:31px;width:max-content;padding:0 3px;font-weight:750;font-size:14px;line-height:1.2;vertical-align:middle}
 .nme-paper .nme-done>.nme-id {background:var(--fg);color:white}
 .nme-paper input[type=text] {display:inline-block;margin:4px 2px;max-width:100%;width:11.5em;min-width:0;height:40px;padding:5px 9px;border-radius:8px;border:1px solid #b8a68d;color:#252e27;background:#fff;font:inherit;font-size:16px;vertical-align:middle}
 .nme-paper input[type=text]:focus {outline:2px solid var(--fg);outline-offset:1px}
 .nme-paper button.nme-word {appearance:none;min-height:35px;height:auto;margin:0;padding:3px 4px;border:0;border-radius:5px;vertical-align:baseline;background:none;color:inherit;font:inherit;cursor:pointer;touch-action:manipulation}
 .nme-paper button.nme-word[aria-pressed=true] {background:#fae9ec;color:var(--ac);text-decoration:underline 2px;text-underline-offset:4px}
 .nme-paper .nme-repair {display:flex;align-items:center;flex-wrap:wrap;gap:3px 10px;margin:5px 0 0;color:#67574d;font-size:14px}
 .nme-paper .nme-repair input[type=text] {margin:0;width:min(100%,16rem)}
 .nme-paper .nme-opt {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:8px;margin-top:10px}
 .nme-paper .nme-opt label {border:1px solid #d8cdbc;border-radius:10px;display:flex;min-height:45px;align-items:center;gap:7px;padding:8px 10px;color:inherit;background:white;cursor:pointer;font:inherit;line-height:1.4}
 .nme-paper .nme-opt label:has(:checked) {border-color:var(--fg);background:#e8f2eb;box-shadow:inset 0 0 0 1px var(--fg)}
 .nme-paper .nme-opt input {appearance:auto;margin:0;flex:none;width:17px;height:17px;accent-color:var(--fg)}
 .nme-paper .nme-read {border-top:1px solid var(--edge);padding:14px 0;line-height:2.1;margin:0}
 .nme-paper .nme-blank {display:inline-block;vertical-align:baseline;max-width:100%;scroll-margin-top:130px}
 .nme-paper .nme-blank input {width:min(11em,calc(100% - 42px));margin:4px 4px}
 @media(max-width:620px){
  .nme-paper section {padding:0 12px}
  .nme-paper .nme-q {grid-template-columns:1.95rem minmax(0,1fr);gap:6px}
  .nme-paper .nme-id {min-width:28px;height:28px}
  .nme-paper .nme-opt {grid-template-columns:1fr}
  .nme-paper button.nme-word {min-height:40px}
 }
 `;
 function render(container,initialAnswers,onChange){
  if(!document.getElementById('nm-entrance-paper-css')){
   const s=document.createElement('style');s.id='nm-entrance-paper-css';s.textContent=css;document.head.append(s);
  }
  const answers=questions.map(([n])=>text(initialAnswers?.[n-1]));
  const el=(tag,parent,cls,content)=>{
   const e=document.createElement(tag);if(cls)e.className=cls;
   if(content!=null)e.textContent=content;
   if(parent)parent.append(e);return e;
  };
  const root=el('div',null,'nme-paper');
  function start(title,note){
   const sect=el('section',root);
   el('h3',sect,'',title);el('p',sect,'nme-note',note);
   return sect;
  }
  function bind(parent,n,inline=false){
   const node=el(inline?'span':'div',parent,inline?'nme-blank':'nme-q');
   node.dataset.nmQ=n;
   const paint=()=>node.classList.toggle('nme-done',complete(n,answers[n-1]));
   el('span',node,'nme-id',n);paint();
   const body=inline?node:el('div',node);
   return {body,save:v=>{answers[n-1]=v;paint();onChange?.(answers.slice())}};
  }
  function field(parent,n,value,save,extra=''){
   const input=el('input',parent);
   input.type='text';input.maxLength=85;input.spellcheck=false;input.lang='en';input.value=value;
   input.autocomplete='off';input.setAttribute('autocorrect','off');input.autocapitalize='none';
   input.setAttribute('aria-label','Câu '+n+extra);
   input.oninput=()=>save(input.value);
   return input;
  }
  function correction(body,n,question,raw,save){
   const [mark,replacement]=split(raw,'→');
   const marked=mark.split(' ').filter(Boolean);
   const words=el('div',body),buttons=[];
   const row=el('label',body,'nme-repair','Sửa thành');
   const input=field(row,n,replacement,update,', dạng đúng');
   function update(){
    const original=buttons.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.textContent).join(' ');
    save((original||input.value.trim())?original+' → '+input.value:'');
   }
   const parts=question.split(/([A-Za-z]+(?:['’][A-Za-z]+)*)/);
   for(let k=0;k<parts.length;k++){
    if(k%2===0){words.append(parts[k]);continue}
    const b=el('button',words,'nme-word',parts[k]);b.type='button';
    const pos=marked.findIndex(w=>norm(w)===norm(parts[k]));
    b.setAttribute('aria-pressed',String(pos!==-1));if(pos!==-1)marked.splice(pos,1);
    b.onclick=()=>{b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));update()};
    buttons.push(b);
   }
  }
  function row(sect,n){
   const [,question,options]=questions[n-1],raw=answers[n-1];
   const {body,save}=bind(sect,n);
   if(repair(n))return correction(body,n,question,raw,save);
   if(options.length){
    el('div',body,'',question);
    const grid=el('div',body,'nme-opt');grid.setAttribute('role','radiogroup');grid.setAttribute('aria-label','Câu '+n);
    options.forEach((v,i)=>{
     const label=el('label',grid),input=el('input',label),letter='ABCD'[i];
     input.type='radio';input.name='nme-opt-'+n;input.value=letter;input.checked=raw===letter;
     input.onchange=()=>{if(input.checked)save(letter)};
     el('b',label,'',letter+'.');el('span',label,'',v);
    });
    return;
   }
   const pieces=question.split('____'),fields=twoBlanks(n)?split(raw,'|'):[raw];
   pieces.forEach((piece,k)=>{
    body.append(piece);
    if(k<fields.length)field(body,n,fields[k],v=>{
     fields[k]=v;save(fields.some(x=>x.trim())?fields.join(' | '):'');
    },twoBlanks(n)?', chỗ trống '+(k+1):'');
   });
  }
  const fix='Chạm vào từng từ sai để gạch chân, rồi viết dạng đúng vào ô bên dưới. Chạm lại để bỏ chọn.';
  const choice='Chọn một đáp án A, B, C hoặc D cho mỗi câu.';
  let section=start('I. Tìm và sửa lỗi sai',fix);
  for(let n=1;n<=4;n++)row(section,n);
  section=start('II. Chia động từ trong ngoặc','Điền dạng đúng của động từ.'+(primary?'':' Câu 9 có hai chỗ trống.'));
  for(let n=5;n<=12;n++)row(section,n);
  section=start('III. Chọn đáp án đúng',choice);
  for(let n=13;n<=20;n++)row(section,n);
  if(primary){container.replaceChildren(root);return}
  section=start('IV. Tìm và sửa lỗi sai',fix);
  for(let n=21;n<=28;n++)row(section,n);
  section=start('V. Chia động từ theo ngữ cảnh','Đọc đoạn văn và điền dạng đúng của các động từ trong ngoặc.');
  for(const para of story){
   const p=el('p',section,'nme-read');
   para.split(/\((\d+)\) ____/).forEach((part,k)=>{
    if(k%2===0){p.append(part);return}
    const n=Number(part),{body,save}=bind(p,n,true);
    field(body,n,answers[n-1],save);
   });
  }
  section=start('VI. Chọn đáp án đúng',choice);
  for(let n=37;n<=40;n++)row(section,n);
  container.replaceChildren(root);
 }
 return Object.freeze({render,grade,missing,filled:a=>count-missing(a).length,count});
};
