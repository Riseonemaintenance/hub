/* RiseOne work allocation screen — database trigger is the final compliance gate */
(function(){
  "use strict";
  if(!window.sb||!window.S) return;
  var baseShell=window.shell, baseGo=window.go;
  var W={rows:[],error:"",busy:false};
  function el(tag,attrs){var n=document.createElement(tag);Object.keys(attrs||{}).forEach(function(k){if(k==="class")n.className=attrs[k];else n.setAttribute(k,attrs[k])});Array.prototype.slice.call(arguments,2).forEach(function(c){if(c==null)return;n.append(c instanceof Node?c:document.createTextNode(String(c)))});return n}
  function field(label,node){var l=el("label",{class:"wa-field"});l.append(el("span",{},label),node);return l}
  function inp(type,placeholder){var n=el("input",{type:type||"text",placeholder:placeholder||""});return n}
  function btn(text,cls,fn){var b=el("button",{class:"wa-btn "+(cls||"")},text);b.onclick=fn;return b}
  function msg(text,cls){var n=el("div",{class:"wa-msg "+(cls||"")},text);return n}
  function appName(a){return a.business_name||a.full_name||a.id}
  function appFor(id){return (S.apps||[]).find(function(a){return a.id===id})}
  async function load(){W.busy=true;var r=await sb.from("riseone_work_assignments").select("*").order("created_at",{ascending:false});W.busy=false;if(r.error){W.error=r.error.message;return false}W.rows=r.data||[];W.error="";return true}
  window.riseoneRefreshWork=load;
  function createForm(host){
    var form=el("section",{class:"wa-card"});form.append(el("h2",{},"Create work order / proposed allocation"),el("p",{class:"wa-muted"},"Save as Proposed first. The database will refuse Assigned or In progress unless all subcontractor and job/site checks pass."));
    var app=el("select",{});app.append(el("option",{value:""},"Select applicant / subcontractor"));
    (S.apps||[]).forEach(function(a){var o=el("option",{value:a.id},appName(a)+" — "+(a.trades||[]).join(", ")+" ("+a.status+")");app.append(o)});
    var ref=inp("text","Optional client/job reference"),title=inp("text","Required job title / scope"),trade=el("select",{}),site=inp("text","Site address / postcode"),start=inp("datetime-local","");
    trade.append(el("option",{value:""},"Choose trade"));
    app.onchange=function(){trade.replaceChildren(el("option",{value:""},"Choose trade"));var a=appFor(app.value);(a&&a.trades||[]).forEach(function(t){trade.append(el("option",{value:t},t))})};
    var status=el("select",{});["Draft","Proposed"].forEach(function(x){status.append(el("option",{value:x},x))});
    var save=btn("Save proposed work order","",async function(){
      if(!app.value||!title.value.trim()||!trade.value){alert("Choose an applicant, enter a job title and select a trade.");return}
      save.disabled=true;save.textContent="Saving…";
      var r=await sb.from("riseone_work_assignments").insert({subcontractor_application_id:app.value,job_ref:ref.value.trim()||null,job_title:title.value.trim(),trade:trade.value,site_address:site.value.trim()||null,scheduled_start:start.value?new Date(start.value).toISOString():null,status:status.value});
      if(r.error){alert("Could not save work order: "+r.error.message);save.disabled=false;save.textContent="Save proposed work order";return}
      await load();if(S.tab==="work")window.go();
    });
    form.append(field("Subcontractor application",app),field("Job reference",ref),field("Job title / scope",title),field("Trade to be delivered",trade),field("Site address",site),field("Planned start",start),field("Initial status",status),save);
    host.append(form);
  }
  async function assign(row){
    if(!window.confirm("CUSTOMER AWARD CHECK\n\nHas the customer formally awarded this exact job to RiseOne, and have the scope, price, payment terms and start date been agreed? Do not allocate work based on an enquiry or unaccepted quote."))return;
    var award=window.prompt("Enter the customer award / purchase-order reference, or concise notes recording who confirmed the award and when. Do not include passwords or sensitive personal data.");
    if(!award||!award.trim()){alert("Assignment stopped. Record the customer award confirmation first.");return}
    var evidence=window.prompt("JOB / SITE COMPLIANCE REVIEW\n\nEnter the evidence reference or concise notes confirming the site-specific review is complete: risk assessment / method statement, asbestos information where relevant, access and induction, safeguarding where applicable, permits, customer requirements and emergency arrangements.");
    if(!evidence||!evidence.trim()){alert("Assignment not made. Job/site compliance evidence is required.");return}
    if(!window.confirm("You confirm that the customer award and commercial terms are recorded, and the site/job compliance review has actually been completed and checked. Continue? The database will re-check mandatory subcontractor compliance and trade qualifications."))return;
    var combined="CUSTOMER AWARD: "+award.trim()+"\nSITE / JOB CHECK: "+evidence.trim();
    var r=await sb.from("riseone_work_assignments").update({status:"Assigned",site_compliance_status:"Compliant",site_compliance_verified_by:S.user.email,site_compliance_verified_at:new Date().toISOString(),site_compliance_evidence:combined,assigned_by:S.user.email,assigned_at:new Date().toISOString()}).eq("id",row.id);
    if(r.error){alert("ASSIGNMENT BLOCKED BY THE COMPLIANCE GATE:\n\n"+r.error.message+"\n\nResolve the missing or expired evidence in Compliance, then try again.");return}
    await load();if(S.tab==="work")window.go();
  }
  function prepareDispatch(row){
    var a=appFor(row.subcontractor_application_id)||{};
    var email=String(a.email||a.contact_email||a.business_email||"").trim();
    if(!email)email=String(window.prompt("Enter the verified subcontractor business email address for this dispatch draft:")||"").trim();
    if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)){alert("A valid subcontractor email address is required. No dispatch has been sent.");return}
    var subject="RiseOne work order — "+(row.job_ref||row.job_title||"Job");
    var body="Hello "+(a.business_name||a.full_name||"")+",\n\nRiseOne is preparing the following work order for your acceptance. Please reply to confirm availability and acceptance before attending. Do not contact the end customer directly.\n\nJob: "+(row.job_title||"")+
      "\nTrade: "+(row.trade||"")+"\nSite: "+(row.site_address||"To be confirmed")+
      "\nPlanned start: "+(row.scheduled_start?new Date(row.scheduled_start).toLocaleString("en-GB"):"To be agreed")+
      "\nReference: "+(row.job_ref||"To be confirmed")+
      "\n\nPlease confirm the scope, availability, any access requirements and that your required insurance/qualifications remain current. Do not start until RiseOne confirms the final instruction in writing.\n\nRegards,\nRiseOne Maintenance";
    var href="mailto:"+encodeURIComponent(email)+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
    window.location.href=href;
    alert("A dispatch email draft has been opened in your email app. It has NOT been sent. Check the recipient, job details and agreed subcontractor pay before sending.");
  }
  async function changeStatus(row,status){
    if(status==="In progress"&&!confirm("Start work? The database will re-check subcontractor and job/site compliance."))return;
    var r=await sb.from("riseone_work_assignments").update({status:status}).eq("id",row.id);
    if(r.error){alert("Status change blocked: "+r.error.message);return}
    await load();if(S.tab==="work")window.go();
  }
  function render(){
    var root=el("div",{class:"wa-page"});var head=el("div",{class:"wa-head"});
    head.append(el("div",{},el("h1",{},"Work allocation control"),el("p",{class:"wa-muted"},"No work is released until the database compliance gate accepts the assignment.")));
    head.append(btn(W.busy?"Refreshing…":"Refresh", "secondary",async function(){await load();if(S.tab==="work")window.go()}));root.append(head);
    if(W.error)root.append(msg("Could not load work orders: "+W.error,"bad"));
    createForm(root);
    var list=el("section",{class:"wa-section"});list.append(el("h2",{},"Work orders ("+W.rows.length+")"));
    if(!W.rows.length)list.append(el("p",{class:"wa-muted"},"No work orders have been created yet."));
    W.rows.forEach(function(r){
      var a=appFor(r.subcontractor_application_id),card=el("article",{class:"wa-card"});
      var top=el("div",{class:"wa-top"});top.append(el("div",{},el("b",{},r.job_title),el("small",{},[appName(a||{id:r.subcontractor_application_id}),r.trade,r.site_address,r.scheduled_start?new Date(r.scheduled_start).toLocaleString("en-GB"):""].filter(Boolean).join(" · "))),el("span",{class:"wa-status"},r.status));
      card.append(top);
      if(r.suspension_reason)card.append(msg(r.suspension_reason,"bad"));
      var actions=el("div",{class:"wa-actions"});
      if(r.status==="Proposed"||r.status==="Draft")actions.append(btn("Assign — run compliance gate","",function(){assign(r)}));
      if(r.status==="Assigned"){
        actions.append(btn("Prepare subcontractor dispatch","",function(){prepareDispatch(r)}));
        actions.append(btn("Mark In progress","",function(){changeStatus(r,"In progress")}));
      }
      if(r.status==="Assigned"||r.status==="In progress")actions.append(btn("Suspend","danger",function(){changeStatus(r,"Suspended")}));
      if(["Draft","Proposed","Assigned","Suspended"].includes(r.status))actions.append(btn("Cancel","secondary",function(){changeStatus(r,"Cancelled")}));
      card.append(actions);list.append(card);
    });
    root.append(list);return root;
  }
  function view(){return render()}
  window.shell=function(content){baseShell(content);var nav=document.querySelector("nav");if(nav&&!nav.querySelector("[data-wa-tab]")){var b=el("button",{"data-wa-tab":"1",class:S.tab==="work"?"on":""},"Work");b.onclick=function(){S.tab="work";window.go()};nav.append(b)}};
  window.go=function(){if(S.tab==="work"){window.shell(view());return}baseGo()};
  sb.auth.onAuthStateChange(function(event,session){if(session&&session.user&&String(session.user.email||"").toLowerCase()==="riseonemaintenance@proton.me"){load().then(function(){if(S.tab==="work")window.go()})}});
  load();
})();