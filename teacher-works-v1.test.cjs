const assert=require('node:assert/strict');
require('./teacher-works-v1.js');const T=globalThis.TeacherWorksV1;
const w={title:'Test',unit:'Unit 1',prompt:'Original question',keyText:'1. A\n2. F\n3. hello',questions:[{type:'mc',text:'Q1',options:['A','B'],key:'A'},{type:'tf',text:'Q2',options:['True','False'],key:'False'},{type:'fill',text:'Q3',options:[],key:'hello\nhi'},{type:'manual',text:'Q4',options:[],key:'rubric'}]};
T.validate(w);
assert.deepEqual(T.totals(w.questions,['a','False',' HI ','writing'],{3:0.75}).map(x=>x.mark),[1,1,1,0.75]);
assert.equal(T.totals(w.questions,['B','True','bad','essay'])[3].mark,null);
assert.equal(T.totals(w.questions,['B','True','bad','essay'])[0].mark,0);
const publicDoc=T.publicPart(w);assert.equal(publicDoc.questions.some(q=>'key' in q),false);assert.equal('keyText' in publicDoc,false);
assert.deepEqual(T.applyNumberedKey(w),[[0,'A'],[1,'False'],[2,'hello']]);
assert.throws(()=>T.validate({...w,questions:[{type:'mc',text:'Q',options:['A','B'],key:'C'}]}));
assert.throws(()=>T.validate({...w,questions:[{type:'fill',text:'Q',key:'',options:[]}]}));
assert.throws(()=>T.validate({...w,questions:[]}));
console.log('PASS: answer alternatives, MC, true/false, fill, manual, separated keys, key import, incomplete/invalid data');
for(const keyText of ["1. A 2. F 3. hello","1. A; 2. F; 3. hello","Câu 1: A\nCâu 2: Sai\nCâu 3: hello"]){
 assert.deepEqual(T.applyNumberedKey({...w,keyText}),[[0,"A"],[1,"False"],[2,"hello"]]);
}
assert.deepEqual(T.applyNumberedKey({...w,keyText:"1. A; 1. B"}),[]);
assert.equal(T.parseSubmission('{}',w.questions),null);
assert.equal(T.parseSubmission('[1,2,3,4]',w.questions),null);
assert.equal(T.parseSubmission('["C","False","hi","essay"]',w.questions),null);
assert.deepEqual(T.parseSubmission('["A","False","hi","essay"]',w.questions),['A','False','hi','essay']);
console.log("PASS: keys on one line, separators, duplicate keys, invalid submission, result structure");
