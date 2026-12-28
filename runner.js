(() => {
 if(globalThis.__qeRunner){globalThis.__qeRunner.kick();return;}
 let busy=false,timer=null;
 const rpc=m=>chrome.runtime.sendMessage(m);
 const later=(ms=1500)=>{clearTimeout(timer);timer=setTimeout(run,ms);};
 const byId=id=>document.getElementById(id);
 const types={
   course:{prefix:"ctl00_ContentPlaceHolder2_", dropdown:"cmb_courses", fields:["q9","q10","q11"]},
   teacher:{prefix:"ctl00_ContentPlaceHolder2_", dropdown:"ddlTeacher", child:"ddlCourse", fields:["q14","q15","q16"]},
   online:{prefix:"ctl00_ContentPlaceHolder1_", dropdown:"cmb_courses", fields:["comment"]}
 };
 const options=el=>el?Array.from(el.options).filter(o=>!o.disabled&&!o.hidden&&o.value.trim()&&!["0","-1"].includes(o.value)&&!/^\s*(--+|please select|select\b|choose\b)/i.test(o.text)): [];
 const selected=el=>options(el).find(o=>o.value===el.value);
 const code=(type,first,second="")=>JSON.stringify([type,first,second]);
 const available=(el,value)=>options(el).some(o=>o.value===value);
 const success=()=>/\b(saved successfully|successfully saved|submitted successfully|successfully submitted|evaluation (?:has been )?(?:saved|submitted)|feedback (?:has been )?(?:saved|submitted))\b/i.test(document.body?.innerText||"");
 const fieldOK=el=>el&&!el.disabled&&!el.readOnly&&(el.tagName==="TEXTAREA"||(el.tagName==="INPUT"&&["text","search"].includes(el.type)));
 const fill=(el,val)=>{
    if(!fieldOK(el)||typeof val!=="string"||!val.trim()||(el.maxLength>=0&&val.length>el.maxLength))return false;
    el.value=val;el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));return el.value===val;
 };
 async function run(){
   if(busy)return;busy=true;
   try{
     const {session:s}=await rpc({action:"get"})||{};
     if(!s?.active)return;
     const patch=p=>rpc({action:"patch",sessionId:s.id,patch:p});
     const stop=(status,detail)=>patch({active:false,status,detail});
     const t=types[s.type];if(!t)return stop("Stopped","Unknown evaluation type.");
     const {prefix}=t, main=byId(prefix+t.dropdown), child=t.child?byId(prefix+t.child):null;
     if(!main)return stop("Paused","Open the matching evaluation page and start again. The portal may have navigated to a home page.");
     if(s.steps>=150)return stop("Paused","Safety limit reached. Review the portal and start a new session.");
     const select=async (el,opt,name)=>{
       if(!s.config.autoSelect)return stop("Paused","Select a teacher/course manually and start again.");
       if(el.value===opt.value)return;
       const res=await patch({status:"Selecting",detail:opt.text,steps:s.steps+1});if(!res?.ok)return;
       el.value=opt.value;
       const handler=el.getAttribute("onchange");
       el.dispatchEvent(new Event("input",{bubbles:true}));
       el.dispatchEvent(new Event("change",{bubbles:true}));
       if(!handler){
         const r=await rpc({action:"postback",sessionId:s.id,target:prefix.replaceAll("_","$")+name});
         // Some portals use JS event listeners rather than inline __doPostBack.
         if(!r?.ok){later(2400);return;}
       }
       later(2400);
     };
     let current=selected(main), sub=selected(child);
     let completed=s.completed||[];
     if(s.pending){
       const p=s.pending;
       const removed=!available(main,p.first)||(t.child&&current?.value===p.first&&child&&!available(child,p.second)&&options(child).length>0);
       const confirmed=removed||(!p.hadSuccess&&success());
       if(!confirmed){
         const remaining=6000-(Date.now()-p.time);
         if(remaining>0){later(Math.min(1500,remaining));return;}
         return stop("Submission unconfirmed","The last save was clicked, but success could not be verified. Check the portal before restarting.");
       }
       completed=[...new Set([...completed,p.key])];
       const r=await patch({pending:null,completed,status:"Saved",detail:completed.length+" confirmed in this session."});
       if(!r?.ok)return;
       if(s.config.mode!=="continuous")return stop("Completed","One evaluation submitted and confirmed.");
     }
     if(!options(main).length)return stop("Completed",completed.length+" confirmed; no available entries.");
     const attempted= (a,b="")=>completed.includes(code(s.type,a,b));
     if(!current){
       const next=options(main).find(o=>t.child?!completed.includes("teacherDone:"+o.value):!attempted(o.value));
       if(!next)return stop("Completed",completed.filter(x=>!x.startsWith("teacherDone:")).length+" confirmed; no remaining entries.");
       return select(main,next,t.dropdown);
     }
     if(t.child){
       if(!child)return stop("Paused","Course dropdown not found for selected teacher.");
       const nextCourse=options(child).find(o=>!attempted(current.value,o.value));
       if(!nextCourse){
         if(!options(child).length&&!completed.some(x=>x.startsWith("[")&&JSON.parse(x)[1]===current.value))return stop("Paused","No courses loaded for this teacher. Check the portal.");
         completed=[...new Set([...completed,"teacherDone:"+current.value])];
         const r=await patch({completed});if(!r?.ok)return;
         const nextTeacher=options(main).find(o=>o.value!==current.value&&!completed.includes("teacherDone:"+o.value));
         if(!nextTeacher)return stop("Completed",completed.filter(x=>!x.startsWith("teacherDone:")).length+" confirmed; no remaining teacher/course pairs.");
         return select(main,nextTeacher,t.dropdown);
       }
       if(!sub||attempted(current.value,sub.value))return select(child,nextCourse,t.child);
     }else if(attempted(current.value)){
       const next=options(main).find(o=>!attempted(o.value));
       if(!next)return stop("Completed",completed.length+" confirmed; no remaining entries.");
       return select(main,next,t.dropdown);
     }
     const targetKey=code(s.type,current.value,sub?.value||"");
     const groups=new Map();
     const namePrefix=prefix.replaceAll("_","$")+"q";
     for(const radio of document.querySelectorAll('input[type="radio"]')){
       if(!radio.name.startsWith(namePrefix)||!/^\d+$/.test(radio.name.slice(namePrefix.length))||radio.disabled)continue;
       if(!groups.has(radio.name))groups.set(radio.name,[]);
       groups.get(radio.name).push(radio);
     }
     if(!groups.size)return stop("Paused","No rating questions found. Wait until the form loads, then start again.");
     const ratings=[...groups.values()].map(g=>g.find(r=>r.value===s.config.rating));
     if(ratings.some(r=>!r))return stop("Paused","At least one rating group lacks the selected option. Nothing was submitted.");
     const fields=[];
     for(const q of t.fields){
       let el;
       if(q==="comment"){
         el=byId(prefix+"q20");
         if(!fieldOK(el)){
           const candidates=[...document.querySelectorAll('textarea[id^="'+prefix+'"]')].filter(fieldOK);
           if(candidates.length!==1)return stop("Paused","Could not uniquely identify the online comments field.");
           el=candidates[0];
         }
       }else el=byId(prefix+q);
       const v=s.config.comments[q];
       if(!fieldOK(el)||typeof v!=="string"||!v.trim()||(el.maxLength>=0&&v.length>el.maxLength))return stop("Paused","Missing, invalid or too-long answer for "+q+". Verify the field ID and comments.");
       fields.push([el,v]);
     }
     const save=byId(prefix+"btnSave");
     if(s.config.mode!=="fill"&&(!save||save.disabled))return stop("Paused","Save button missing or disabled; no submission made.");
     ratings.forEach(r=>{if(!r.checked)r.click();});
     if(ratings.some(r=>!r.checked)||fields.some(([el,v])=>!fill(el,v)))return stop("Paused","Some answers could not be applied. Review the page.");
     const detail=current.text+(sub?" / "+sub.text:"")+" · "+ratings.length+" ratings, "+fields.length+" comments";
     if(s.config.mode==="fill")return stop("Filled — review and save",detail);
     const r=await patch({pending:{key:targetKey,first:current.value,second:sub?.value||"",time:Date.now(),hadSuccess:success()},status:"Submitting",detail,steps:s.steps+1});
     if(!r?.ok)return;
     save.click();later(1600);
   }catch(e){
     try{const {session:s}=await rpc({action:"get"})||{};if(s?.active)await rpc({action:"patch",sessionId:s.id,patch:{active:false,status:"Paused",detail:e.message}});}catch{}
   }finally{busy=false;}
 }
 globalThis.__qeRunner={kick:()=>later(80)};
 later(80);
})();
