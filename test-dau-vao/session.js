'use strict';
window.makeEntranceSession=function({api,db,uid,sid,cid,aid,name,className,title,paper,storage,total=40}){
 if(![20,40].includes(total)||(paper.count!=null&&paper.count!==total))throw Error('Số câu không khớp với đề kiểm tra.');
 const base=['classes',cid,'assignments',aid],task=api.doc(db,...base),att=api.doc(db,...base,'attempts',sid),res=api.doc(db,...base,'results',sid);
 const key=['nm.intake1',uid,cid,aid,sid].join(':');
 let current=null,working=false,pending=null;
 const write=()=>storage.setItem(key,JSON.stringify(current));
 const read=()=>JSON.parse(storage.getItem(key)||'null');
 function valid(a){return a?.status==='inProgress'&&a.ownerUid===uid&&a.beganAt?.toMillis()===current.stamp}
 async function start(){
  if(working||pending)return false;
  storage.setItem(key+'.check','1');storage.removeItem(key+'.check');
  const ok=await api.runTransaction(db,async tx=>{
   const t=await tx.get(task),a=await tx.get(att);
   if(!t.data()?.active||t.data().total!==total||t.data().title!==title||(a.exists()&&a.data().status!=='ready'))return false;
   tx.set(att,{name,className,title,status:'inProgress',ownerUid:uid,beganAt:api.serverTimestamp(),reason:'',flaggedAt:null});return true;
  });
  if(!ok)return false;
  const a=(await api.getDocFromServer(att)).data();
  if(a?.status!=='inProgress'||a.ownerUid!==uid)return false;
  current={start:Date.now(),stamp:a.beganAt.toMillis(),answers:Array(total).fill('')};write();working=true;return true;
 }
 function change(a){if(!working||current.reason)return;current.answers=a.slice();write()}
 async function send(){
  const {score,items}=await paper.grade(current.answers);
  const detail=items.map((q,index)=>({...q,...(index===0?{exitReason:current.reason}:{})}));
  if(detail.length!==total||!Number.isInteger(score)||score<0||score>total)throw Error('Kết quả không khớp với đề kiểm tra.');
  const real={name,className,title,studentId:sid,score,total,date:api.serverTimestamp(),minutes:Math.max(1,Math.min(10080,Math.ceil((current.end-current.start)/60000))),detail};
  const result=await api.runTransaction(db,async tx=>{
   const prior=await tx.get(res);if(prior.exists())return prior.data();
   const a=await tx.get(att),taskSnap=await tx.get(task);
   if(!valid(a.data())||!taskSnap.data()?.active||taskSnap.data().total!==total||taskSnap.data().title!==title)throw Error('Phiên không còn hiệu lực.');
   tx.set(res,real);tx.update(att,{status:'submitted',submittedAt:api.serverTimestamp()});return real;
  });
  storage.removeItem(key);return result;
 }
 function finish(reason){
  if(pending)return pending;
  if(!current)return Promise.resolve(null);
  working=false;
  if(!current.reason){current.reason=reason;current.end=Date.now();try{write()}catch{}}
  pending=send().catch(e=>{pending=null;throw e});return pending;
 }
 async function recover(){
  if(working)return null;
  if(pending)return pending;
  current=read();if(!current)return null;
  const a=(await api.getDocFromServer(att)).data();
  if(!valid(a)){storage.removeItem(key);return null}
  return finish('interrupted');
 }
 return {start,change,finish,recover,hasPending:()=>!!read()};
};
