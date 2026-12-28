const key=id=>"qeSession:"+id;
const get=async id=>(await chrome.storage.local.get(key(id)))[key(id)];
const save=async(id,s)=>chrome.storage.local.set({[key(id)]:s});
const safeOrigin=url=>{try{return new URL(url).origin;}catch{return "";}};
async function inject(id){
 const s=await get(id); if(!s?.active)return;
 const t=await chrome.tabs.get(id);
 if(safeOrigin(t.url)!==s.origin){await save(id,{...s,active:false,status:"Stopped",detail:"Tab left the permitted portal."});return;}
 try{await chrome.scripting.executeScript({target:{tabId:id},files:["runner.js"]});}
 catch(e){await save(id,{...s,active:false,status:"Paused",detail:"Could not access page: "+e.message});}
}
chrome.tabs.onUpdated.addListener((id,change)=>{if(change.status==="complete")inject(id).catch(()=>{});});
chrome.tabs.onRemoved.addListener(id=>chrome.storage.local.remove(key(id)));
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
 (async()=>{
   const id=sender.tab?.id??m.tabId;
   if(!Number.isInteger(id))return {ok:false,error:"Invalid tab."};
   const s=await get(id);
   if(m.action==="status")return {session:s};
   if(m.action==="start"&&!sender.tab){
     if(s?.active)return {ok:false,error:"Stop the existing session first."};
     const t=await chrome.tabs.get(id);if(safeOrigin(t.url)!==m.origin)return {ok:false,error:"Portal changed."};
     if(!["course","teacher","online"].includes(m.type))return {ok:false,error:"Unknown form."};
     await save(id,{id:crypto.randomUUID(),origin:m.origin,type:m.type,config:m.config,active:true,status:"Starting",detail:"Looking for evaluation form.",completed:[],pending:null,steps:0});
     await inject(id);return {ok:true};
   }
   if(m.action==="stop"&&!sender.tab){if(s)await save(id,{...s,active:false,status:"Stopped",detail:"No further submissions will be initiated."});return {ok:true};}
   if(!sender.tab||!s||safeOrigin(sender.url)!==s.origin)return {ok:false};
   if(m.action==="get")return {session:s};
   if(m.action==="patch"){
     if(!s.active||s.id!==m.sessionId)return {ok:false};
     await save(id,{...s,...m.patch});return {ok:true};
   }
   if(m.action==="postback"){
     if(!s.active||s.id!==m.sessionId)return {ok:false};
     const allowed=["ctl00$ContentPlaceHolder2$ddlTeacher","ctl00$ContentPlaceHolder2$ddlCourse","ctl00$ContentPlaceHolder2$cmb_courses","ctl00$ContentPlaceHolder1$cmb_courses"];
     if(!allowed.includes(m.target))return {ok:false};
     const out=await chrome.scripting.executeScript({target:{tabId:id},world:"MAIN",func:(target)=>{if(typeof window.__doPostBack!=="function")return false;window.__doPostBack(target,"");return true;},args:[m.target]});
     return {ok:out[0]?.result===true};
   }
   return {ok:false,error:"Unknown action."};
 })().then(reply,e=>reply({ok:false,error:e.message}));return true;
});
