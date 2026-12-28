const defaults = {
 course: {rating:"A", mode:"fill", autoSelect:true, comments:{q9:"Clear explanations and practical examples.",q10:"More practical exercises and interactive sessions.",q11:"Yes, I would prefer the same teacher."}},
 teacher:{rating:"A", mode:"fill", autoSelect:true, comments:{q14:"Clear explanations, strong subject knowledge and helpful guidance.",q15:"More practical examples and interactive classroom activities.",q16:"Yes, I would like to take another course with this instructor."}},
 online:{rating:"A", mode:"fill", autoSelect:true, comments:{comment:"Good online teaching and clear explanations."}}
};
const labels={course:{q9:"What worked best?",q10:"Suggested improvements",q11:"Same teacher next semester?"},teacher:{q14:"Instructor's key strengths",q15:"One area to improve",q16:"Take another course with this instructor?"},online:{comment:"Comments"}};
let config, type="course", tab, origin;
const $=id=>document.getElementById(id);
function setStatus(status,detail=""){ $("status").textContent=status; $("details").textContent=detail; }
function capture(){
 if(!config)return;
 const c=config[type]; c.rating=document.querySelector('input[name="rating"]:checked').value;
 c.mode=$("mode").value; c.autoSelect=$("autoSelect").checked;
 document.querySelectorAll("textarea[data-field]").forEach(el=>c.comments[el.dataset.field]=el.value);
 chrome.storage.local.set({qeConfig:config});
}
function render(){
 document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.type===type));
 const c=config[type]; document.querySelector('input[name="rating"][value="'+c.rating+'"]').checked=true;
 $("mode").value=c.mode; $("autoSelect").checked=c.autoSelect; $("confirmed").checked=false;
 $("comments").replaceChildren();
 Object.entries(labels[type]).forEach(([key,label])=>{
   const wrap=document.createElement("div"), l=document.createElement("label"), count=document.createElement("span"), ta=document.createElement("textarea");
   ta.id="field-"+key; ta.dataset.field=key; ta.maxLength=100; ta.rows=2; ta.value=c.comments[key]||"";
   l.htmlFor=ta.id; l.textContent=label; count.className="counter"; count.textContent=ta.value.length+"/100"; l.append(count);
   ta.addEventListener("input",()=>{count.textContent=ta.value.length+"/100"; $("confirmed").checked=false; capture();});
   wrap.append(l,ta); $("comments").append(wrap);
 });
}
async function refresh(){
 if(!tab)return;
 const result=await chrome.runtime.sendMessage({action:"status",tabId:tab.id});
 if(result?.session){const s=result.session; setStatus(s.status||"Ready",s.detail||""); $("stop").disabled=!s.active;}
 else {$("stop").disabled=true;}
}
(async()=>{
 const stored=await chrome.storage.local.get("qeConfig"); config=structuredClone(defaults);
 for(const k of Object.keys(config)){const v=stored.qeConfig?.[k]; if(v) config[k]={...config[k],...v,comments:{...config[k].comments,...v.comments}};}
 [tab]=await chrome.tabs.query({active:true,currentWindow:true});
 try{const url=new URL(tab.url); if(!["http:","https:"].includes(url.protocol)) throw Error(); origin=url.origin; $("site").textContent=url.host;}catch{$("site").textContent="Open your university portal first"; $("start").disabled=true;}
 render(); await refresh();
 document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{capture();type=b.dataset.type;render();});
 document.querySelectorAll('input[name="rating"],#mode,#autoSelect').forEach(el=>el.addEventListener("change",()=>{$("confirmed").checked=false;capture();}));
 $("start").onclick=async()=>{
   capture();
   if(!$("confirmed").checked){setStatus("Confirmation required","Confirm that the configured feedback is accurate before starting.");return;}
   if(Object.values(config[type].comments).some(v=>!v.trim())){setStatus("Comments required","Enter feedback for each comment field.");return;}
   $("start").disabled=true;
   try{
     const pattern=new URL(origin).protocol+"//"+new URL(origin).hostname+"/*";
     if(!await chrome.permissions.request({origins:[pattern]})){setStatus("Permission declined","Grant access to your portal to use this extension.");return;}
     const res=await chrome.runtime.sendMessage({action:"start",tabId:tab.id,origin,type,config:config[type]});
     if(!res?.ok)throw Error(res?.error||"Unable to start.");
     await refresh();
   }catch(e){setStatus("Unable to start",e.message);}finally{$("start").disabled=false;}
 };
 $("stop").onclick=async()=>{await chrome.runtime.sendMessage({action:"stop",tabId:tab.id});await refresh();};
 setInterval(()=>refresh().catch(()=>{}),1200);
})();
