/* RiseOne 2027 operating plan — admin-only Supabase sync, additive module. */
(function(){
 "use strict";
 if(!window.S||!window.shell||!window.go||!window.sb)return;
 var KEY="riseone_2027_operating_plan_v1", ROW_ID="riseone-2027-plan";
 var plan={months:{},weekly:{},notes:""}, cloudLoaded=false, loading=false, loadFailed=false, syncStatus="Not yet synced", saveTimer=null, channel=null;
 try{var saved=JSON.parse(localStorage.getItem(KEY)||"{}");if(saved&&typeof saved==="object")plan=Object.assign(plan,saved)}catch(e){}
 var workstreams=[
  ["Bude & Cornwall cleaning","Secure paid January work; build recurring holiday-let, residential and commercial cleaning."],
  ["Orpington, Bromley & Mottingham","Win suitable recurring or one-off cleaning work for the available cleaner."],
  ["DY & WV plumbing","Generate plumbing-only opportunities for Dean and James; exclude drainage."],
  ["Property maintenance","Build carpentry, decorating and general maintenance opportunities."],
  ["Insurance networks","Progress insurer, home-assistance and emergency-repair network applications."],
  ["Facilities & housing","Qualify England-based facilities and housing subcontract opportunities."]
 ];
 var routines=[
  ["Monday","Find new customer leads, tenders and contract opportunities."],
  ["Tuesday","Send approved outreach and follow up open customer enquiries."],
  ["Wednesday","Recruit, verify and check subcontractor availability and insurance."],
  ["Thursday","Progress applications, specifications, site discussions and quote preparation."],
  ["Friday","Review wins, losses, margins, outstanding actions and next week's priorities."]
 ];
 var style=document.createElement("style");
 style.textContent=".r27{max-width:980px;margin:auto;padding-bottom:28px}.r27-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:14px 0}.r27-card{background:#25282c;border:1px solid #3a3e44;border-radius:8px;padding:13px}.r27-card h3{font-size:16px;margin:0 0 5px}.r27-muted{color:#a4a9b0;font-size:13px}.r27 input,.r27 textarea,.r27 select{width:100%;background:#1b1d20;color:#f5f2ed;border:1px solid #59606a;border-radius:6px;padding:10px;min-height:42px}.r27 label{display:block;margin:8px 0}.r27 .r27-check{display:flex;gap:9px;align-items:flex-start}.r27 .r27-check input{width:auto;min-height:0;margin-top:4px}.r27 .r27-btn{background:#f59e0b;color:#1b1d20;border:0;border-radius:6px;padding:10px 14px;font-weight:700;min-height:40px}.r27 .r27-row{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.r27 .r27-stat{font-size:25px;font-weight:800;color:#f59e0b}.r27 textarea{min-height:90px}@media(max-width:560px){.r27-grid{grid-template-columns:1fr}}nav{overflow-x:auto}nav button{flex:0 0 auto;min-width:74px}";
 document.head.append(style);
 function el(tag,attrs){var n=document.createElement(tag);Object.keys(attrs||{}).forEach(function(k){if(k==="class")n.className=attrs[k];else n.setAttribute(k,attrs[k])});Array.prototype.slice.call(arguments,2).forEach(function(c){if(c!=null)n.append(c instanceof Node?c:document.createTextNode(String(c)))});return n}
 function hasContent(p){return !!(p&&(Object.keys(p.months||{}).length||Object.keys(p.weekly||{}).length||p.notes))}
 function setStatus(s){syncStatus=s;var n=document.getElementById("r27-sync-status");if(n)n.textContent=s}
 function localSave(){try{localStorage.setItem(KEY,JSON.stringify(plan));return true}catch(e){setStatus("Local backup unavailable");return false}}
 async function writeCloud(){
  if(!window.S.user){setStatus("Sign in required to sync");return false}
  if(!cloudLoaded){setStatus("Waiting for cloud data");return false}
  setStatus("Saving to shared cloud…");
  var res=await window.sb.from("riseone_admin_data").upsert({id:ROW_ID,payload:plan,updated_at:plan.updatedAt||new Date().toISOString()},{onConflict:"id"});
  if(res.error){setStatus("Sync error: "+res.error.message);return false}
  setStatus("Synced to RiseOne cloud · "+new Date().toLocaleTimeString("en-GB"));
  return true;
 }
 function save(){
  plan.updatedAt=new Date().toISOString();
  localSave();setStatus("Changes saved on this device · syncing…");
  if(saveTimer)clearTimeout(saveTimer);
  saveTimer=setTimeout(function(){writeCloud()},650);
 }
 function mergeRemote(remote){
  if(!remote||typeof remote!=="object")return;
  var remoteTime=Date.parse(remote.updatedAt||"")||0,localTime=Date.parse(plan.updatedAt||"")||0;
  if(remoteTime>localTime){plan=Object.assign({months:{},weekly:{},notes:""},remote);localSave();setStatus("Updated from another device · "+new Date(remoteTime).toLocaleTimeString("en-GB"));if(window.S.tab==="plan2027")window.go()}
 }
 async function loadCloud(){
  if(loading||cloudLoaded)return;
  if(!window.S.user){setStatus("Sign in to synchronise");return}
  loading=true;setStatus("Connecting to RiseOne cloud…");
  var res=await window.sb.from("riseone_admin_data").select("payload,updated_at").eq("id",ROW_ID).maybeSingle();
  loading=false;
  if(res.error){loadFailed=true;setStatus("Cloud connection error: "+res.error.message);if(window.S.tab==="plan2027")window.go();return}
  if(res.data&&res.data.payload&&typeof res.data.payload==="object"){
   var remote=res.data.payload;
   if(hasContent(remote)){plan=Object.assign({months:{},weekly:{},notes:""},remote);localSave();setStatus("Loaded shared RiseOne plan");}
   else if(hasContent(plan)){plan.updatedAt=new Date().toISOString();cloudLoaded=true;localSave();await writeCloud();}
   else{plan=Object.assign({months:{},weekly:{},notes:""},remote);setStatus("Connected · plan ready to use");}
  }else if(hasContent(plan)){cloudLoaded=true;plan.updatedAt=new Date().toISOString();await writeCloud();}
  else{setStatus("Connected · plan ready to use");}
  cloudLoaded=true;
  if(!res.data&&!hasContent(plan))await writeCloud();
  if(!channel){
   channel=window.sb.channel("riseone-2027-plan-live")
    .on("postgres_changes",{event:"*",schema:"public",table:"riseone_admin_data",filter:"id=eq."+ROW_ID},function(payload){
      var row=payload.new;if(!row||!row.payload)return;
      var incoming=row.payload;
      if(incoming.updatedAt&&incoming.updatedAt!==plan.updatedAt)mergeRemote(incoming);
    }).subscribe(function(status){if(status==="SUBSCRIBED"&&cloudLoaded)setStatus("Live sync connected · "+new Date().toLocaleTimeString("en-GB"))});
  }
 }
 function monthKey(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")}
 function monthData(k){if(!plan.months[k])plan.months[k]={target:"",status:"Not started",notes:""};return plan.months[k]}
 function page(){
  if(!cloudLoaded){if(!loadFailed)loadCloud();var wait=el("section",{class:"r27"},el("h1",{},"RiseOne 2027 operating plan"),el("div",{class:"r27-card"},el("p",{},loadFailed?"The shared plan could not be loaded. Your saved cloud data has not been overwritten.":"Connecting to your secure shared plan…"),el("p",{class:"r27-muted",id:"r27-sync-status"},syncStatus)));if(loadFailed){var retry=el("button",{class:"r27-btn"},"Retry cloud connection");retry.onclick=function(){loadFailed=false;loadCloud()};wait.append(retry)}return wait}
  var box=el("section",{class:"r27"});
  var done=0,total=routines.length*4;
  routines.forEach(function(r,i){for(var j=0;j<4;j++)if(plan.weekly[i+"-"+j])done++});
  box.append(el("h1",{},"RiseOne 2027 operating plan"),el("p",{class:"lead"},"A practical work-winning rhythm for England-wide growth. A lead is not a booking, a submitted bid is not an award, and no subcontractor is deployed without approval."));
  box.append(el("div",{class:"r27-card"},el("b",{},"Cloud synchronisation"),el("p",{class:"r27-muted",id:"r27-sync-status"},syncStatus),el("p",{class:"r27-muted"},"Changes are saved to the RiseOne administrator database and shared between signed-in admin devices.")));
  var stats=el("div",{class:"r27-grid"});
  [["Weekly actions completed",done+" / "+total],["Priority workstreams",String(workstreams.length)],["Current month",new Date().toLocaleDateString("en-GB",{month:"long",year:"numeric"})],["Operating year","2027"]].forEach(function(x){stats.append(el("div",{class:"r27-card"},el("div",{class:"r27-stat"},x[1]),el("div",{class:"r27-muted"},x[0])))});
  box.append(stats,el("h2",{},"2027 workstreams"));
  var ws=el("div",{class:"r27-grid"});
  workstreams.forEach(function(w,i){var k="stream-"+i;var c=el("div",{class:"r27-card"},el("h3",{},w[0]),el("p",{class:"r27-muted"},w[1]));var s=el("select",{});["Not started","Researching","Contacted","Awaiting response","Qualified","Quoted / bidding","Won","Lost / paused"].forEach(function(v){s.append(el("option",{value:v},v))});s.value=plan.weekly[k]||"Not started";s.onchange=function(){plan.weekly[k]=s.value;save()};c.append(el("label",{},"Pipeline stage"),s);ws.append(c)});
  box.append(ws,el("h2",{},"Monthly target tracker"));
  var m=el("select",{});for(var n=1;n<=12;n++){var k="2027-"+String(n).padStart(2,"0");m.append(el("option",{value:k},new Date(2027,n-1,1).toLocaleDateString("en-GB",{month:"long",year:"numeric"})))}m.value=monthKey().startsWith("2027")?monthKey():"2027-01";
  var md=monthData(m.value),target=el("input",{placeholder:"Monthly target (e.g. 3 paid cleaning bookings)",value:md.target}),status=el("select",{}),notes=el("textarea",{placeholder:"Actual wins, customer conversations, contract value, blockers and next actions"});["Not started","In progress","Target achieved","Behind target","Closed — review needed"].forEach(function(v){status.append(el("option",{value:v},v))});status.value=md.status;notes.value=md.notes;
  function syncMonth(){var d=monthData(m.value);d.target=target.value;d.status=status.value;d.notes=notes.value;save()}
  [target,status,notes].forEach(function(x){x.addEventListener("change",syncMonth);x.addEventListener("input",syncMonth)});
  m.onchange=function(){md=monthData(m.value);target.value=md.target;status.value=md.status;notes.value=md.notes};
  box.append(el("div",{class:"r27-card"},el("label",{},"Month"),m,el("label",{},"Target"),target,el("label",{},"Progress status"),status,el("label",{},"Monthly review / results"),notes));
  box.append(el("h2",{},"Weekly operating routine"));
  var routineBox=el("div",{class:"r27-grid"});
  routines.forEach(function(r,i){var c=el("div",{class:"r27-card"},el("h3",{},r[0]),el("p",{class:"r27-muted"},r[1]));for(var j=0;j<4;j++){var key=i+"-"+j,cb=el("input",{type:"checkbox"});cb.checked=!!plan.weekly[key];cb.onchange=function(){plan.weekly[key]=cb.checked;save();window.go()};c.append(el("label",{class:"r27-check"},cb,"Week "+(j+1)+" completed"))}routineBox.append(c)});
  box.append(routineBox,el("h2",{},"Commercial and compliance gates"));
  var gates=["Customer scope, site requirements and delivery dates confirmed.","Subcontractor availability and actual delivery cost confirmed.","Subcontractor's own valid Public Liability insurance checked.","Relevant trade licences, registrations and certificates checked.","All labour, materials, travel, access, management and risk costs included.","Customer payment terms and subcontractor payment terms checked job-by-job.","Target margin and cash-flow exposure reviewed before any bid.","Formal customer award and user approval recorded before subcontractor deployment."];
  var gateBox=el("div",{class:"r27-card"});gates.forEach(function(g,i){var cb=el("input",{type:"checkbox"});cb.checked=!!plan.weekly["gate-"+i];cb.onchange=function(){plan.weekly["gate-"+i]=cb.checked;save()};gateBox.append(el("label",{class:"r27-check"},cb,g))});box.append(gateBox);
  var foot=el("div",{class:"r27-card"},el("b",{},"Data and backup"),el("p",{class:"r27-muted"},"The shared plan is stored in the existing admin-only Supabase table. A local browser copy is also kept as a fallback."));
  var exportBtn=el("button",{class:"r27-btn"},"Export 2027 plan backup");exportBtn.onclick=function(){var blob=new Blob([JSON.stringify(plan,null,2)],{type:"application/json"}),a=el("a",{href:URL.createObjectURL(blob),download:"RiseOne-2027-plan-backup.json"});document.body.append(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},1000)};
  foot.append(el("div",{class:"r27-row"},exportBtn));box.append(foot);return box;
 }
 var oldShell=window.shell,oldGo=window.go;
 window.shell=function(content){oldShell(content);var nav=document.querySelector("nav");if(nav&&!nav.querySelector('[data-r27-tab="1"]')){var b=el("button",{"data-r27-tab":"1",class:window.S.tab==="plan2027"?"on":""},"2027 Plan");b.onclick=function(){window.S.tab="plan2027";window.go()};nav.append(b)}};
 window.go=function(){if(window.S.tab==="plan2027"){window.shell(page());return}oldGo()};
})();