/* RiseOne reactive jobs and nationwide cleaning pipeline */
(function(){
 "use strict";
 if(!window.S||!window.sb||!window.saveProspects)return;
 var baseShell=window.shell,baseGo=window.go;
 var css=document.createElement("style");
 css.textContent=".rx-page{max-width:1050px;margin:0 auto;padding:8px 0 120px}.rx-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:9px;margin:12px 0}.rx-card,.rx-panel{background:#25282c;border:1px solid #3a3e44;border-radius:8px;padding:13px}.rx-card h3,.rx-panel h2{margin:0 0 7px}.rx-muted{font-size:13px;color:#a4a9b0;margin:5px 0}.rx-form,.rx-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:9px;margin:12px 0}.rx-form label,.rx-filters label{font-size:13px;color:#a4a9b0}.rx-form input,.rx-form select,.rx-form textarea,.rx-filters input,.rx-filters select{display:block;width:100%;min-height:44px;padding:10px;background:#1b1d20;color:#f5f2ed;border:1px solid #59606a;border-radius:6px;margin-top:4px}.rx-form textarea{min-height:78px}.rx-btn{display:inline-flex;align-items:center;justify-content:center;padding:10px 13px;min-height:40px;border:0;border-radius:6px;background:#f59e0b;color:#1b1d20;font-weight:700;text-decoration:none;cursor:pointer}.rx-btn.alt{background:transparent;color:#f5f2ed;border:1px solid #59606a}.rx-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:9px}.rx-stat{background:#25282c;border:1px solid #3a3e44;border-radius:7px;padding:10px}.rx-stat b{display:block;font-size:22px;color:#f59e0b}.rx-stat span{font-size:11px;color:#a4a9b0}.rx-note{padding:12px;background:#25282c;border-left:4px solid #f59e0b;margin:12px 0;font-size:13px}.rx-tag{display:inline-block;border:1px solid #59606a;border-radius:20px;padding:3px 8px;font-size:11px;margin:2px}.rx-tag.good{border-color:#58c58a;color:#58c58a}.rx-tag.warn{border-color:#f59e0b;color:#f59e0b}@media(max-width:560px){.rx-form,.rx-filters{grid-template-columns:1fr}}";
 document.head.append(css);
 function el(tag,attrs){var n=document.createElement(tag);Object.keys(attrs||{}).forEach(function(k){if(k==="class")n.className=attrs[k];else n.setAttribute(k,attrs[k])});Array.prototype.slice.call(arguments,2).forEach(function(c){if(c!=null)n.append(c instanceof Node?c:document.createTextNode(String(c)))});return n}
 function norm(v){return String(v||"").toLowerCase().trim()}
 function field(label,node){var l=el("label",{});l.append(el("span",{},label),node);return l}
 function select(values){var s=el("select",{});values.forEach(function(v){s.append(el("option",{value:v},v))});return s}
 function isCallout(r){return r.pipelineGroup==="Call-outs"||r.recordType==="callout"}
 function isCCS(r){var v=[r.name,r.business_name,r.company,r.customer,r.client,r.contact,r.prospectType,r.source,r.notes].filter(Boolean).join(" ");return /\bCCS\b/i.test(v)}
 function cleaning(r){return /clean/i.test([r.trade,r.trades,r.service,r.services,r.sector,r.prospectType].join(" "))}
 function reactiveTrade(t){return /gas|heating|plumb|water|electric|electrical|board.?up|glazing|locksmith|roof|drain/i.test(String(t||""))}
 function allWorkers(){
  var p=(S.prospects||[]).filter(function(r){return !isCallout(r)&&!/recruitment channel/i.test(String(r.prospectType||""))}).map(function(r){return {kind:"Prospect",id:r._id,raw:r,name:r.name||r.business_name||r.contact||"Unnamed prospect",trade:r.trade||r.trades||r.services||"",area:[r.location,r.county,r.postcode].filter(Boolean).join(", "),phone:r.phone||r.mobile||r.telephone||"",email:r.email||"",availability:r.onCallAvailability||r.cleanerAvailability||r.availability||"Not confirmed",hours:r.onCallHours||"",approved:/approved/i.test(String(r.status||""))}}); 
  var a=(S.apps||[]).map(function(r){return {kind:"Application",id:r.id,raw:r,name:r.business_name||r.full_name||r.name||"Applicant",trade:Array.isArray(r.trades)?r.trades.join(", "):r.trades||"",area:[r.location,r.county,r.postcode].filter(Boolean).join(", "),phone:r.phone||r.mobile||"",email:r.email||"",availability:r.onCallAvailability||r.availability||"Not confirmed",hours:r.onCallHours||"",approved:String(r.status||"").toLowerCase()==="approved",status:r.status||"Unknown"}}); 
  return p.filter(function(w){return !isCCS(w.raw)}).concat(a.filter(function(w){return !isCCS(w.raw)}));
 }
 function saveAvailability(worker,value,hours,notes){
  if(worker.kind!=="Prospect"){alert("Applicant availability is read-only here. Update it through the authorised application process.");return}
  var r=worker.raw;r.onCallAvailability=value;r.onCallHours=hours;r.onCallAvailabilityNotes=notes;r.onCallAvailabilityUpdatedAt=new Date().toISOString();
  window.saveProspects().then(function(ok){if(ok)window.go();else alert("Availability could not be saved. Please refresh and try again.")});
 }
 function workerCard(w,showEdit){
  var card=el("article",{class:"rx-card"});
  card.append(el("h3",{},w.name),el("div",{class:"rx-muted"},[w.kind,w.trade,w.area].filter(Boolean).join(" · ")),el("div",{class:"rx-muted"},"On-call availability: "+w.availability+(w.hours?" · "+w.hours:"")),el("div",{class:"rx-muted"},"Approval status: "+(w.status|| (w.approved?"Approved":"Not verified"))));
  var actions=el("div",{class:"rx-actions"});
  if(w.phone)actions.append(el("a",{class:"rx-btn",href:"tel:"+String(w.phone).replace(/[^0-9+]/g,"")},"Call"));
  if(w.email)actions.append(el("a",{class:"rx-btn alt",href:"mailto:"+w.email},"Email"));
  if(showEdit&&w.kind==="Prospect"){
   var edit=el("button",{class:"rx-btn alt",type:"button"},"Update availability");
   edit.onclick=function(){
    var choices=["Not confirmed","24/7/365 confirmed","Nights and weekends","Business hours only","No current availability"];
    var v=select(choices);v.value=choices.indexOf(w.raw.onCallAvailability)>-1?w.raw.onCallAvailability:"Not confirmed";
    var h=el("input",{value:w.raw.onCallHours||"",placeholder:"Coverage hours / rota / response area"});
    var n=el("textarea",{placeholder:"Confirm who answered, date, restrictions and response notes"});n.value=w.raw.onCallAvailabilityNotes||"";
    var save=el("button",{class:"rx-btn",type:"button"},"Save availability");
    var cancel=el("button",{class:"rx-btn alt",type:"button"},"Cancel");
    var panel=el("div",{class:"rx-panel"});panel.append(field("Availability",v),field("Hours / coverage",h),field("Confirmation notes",n),el("div",{class:"rx-actions"},save,cancel));
    var overlay=el("div",{style:"position:fixed;inset:0;background:#000b;z-index:50;display:flex;align-items:center;justify-content:center;padding:14px"});
    var modal=el("div",{class:"rx-panel",style:"width:100%;max-width:560px;max-height:90vh;overflow:auto"});
    modal.append(el("h2",{},"Record on-call availability"),panel);overlay.append(modal);document.body.append(overlay);
    cancel.onclick=function(){overlay.remove()};save.onclick=function(){save.disabled=true;saveAvailability(w,v.value,h.value.trim(),n.value.trim());overlay.remove()};
   };
   actions.append(edit);
  }
  card.append(actions);return card;
 }
 function reactive(){
  var root=el("section",{class:"rx-page"}),jobs=(S.prospects||[]).filter(isCallout),workers=allWorkers();
  root.append(el("h1",{},"Reactive jobs — 24/7/365"),el("p",{class:"lead"},"Nationwide emergency and urgent property response: gas leaks, water leaks, electrical faults, plumbing emergencies and property board-ups."));
  var stats=el("div",{class:"rx-grid"},el("div",{class:"rx-stat"},el("b",{},String(jobs.length)),el("span",{},"Reactive call-outs")),el("div",{class:"rx-stat"},el("b",{},String(workers.filter(function(w){return w.availability==="24/7/365 confirmed"}).length)),el("span",{},"24/7/365 availability recorded")),el("div",{class:"rx-stat"},el("b",{},String(workers.filter(function(w){return w.approved}).length)),el("span",{},"Approved applicants")));
  root.append(stats,el("div",{class:"rx-note"},"Emergency safety: suspected gas leak — advise the caller to leave the property, avoid flames and electrical switches, and contact the National Gas Emergency Service on 0800 111 999 (Great Britain). Electrical danger: keep clear and contact 999 if there is immediate danger. Never dispatch an unqualified person. Availability records are self-reported until checked; assignment remains subject to compliance and customer approval."));
  var form=el("section",{class:"rx-panel"});form.append(el("h2",{},"Log reactive job"));
  var client=el("input",{placeholder:"Customer / managing agent / site"}),contact=el("input",{placeholder:"Caller name, phone and email"}),address=el("input",{placeholder:"Full property address and postcode"}),issue=select(["Gas leak / suspected gas emergency","Water leak / burst pipe","Electrical fault / power failure","Emergency plumbing","Property board-up / make safe","Drainage emergency","Other urgent property fault"]),detail=el("textarea",{placeholder:"Symptoms, access, hazards, affected areas and client instructions"}),priority=select(["Emergency","Urgent","Priority"]),when=el("input",{type:"datetime-local"}),status=select(["New","Triage required","Seeking on-call cover","Availability confirmed","Awaiting customer approval","Ready for compliant allocation","Assigned","In progress","Completed","Cancelled","Declined"]);
  var save=el("button",{class:"rx-btn",type:"button"},"Save reactive job");
  save.onclick=async function(){
   if(!client.value.trim()||!address.value.trim()||!contact.value.trim()){alert("Enter the customer/site, caller contact and full property address.");return}
   var r={_id:window.crypto&&crypto.randomUUID?crypto.randomUUID():"reactive-"+Date.now(),recordType:"callout",pipelineGroup:"Call-outs",jobType:"Reactive emergency",name:client.value.trim(),contact:contact.value.trim(),title:issue.value,trade:issue.value,location:address.value.trim(),notes:detail.value.trim(),calloutUrgency:priority.value,calloutDue:when.value||null,calloutStatus:status.value,status:status.value,createdAt:new Date().toISOString(),reactive247:true};
   S.prospects.unshift(r);save.disabled=true;var ok=await window.saveProspects();save.disabled=false;
   if(!ok){S.prospects=S.prospects.filter(function(x){return x!==r});alert("Could not save reactive job.");return}window.go();
  };
  form.append(el("div",{class:"rx-form"},field("Customer / site",client),field("Caller contact details",contact),field("Property address / postcode",address),field("Fault type",issue),field("Priority",priority),field("Required response time",when),field("Job status",status),field("Details / hazards",detail)),save);
  root.append(form,el("h2",{},"Nationwide on-call subcontractor search"),el("p",{class:"rx-muted"},"Search recorded subcontractor and applicant coverage by fault type, county, town or postcode. Only confirmed 24/7 availability is labelled as such."));
  var filters=el("div",{class:"rx-filters"}),q=el("input",{type:"search",placeholder:"Search trade, name, town, county or postcode"}),trade=select(["All reactive trades","Gas","Plumbing","Water leaks","Electrical","Board-ups","Drainage","Other"]),area=el("input",{placeholder:"Any England location / postcode"}),avail=select(["All availability","24/7/365 confirmed","Nights and weekends","Business hours only","Not confirmed","No current availability"]);
  filters.append(field("Wide search",q),field("Trade / emergency type",trade),field("Area",area),field("Availability",avail));
  var list=el("div",{class:"rx-grid"});
  function draw(){var found=workers.filter(function(w){var text=norm([w.name,w.trade,w.area,w.phone,w.email].join(" ")),t=norm(w.trade),wanted=norm(trade.value);var match=wanted==="all reactive trades"||t.indexOf(wanted)>-1||(wanted==="gas"&&t.indexOf("heating")>-1)||(wanted==="water leaks"&&(t.indexOf("water")>-1||t.indexOf("plumb")>-1))||(wanted==="board-ups"&&(t.indexOf("board")>-1||t.indexOf("glaz")>-1));return (!q.value||text.indexOf(norm(q.value))>-1)&&(!area.value||norm(w.area).indexOf(norm(area.value))>-1)&&match&&(avail.value==="All availability"||w.availability===avail.value)});list.replaceChildren();if(!found.length)list.append(el("div",{class:"rx-panel"},"No matching records. Recruit in the missing area or ask existing contacts to confirm availability."));found.forEach(function(w){list.append(workerCard(w,true))})}
  [q,trade,area,avail].forEach(function(n){n.addEventListener(n.tagName==="INPUT"?"input":"change",draw)});root.append(filters,list);draw();return root;
 }
 function cleaningPipeline(){
  var root=el("section",{class:"rx-page"}),pros=(S.prospects||[]).filter(function(r){return !isCallout(r)&&cleaning(r)}),apps=(S.apps||[]).filter(cleaning),q="",area="",availability="All availability";
  root.append(el("h1",{},"Nationwide cleaning pipeline"),el("p",{class:"lead"},"One England-wide view of cleaning businesses, cleaner contacts and applicants. Search by service, postcode, county and current capacity."));
  root.append(el("div",{class:"rx-grid"},el("div",{class:"rx-stat"},el("b",{},String(pros.length+apps.length)),el("span",{},"Cleaning records")),el("div",{class:"rx-stat"},el("b",{},String(apps.filter(function(a){return String(a.status||"").toLowerCase()==="approved"}).length)),el("span",{},"Approved applicants")),el("div",{class:"rx-stat"},el("b",{},String(pros.filter(function(r){return /available/i.test(String(r.cleanerAvailability||r.availability||""))}).length)),el("span",{},"Availability recorded"))));
  root.append(el("div",{class:"rx-note"},"Coverage is not proof of available capacity. Confirm exact postcodes, service types, team size, start date, short-notice cover and out-of-hours availability. Do not treat an enquiry or franchise listing as an approved subcontractor."));
  var filters=el("div",{class:"rx-filters"}),search=el("input",{type:"search",placeholder:"Search cleaning company, cleaner, service, phone, email or postcode"}),loc=el("input",{placeholder:"Filter by town, county or postcode"}),av=select(["All availability","Available now","Available from a future date","No current capacity","Not yet asked"]);
  filters.append(field("Wide cleaning search",search),field("Area",loc),field("Availability",av));
  var list=el("div",{class:"rx-grid"});
  function draw(){var p=pros.filter(function(r){var text=norm([r.name,r.contact,r.trade,r.services,r.location,r.county,r.phone,r.email,r.notes].join(" ")),a=r.cleanerAvailability||r.availability||"Not yet asked";return (!search.value||text.indexOf(norm(search.value))>-1)&&(!loc.value||norm([r.location,r.county,r.postcode].join(" ")).indexOf(norm(loc.value))>-1)&&(av.value==="All availability"||a===av.value)});var a=apps.filter(function(r){var text=norm([r.business_name,r.full_name,r.trades,r.county,r.location,r.phone,r.email].join(" "));return (!search.value||text.indexOf(norm(search.value))>-1)&&(!loc.value||norm([r.location,r.county,r.postcode].join(" ")).indexOf(norm(loc.value))>-1)&&(av.value==="All availability"||String(r.cleanerAvailability||r.availability||"Not yet asked")===av.value)});list.replaceChildren();p.forEach(function(r){list.append(workerCard({kind:"Prospect",raw:r,name:r.name||r.business_name||r.contact||"Cleaning contact",trade:r.trade||r.services||"Cleaning",area:[r.location,r.county,r.postcode].filter(Boolean).join(", "),phone:r.phone||"",email:r.email||"",availability:r.cleanerAvailability||r.availability||"Not yet asked",hours:r.onCallHours||"",approved:/approved/i.test(String(r.status||""))},true))});a.forEach(function(r){list.append(workerCard({kind:"Application",raw:r,name:r.business_name||r.full_name||"Cleaning applicant",trade:Array.isArray(r.trades)?r.trades.join(", "):r.trades||"Cleaning",area:[r.location,r.county,r.postcode].filter(Boolean).join(", "),phone:r.phone||"",email:r.email||"",availability:r.cleanerAvailability||r.availability||"Not confirmed",approved:String(r.status||"").toLowerCase()==="approved",status:r.status||"Unknown"},false))});if(!p.length&&!a.length)list.append(el("div",{class:"rx-panel"},"No cleaning records match. Add a cleaning prospect, import a register or recruit in the required area."))}
  [search,loc,av].forEach(function(n){n.addEventListener(n.tagName==="INPUT"?"input":"change",draw)});root.append(filters,list);draw();return root;
 }
 window.shell=function(content){baseShell(content);var nav=document.querySelector("nav");if(nav){[["reactive","Reactive 24/7"],["cleaningpipeline","Nationwide cleaning"]].forEach(function(t){if(!nav.querySelector('[data-rx-tab="'+t[0]+'"]')){var b=el("button",{"data-rx-tab":t[0],class:S.tab===t[0]?"on":""},t[1]);b.onclick=function(){S.tab=t[0];S.q="";window.go()};nav.append(b)}})}};
 window.go=function(){if(S.tab==="reactive")return window.shell(reactive());if(S.tab==="cleaningpipeline")return window.shell(cleaningPipeline());return baseGo()};
})();