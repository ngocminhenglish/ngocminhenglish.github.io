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
  folders:()=>{
   const slots=[];
   const add=(host,program,before)=>{if(host&&program&&!slots.some(x=>x.program===program))slots.push({host,program,before});};
   const name=id=>cats.find(c=>c.id===id)?.name;
   const insert=host=>{const header=host?.querySelector(':scope > .course-heading, :scope > .page-heading');return header?.nextElementSibling||host?.firstElementChild};
   if(current==='library'){
    for(const host of app.querySelectorAll('.class-section .subject-grid')){
     const cat=host.querySelector('[data-course-mode]')?.dataset.courseMode?.split('|')[0];
     add(host,name(cat));
    }
    const cat=selectedCourse==='prestarters'&&libraryGroup==='cambridge'?'grade2':selectedCourse;
    const host=app.querySelector('#courses');add(host,name(cat),host?.firstElementChild);
   }else if(current==='category'){
    const host=app;add(host,name(libraryGroup==='cambridge'&&cats.some(c=>c.id===selectedCourse)?selectedCourse:courseId),insert(host));
   }else if(current==='classDetail'){
    const c=groups().find(g=>g.id===cloud.classId);add(app,c?.program,insert(app));
   }
   return slots;
  },
  roster:async cid=>(await api.getDocsFromServer(api.collection(db,'classes',cid,'students'))).docs.map(d=>({id:d.id,name:d.data().name,removed:!!d.data().archived})),
  student:()=>{const p=profile();return p?{cid:p.classId,sid:p.studentId,name:p.name,className:p.className}:null},
  examRunning:()=>!!integrity?.running||current==='quiz'
 });
})();
