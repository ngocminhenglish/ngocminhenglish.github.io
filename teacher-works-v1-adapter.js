(function(){
 globalThis.TeacherWorksV1.install({
 root:'classes',services:()=>({F:api,db}),
 identity:()=>isStaff()&&auth?.currentUser?.uid?'staff:'+auth.currentUser.uid:isStudent()?'student:'+auth.currentUser.uid+':'+enrollment.classId+':'+enrollment.studentId:'',
 staff:()=>isStaff(),classes:()=>cloud.classes.filter(c=>!nmIntakeClass(c)),selected:()=>cloud.classId,
 roster:async cid=>(await api.getDocsFromServer(api.collection(db,'classes',cid,'students'))).docs.map(d=>({id:d.id,name:d.data().name})),
 student:()=>isStudent()&&!nmIntakeName(enrollment.className)?{cid:enrollment.classId,sid:enrollment.studentId,name:enrollment.name,className:enrollment.className}:null,
 examRunning:()=>!!integrity?.running||current==='quiz',
 mount:()=>isStaff()&&['library','category','builder','classes','classDetail','dashboard'].includes(current)?app:isStudent()&&current==='myAssignments'?app:null
 });
})();
