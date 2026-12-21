/* RiseOne all-sector lead board and call-out desk */
(function(){
 "use strict";
 if(!window.S||!window.sb||!window.h)return;
 var baseGo=window.go, baseShell=window.shell;
 var activeSectors=["All sectors","Cleaning","Plumbing","Gas & Heating","Electrical","Carpentry","Decorating","Roofing","Drainage","Building & General Maintenance","Grounds Maintenance","HVAC","Waste Management","Caravan & Static Home Parks","Other"];
 var potentialSectors=["Potential specialist — Fire Safety (subcontractor-led)","Potential specialist — Water Hygiene (subcontractor-led)","Potential specialist — Pest Control (subcontractor-led)"];
 var sectors=activeSectors.concat(potentialSectors);
 var style=document.createElement("style");
 style.textContent=".ob-page{max-width:1000px;margin:0 auto;padding:8px 0 110px}.ob-filters{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0}.ob-filters input,.ob-filters select,.ob-form input,.ob-form select,.ob-form textarea{width:100%;min-height:44px;padding:10px;background:#25282c;color:#f5f2ed;border:1px solid #3a3e44;border-radius:6px}.ob-grid{display:grid;gap:9px}.ob-card,.ob-panel{background:#25282c;border:1px solid #3a3e44;border-radius:8px;padding:13px}.ob-card h3{font-size:16px;margin:0 0 5px}.ob-meta{font-size:13px;color:#a4a9b0;margin:5px 0}.ob-tag{display:inline-block;border:1px solid #f59e0b;border-radius:20px;padding:3px 8px;font-size:11px;margin:2px}.ob-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}.ob-stat{background:#25282c;padding:10px;border:1px solid #3a3e44;border-radius:7px}.ob-stat b{display:block;font-size:22px;color:#f59e0b}.ob-stat span{font-size:11px;color:#a4a9b0}.ob-form{display:grid;gap:10px;margin:12px 0}.ob-form label{display:block;font-size:13px;color:#a4a9b0}.ob-form label span{display:block;margin-bottom:4px}.ob-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:9px}.ob-btn{border:0;border-radius:6px;padding:10px 13px;background:#f59e0b;color:#1b1d20;font-weight:700;min-height:40px;cursor:pointer}.ob-btn.alt{background:transparent;border:1px solid #59606a;color:#f5f2ed}.ob-empty{padding:20px;text-align:center;color:#a4a9b0;background:#25282c;border-radius:8px}@media(max-width:540px){.ob-filters{grid-template-columns:1fr}.ob-stats{grid-template-columns:repeat(3,minmax(0,1fr))}}";
 document.head.append(style);
 function el(tag,attrs){var n=document.createElement(tag);Object.keys(attrs||{}).forEach(function(k){if(k==="class")n.className=attrs[k];else n.setAttribute(k,attrs[k])});Array.prototype.slice.call(arguments,2).forEach(function(c){if(c!=null)n.append(c instanceof Node?c:document.createTextNode(String(c)))});return n}
 function norm(v){return String(v||"").toLowerCase().trim()}
 function tradeOf(r){return String(r.trade||r.trades||r.service||r.services||r.sector||"Other")}
 function areaOf(r){return [r.location,r.area,r.county,r.postcode].filter(Boolean).join(", ")}
 function isCallout(r){return r.pipelineGroup==="Call-outs"||r.recordType==="callout"}
 function isRecruit(r){return /recruitment channel/i.test(String(r.prospectType||""))}
 function isCCS(r){var v=[r.name,r.business_name,r.company,r.customer,r.client,r.contact,r.prospectType,r.source,r.notes].filter(Boolean).join(" ");return /\bCCS\b/i.test(v)}
 function allLeads(){return (S.prospects||[]).filter(function(r){return !isCallout(r)&&!isRecruit(r)&&!isCCS(r)})}
 function stat(label,num){return el("div",{class:"ob-stat"},el("b",{},String(num)),el("span",{},label))}
 function field(label,node){return el("label",{},el("span",{},label),node)}
 function select(options){var s=el("select",{});options.forEach(function(x){s.append(el("option",{value:x},x))});return s}
 function leadBoard(){
  var box=el("section",{class:"ob-page"});
  var rows=allLeads(),q="",sector="All sectors",area="",stage="All statuses";
  var head=el("div",{},el("h1",{},"All-sector leads board"),el("p",{class:"lead"},"One board for customer and contract opportunities across every RiseOne service. Track source, location, sector and next action."));
  var stats=el("div",{class:"ob-stats"},stat("All leads",rows.length),stat("Cleaning",rows.filter(function(r){return /clean/i.test(tradeOf(r))}).length),stat("Other sectors",rows.filter(function(r){return !/clean/i.test(tradeOf(r))}).length));
  var filters=el("div",{class:"ob-filters"});
  var search=el("input",{type:"search",placeholder:"Search business, work, contact, postcode…"});
  var sec=select(sectors),status=select(["All statuses","New","Research lead - not contacted","Contacted","Awaiting response","Qualified","Not suitable","Won","Lost"]);
  var areaInput=el("input",{placeholder:"Filter town, county or postcode"});
  filters.append(search,sec,status,areaInput);
  var list=el("div",{class:"ob-grid"});
  function draw(){
   q=norm(search.value);sector=sec.value;stage=status.value;area=norm(areaInput.value);
   var found=rows.filter(function(r){
    var text=[r.name,r.business_name,r.contact,r.phone,r.email,r.title,r.notes,r.trade,r.trades,r.service,r.services,r.sector,r.source].join(" ").toLowerCase();
    var tr=tradeOf(r).toLowerCase();
    var sectorOK=sector==="All sectors"||(sector.indexOf("Potential specialist")===0?(sector.indexOf("Fire Safety")>-1?/fire/.test(tr):sector.indexOf("Water Hygiene")>-1?(/water.?hygiene|legionella/.test(tr)): /pest/.test(tr)):sector==="Cleaning"?/clean/.test(tr):tr.indexOf(sector.toLowerCase())>-1);
    var statusText=String(r.status||r.stage||"New");
    return (!q||text.indexOf(q)>-1)&&sectorOK&&(!area||norm(areaOf(r)).indexOf(area)>-1)&& (stage==="All statuses"||norm(statusText)===norm(stage));
   });
   list.replaceChildren();
   if(!found.length){list.append(el("div",{class:"ob-empty"},"No leads match these filters. Add opportunities through Prospects or import a lead register."));return}
   found.forEach(function(r){
    var title=r.name||r.business_name||r.title||"Unnamed lead";
    var card=el("article",{class:"ob-card"},el("h3",{},title),el("div",{class:"ob-meta"},[r.contact,r.phone,r.email].filter(Boolean).join(" · ")),el("div",{class:"ob-meta"},tradeOf(r)+" · "+(areaOf(r)||"Area not recorded")),el("div",{class:"ob-meta"},r.notes||r.prospectType||"No notes recorded"),el("div",{},el("span",{class:"ob-tag"},r.status||r.stage||"New"),r.source?el("span",{class:"ob-tag"},r.source):null));
    if(r.sourceUrl){var a=el("a",{href:r.sourceUrl,target:"_blank",rel:"noopener"},"Open source");a.style.color="#f59e0b";card.append(a)}
    list.append(card);
   });
  }
  [search,sec,status,areaInput].forEach(function(n){n.addEventListener(n.tagName==="INPUT"?"input":"change",draw)});
  box.append(head,stats,filters,list);draw();return box;
 }
 function calloutDesk(){
  var box=el("section",{class:"ob-page"});
  var rows=(S.prospects||[]).filter(isCallout),q="",urgency="All priorities",state="All statuses";
  box.append(el("h1",{},"Call-out desk"),el("p",{class:"lead"},"Log incoming reactive jobs, urgent maintenance requests and scheduled call-outs across all trades. Recording a call-out does not accept the job or commit a subcontractor."));
  var stats=el("div",{class:"ob-stats"},stat("Call-outs",rows.length),stat("Urgent",rows.filter(function(r){return r.calloutUrgency==="Emergency"||r.calloutUrgency==="Urgent"}).length),stat("Open",rows.filter(function(r){return !/completed|cancelled|declined/i.test(r.calloutStatus||"New")}).length));
  var form=el("section",{class:"ob-panel ob-form"});
  var client=el("input",{placeholder:"Customer / site / managing agent name"});
  var contact=el("input",{placeholder:"Contact name and phone / email"});
  var title=el("input",{placeholder:"Problem and required work"});
  var trade=select(activeSectors.slice(1));
  var location=el("input",{placeholder:"Full site address / postcode"});
  var urgencySel=select(["Routine","Priority","Urgent","Emergency"]);
  var due=el("input",{type:"datetime-local"});
  var statusSel=select(["New","Awaiting triage","Quoted","Awaiting client approval","Ready to allocate","Assigned","In progress","Completed","Cancelled","Declined"]);
  var notes=el("textarea",{placeholder:"Access, hazards, photos/evidence reference, customer constraints and notes"});
  var save=el("button",{class:"ob-btn",type:"button"},"Save call-out");
  save.onclick=async function(){
   if(!client.value.trim()||!title.value.trim()||!location.value.trim()){alert("Enter the customer/site, work required and site address.");return}
   save.disabled=true;save.textContent="Saving…";
   var r={_id:window.crypto&&crypto.randomUUID?crypto.randomUUID():"callout-"+Date.now(),recordType:"callout",pipelineGroup:"Call-outs",name:client.value.trim(),contact:contact.value.trim(),title:title.value.trim(),trade:trade.value,location:location.value.trim(),calloutUrgency:urgencySel.value,calloutDue:due.value||null,calloutStatus:statusSel.value,status:statusSel.value,notes:notes.value.trim(),source:"Manual call-out entry",createdAt:new Date().toISOString()};
   S.prospects.unshift(r);var ok=await saveProspects();save.disabled=false;save.textContent="Save call-out";
   if(!ok){S.prospects=S.prospects.filter(function(x){return x!==r});return}
   window.go();
  };
  form.append(field("Customer / site",client),field("Contact details",contact),field("Work required",title),field("Trade / sector",trade),field("Site address / postcode",location),field("Priority",urgencySel),field("Required date / time",due),field("Call-out status",statusSel),field("Notes",notes),save);
  var filters=el("div",{class:"ob-filters"}),search=el("input",{placeholder:"Search call-outs"}),urg=select(["All priorities","Emergency","Urgent","Priority","Routine"]),st=select(["All statuses","New","Awaiting triage","Quoted","Awaiting client approval","Ready to allocate","Assigned","In progress","Completed","Cancelled","Declined"]),list=el("div",{class:"ob-grid"});
  filters.append(search,urg,st);
  function draw(){
   var found=rows.filter(function(r){var t=[r.name,r.contact,r.title,r.trade,r.location,r.notes].join(" ").toLowerCase();return (!search.value||t.indexOf(norm(search.value))>-1)&&(urg.value==="All priorities"||r.calloutUrgency===urg.value)&&(st.value==="All statuses"||r.calloutStatus===st.value)});
   list.replaceChildren();
   if(!found.length){list.append(el("div",{class:"ob-empty"},"No call-outs recorded yet."));return}
   found.forEach(function(r){
    var card=el("article",{class:"ob-card"},el("h3",{},r.name||"Call-out"),el("div",{class:"ob-meta"},(r.calloutUrgency||"Routine")+" · "+(r.trade||"Trade not set")+" · "+(r.calloutStatus||"New")),el("div",{class:"ob-meta"},r.title||""),el("div",{class:"ob-meta"},r.location||""),el("div",{class:"ob-meta"},r.contact||""),el("div",{class:"ob-meta"},r.calloutDue?new Date(r.calloutDue).toLocaleString("en-GB"):"No time set"),el("div",{class:"ob-meta"},r.notes||""));
    var change=select(["New","Awaiting triage","Quoted","Awaiting client approval","Ready to allocate","Assigned","In progress","Completed","Cancelled","Declined"]);change.value=r.calloutStatus||"New";
    var saveState=el("button",{class:"ob-btn alt",type:"button"},"Update status");
    saveState.onclick=async function(){var old=r.calloutStatus;r.calloutStatus=change.value;r.status=change.value;saveState.disabled=true;var ok=await saveProspects();saveState.disabled=false;if(!ok){r.calloutStatus=old;r.status=old}else window.go()};
    card.append(field("Update call-out status",change),saveState);list.append(card);
   });
  }
  [search,urg,st].forEach(function(n){n.addEventListener(n.tagName==="INPUT"?"input":"change",draw)});
  box.append(stats,el("h2",{},"Record a new call-out"),form,el("h2",{},"Call-out register"),filters,list);draw();return box;
 }
 window.shell=function(content){baseShell(content);var nav=document.querySelector("nav");if(nav){[["leadsboard","Leads board"],["callouts","Call-outs"]].forEach(function(t){if(!nav.querySelector('[data-ob-tab="'+t[0]+'"]')){var b=el("button",{"data-ob-tab":t[0],class:S.tab===t[0]?"on":""},t[1]);b.onclick=function(){S.tab=t[0];S.q="";window.go()};nav.append(b)}})}};
 window.go=function(){if(S.tab==="leadsboard")return window.shell(leadBoard());if(S.tab==="callouts")return window.shell(calloutDesk());return baseGo()};
})();