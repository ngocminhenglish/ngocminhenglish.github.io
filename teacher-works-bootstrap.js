(function(){
 if(!globalThis.TeacherWorksV1)return;
 const groups=()=>(cloud.classes||[]).filter(c=>!nmIntakeClass(c));
 const staff=()=>!!auth?.currentUser?.uid&&isStaff();
 const profile=()=>{if(!auth?.currentUser?.uid||staff())return null;return isStudent()&&!nmIntakeName(enrollment.className)?enrollment:null};
 const identity=()=>{
  if(staff())return 'staff:'+auth.currentUser.uid;
  const p=profile();
  return p?.classId&&p?.studentId?'student:'+auth.currentUser.uid+':'+p.classId+':'+p.studentId:'';
 };
 let checked=null;
 function mount(){
  const uid=identity();
  if(!uid||!api||!db){checked=null;return null}
  const teacher=staff();
  if(teacher?!['library','category','builder','classes','classDetail','dashboard'].includes(current):current!=='myAssignments')return null;
  let cid=profile()?.classId;
  if(teacher){
   const live=groups().filter(c=>c.active&&!c.archived);
   cid=(live.find(c=>c.id===cloud.classId)||live[0])?.id;
  }
  if(!cid)return null;
  if(!checked||checked.uid!==uid||checked.cid!==cid||Date.now()>=checked.retryAt){
   const slot=checked={uid,cid,allowed:false,retryAt:Infinity};
   const q=api.query(api.collection(db,'classes',cid,'teacherAssignmentsV1'),api.where('active','==',true),api.limit(1));
   api.getDocsFromServer(q).then(()=>{slot.allowed=true}).catch(()=>{slot.retryAt=Date.now()+60000});
  }
  return checked.allowed?app:null;
 }
 globalThis.TeacherWorksV1.install({
  root:'classes',services:()=>({F:api,db}),identity,staff,classes:groups,mount,
  selected:()=>cloud.classId,
  folders:()=>current==='library'?[...app.querySelectorAll('.class-section .subject-grid')].map(host=>{const cat=host.querySelector('[data-course-mode]')?.dataset.courseMode?.split('|')[0];return {host,program:cats.find(c=>c.id===cat)?.name}}).filter(x=>x.program):current==='category'?[{host:app,program:cats.find(c=>c.id===courseId)?.name}]:[],
  roster:async cid=>(await api.getDocsFromServer(api.collection(db,'classes',cid,'students'))).docs.map(d=>({id:d.id,name:d.data().name,removed:!!d.data().archived})),
  student:()=>{const p=profile();return p?{cid:p.classId,sid:p.studentId,name:p.name,className:p.className}:null},
  examRunning:()=>!!integrity?.running||current==='quiz'
 });
})();
