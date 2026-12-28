const fs=require('fs');const vm=require('vm');const assert=require('assert/strict');
const source=fs.readFileSync(require('path').join(__dirname,'..','runner.js'),'utf8');
async function test(type,mode,missing=false){
 const p=type==='online'?'ctl00_ContentPlaceHolder1_':'ctl00_ContentPlaceHolder2_', d=type==='teacher'?'ddlTeacher':'cmb_courses';
 const fields=type==='teacher'?['q14','q15','q16']:type==='course'?['q9','q10','q11']:['comment'];
 const config={rating:'B',mode,autoSelect:true,comments:Object.fromEntries(fields.map(k=>[k,'My feedback.']))};
 const session={id:'t',active:true,type,config,completed:[],steps:0};
 const els=new Map(),radios=[],comments=[];let saved=0;
 const dropdown={value:'1',options:[{value:'1',text:'Entry one'},{value:'2',text:'Entry two'}],getAttribute:()=> 'handler',dispatchEvent(){}};
 els.set(p+d,dropdown);
 if(type==='teacher')els.set(p+'ddlCourse',{value:'c1',options:[{value:'c1',text:'Course 1'}],getAttribute:()=> 'handler',dispatchEvent(){}});
 for(let i=1;i<=({course:8,teacher:13,online:15}[type]);i++){
  const group=[];for(const v of ['A','B','C','D']){const r={name:p.replaceAll('_','$')+'q'+i,value:v,checked:false,click(){group.forEach(x=>x.checked=x===this)}};group.push(r);radios.push(r);}
 }
 fields.forEach((k,i)=>{if(missing&&i===0)return;const el={tagName:'TEXTAREA',value:'',maxLength:100,dispatchEvent(){}};els.set(p+(type==='online'?'customComment':k),el);comments.push(el);});
 els.set(p+'btnSave',{click(){saved++;dropdown.options=dropdown.options.filter(o=>o.value!==dropdown.value);dropdown.value=dropdown.options[0]?.value||'';}});
 const ctx={document:{getElementById:id=>els.get(id),querySelectorAll:s=>s.startsWith('input')?radios:comments,body:{innerText:''}},chrome:{runtime:{sendMessage:async m=>{if(m.action==='get')return {session:structuredClone(session)};if(m.action==='patch'){Object.assign(session,m.patch);return {ok:true};}return {ok:true};}}},Event:class {},setTimeout:f=>setTimeout(f,10),clearTimeout,Date,console};
 vm.runInNewContext(source,ctx);
 for(let i=0;i<100&&session.active;i++)await new Promise(r=>setTimeout(r,10));
 assert(!session.active);
 return {session,saved,checked:radios.filter(r=>r.checked).length,filled:comments.every(e=>e.value==='My feedback.')};
}
(async()=>{for(const type of ['course','teacher','online']){
 const r=await test(type,'fill');assert.match(r.session.status,/Filled/);assert.equal(r.saved,0);assert.equal(r.checked,{course:8,teacher:13,online:15}[type]);assert(r.filled);console.log(type,'fill PASS');
 const s=await test(type,'one');assert.equal(s.saved,1);assert.equal(s.session.status,'Completed');console.log(type,'submit PASS');
 }
 const c=await test('course','continuous');assert.equal(c.saved,2);assert.equal(c.session.status,'Completed');console.log('continuous PASS');
 const b=await test('teacher','one',true);assert.equal(b.saved,0);assert.equal(b.session.status,'Paused');console.log('missing field guard PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
