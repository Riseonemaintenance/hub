/* RiseOne Compliance Command Centre — loaded by the private hub */
(function(){
  "use strict";
  if(!window.sb || !window.S || !window.h) return;
  var baseShell=window.shell, baseGo=window.go;
  var C={apps:[],assessments:[],controls:[],requirements:[],error:"",loading:false};
  function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function norm(v){return String(v||"").toLowerCase().trim()}
  function patternMatch(pattern,value){
    var p=String(pattern||"").replace(/[.*+?^${}()|[\]\\]/g,"\\$&").replace(/%/g,".*").replace(/_/g,".");
    try{return new RegExp("^"+p+"$","i").test(String(value||"").trim())}catch(e){return false}
  }
  function today(){return new Date().toISOString().slice(0,10)}
  function dateLabel(v){return v?new Date(v+"T00:00:00").toLocaleDateString("en-GB"):"Not set"}
  function assessment(appId,controlId){return C.assessments.find(function(a){return a.entity_type==="subcontractor"&&a.entity_ref===String(appId)&&a.control_id===controlId})}
  function isCurrent(a,expiryRequired){
    return !!a&&a.status==="Compliant"&&!!a.verified_at&&!!(String(a.evidence_url||"").trim()||String(a.evidence_note||"").trim())&&(!expiryRequired||!!a.expiry_date&&a.expiry_date>=today())&&(!a.expiry_date||a.expiry_date>=today());
  }
  function requiredFor(app){
    var req=C.requirements.filter(function(r){return r.active&&(app.trades||[]).some(function(t){return patternMatch(r.trade_pattern,t)})});
    var ids=["insurance-pl","identity-business","tax-utr","employment-status","qual-trade-competence","non-circumvention"];
    var universal=ids.map(function(id){return C.controls.find(function(c){return c.id===id})}).filter(Boolean).map(function(c){return {control_id:c.id,requirement_label:c.requirement,expiry_required:c.id==="insurance-pl",condition_note:c.evidence_expected,source:"Core"}});
    return universal.concat(req.map(function(r){return {control_id:r.control_id,requirement_label:r.requirement_label,expiry_required:r.expiry_required,condition_note:r.condition_note,source:"Trade"}}).filter(function(r){return !ids.includes(r.control_id)}));
  }
  function gateFor(app){
    var required=requiredFor(app),missing=[];
    required.forEach(function(r){
      var a=assessment(app.id,r.control_id);
      if(!isCurrent(a,r.expiry_required))missing.push({rule:r,assessment:a});
    });
    return {required:required,missing:missing};
  }
  async function load(){
    C.loading=true; C.error="";
    var results=await Promise.all([
      sb.from("subcontractor_applications").select("*").order("created_at",{ascending:false}),
      sb.from("riseone_compliance_assessments").select("*").order("updated_at",{ascending:false}),
      sb.from("riseone_compliance_controls").select("*").eq("active",true),
      sb.from("riseone_trade_qualification_requirements").select("*").eq("active",true)
    ]);
    var err=results.find(function(x){return x.error});
    if(err){C.error=err.error.message;C.loading=false;return false}
    C.apps=results[0].data||[];C.assessments=results[1].data||[];C.controls=results[2].data||[];C.requirements=results[3].data||[];
    C.loading=false;return true;
  }
  function tag(status){
    var cls=status==="Compliant"?"good":(status==="Expired"||status==="Non-compliant"?"bad":status==="Under review"?"review":"pending");
    return '<span class="cc-tag '+cls+'">'+esc(status||"Not checked")+'</span>';
  }
  function openAssessment(app,rule){
    var existing=assessment(app.id,rule.control_id);
    var control=C.controls.find(function(c){return c.id===rule.control_id});
    var wrap=document.createElement("div");wrap.className="cc-overlay";
    var status=document.createElement("select");
    ["Not checked","Awaiting evidence","Under review","Compliant","Non-compliant","Not applicable","Expired"].forEach(function(s){var o=document.createElement("option");o.value=s;o.textContent=s;status.append(o)});
    status.value=existing?existing.status:"Not checked";
    function field(label,el){var d=document.createElement("label");d.className="cc-field";var t=document.createElement("span");t.textContent=label;d.append(t,el);return d}
    function input(value,type){var e=document.createElement("input");e.type=type||"text";e.value=value||"";return e}
    var expiry=input(existing&&existing.expiry_date,"date"), evidence=input(existing&&existing.evidence_url,"url"), note=document.createElement("textarea");note.value=existing&&existing.evidence_note||"";
    var next=input(existing&&existing.next_review,"date"), notes=document.createElement("textarea");notes.value=existing&&existing.notes||"";
    var verified=document.createElement("input");verified.type="checkbox";verified.className="cc-check";
    var msg=document.createElement("p");msg.className="cc-help";msg.textContent="Expected evidence: "+(rule.condition_note||control&&control.evidence_expected||"Task-specific supporting evidence. Verify against the issuer/register and the exact work scope.");
    var save=document.createElement("button");save.className="cc-btn";save.textContent="Save assessment";
    var cancel=document.createElement("button");cancel.className="cc-btn secondary";cancel.textContent="Cancel";cancel.onclick=function(){wrap.remove()};
    save.onclick=async function(){
      if(status.value==="Compliant"&&(!verified.checked||(!evidence.value.trim()&&!note.value.trim()))){alert("To record Compliant, confirm you personally verified the evidence and enter an evidence reference or verification note.");return}
      if(rule.expiry_required&&status.value==="Compliant"&&(!expiry.value||expiry.value<today())){alert("This requirement needs a valid future expiry date before it can be marked Compliant.");return}
      var payload={entity_type:"subcontractor",entity_ref:String(app.id),entity_name:app.business_name||app.full_name,control_id:rule.control_id,status:status.value,evidence_url:evidence.value.trim()||null,evidence_note:note.value.trim()||null,expiry_date:expiry.value||null,next_review:next.value||null,notes:notes.value.trim()||null,verified_by:status.value==="Compliant"?S.user.email:null,verified_at:status.value==="Compliant"?new Date().toISOString():null};
      save.disabled=true;save.textContent="Saving…";
      var result;
      if(existing) result=await sb.from("riseone_compliance_assessments").update(payload).eq("id",existing.id);
      else result=await sb.from("riseone_compliance_assessments").insert(payload);
      if(result.error){alert("Save failed: "+result.error.message);save.disabled=false;save.textContent="Save assessment";return}
      wrap.remove();await load();if(S.tab==="compliance")window.go();
    };
    var card=document.createElement("section");card.className="cc-modal";
    var title=document.createElement("h2");title.textContent=rule.requirement_label;
    var subtitle=document.createElement("p");subtitle.className="cc-muted";subtitle.textContent=(app.business_name||app.full_name)+" · "+rule.control_id;
    var verifyLabel=document.createElement("label");verifyLabel.className="cc-verify";verifyLabel.append(verified,document.createTextNode(" I have personally checked the evidence, issuer/register, identity and scope; this is not an automatic verification."));
    var actions=document.createElement("div");actions.className="cc-actions";actions.append(save,cancel);
    card.append(title,subtitle,msg,field("Assessment status",status),field("Expiry date (if applicable)",expiry),field("Evidence URL / secure reference",evidence),field("Verification notes",note),field("Next review date",next),field("Internal notes",notes),verifyLabel,actions);
    wrap.append(card);wrap.addEventListener("click",function(e){if(e.target===wrap)wrap.remove()});document.body.append(wrap);
  }
  function reviewApp(app){
    var gate=gateFor(app),wrap=document.createElement("div");wrap.className="cc-overlay";
    var card=document.createElement("section");card.className="cc-modal wide";
    var title=document.createElement("h2");title.textContent="Compliance file — "+(app.business_name||app.full_name);
    var sub=document.createElement("p");sub.className="cc-muted";sub.textContent=(app.trades||[]).join(", ")+" · "+app.county+" · "+app.id;
    var intro=document.createElement("p");intro.className="cc-help";intro.textContent="Required controls are matched to the trades declared in the application. A record only counts as current when evidence is present, the admin verification timestamp exists and any required expiry is in date.";
    var list=document.createElement("div");list.className="cc-checklist";
    gate.required.forEach(function(r){
      var a=assessment(app.id,r.control_id),row=document.createElement("div");row.className="cc-checkrow";
      var left=document.createElement("div"),name=document.createElement("b"),meta=document.createElement("small");
      name.textContent=r.requirement_label;meta.textContent=r.control_id+" · "+(r.expiry_required?"Expiry required":"Expiry only where relevant")+(a&&a.expiry_date?" · Expires "+dateLabel(a.expiry_date):"");
      left.append(name,meta);var right=document.createElement("div");right.className="cc-right";right.innerHTML=tag(a?a.status:"Not checked");
      var edit=document.createElement("button");edit.className="cc-btn mini";edit.textContent="Review / update";edit.onclick=function(){wrap.remove();openAssessment(app,r)};
      right.append(edit);row.append(left,right);list.append(row);
    });
    var close=document.createElement("button");close.className="cc-btn secondary";close.textContent="Close";close.onclick=function(){wrap.remove()};
    card.append(title,sub,intro,list,close);wrap.append(card);wrap.addEventListener("click",function(e){if(e.target===wrap)wrap.remove()});document.body.append(wrap);
  }
  function render(){
    var root=document.createElement("div");root.className="cc-page";
    var overdue=C.assessments.filter(function(a){return a.expiry_date&&a.expiry_date<today()&&a.status==="Compliant"}).length;
    var due=C.assessments.filter(function(a){if(!a.expiry_date||a.expiry_date<today())return false;var d=(new Date(a.expiry_date+"T00:00:00")-new Date(today()+"T00:00:00"))/86400000;return d<=30&&a.status==="Compliant"}).length;
    var approved=C.apps.filter(function(a){return a.status==="Approved"});
    var blocked=approved.filter(function(a){return gateFor(a).missing.length>0}).length;
    var header=document.createElement("div");header.className="cc-head";
    var h1=document.createElement("h1");h1.textContent="Compliance command centre";
    var desc=document.createElement("p");desc.textContent="Evidence register, qualification checks and expiry watch. Nothing is auto-verified.";
    var refresh=document.createElement("button");refresh.className="cc-btn";refresh.textContent=C.loading?"Refreshing…":"Refresh checks";refresh.disabled=C.loading;refresh.onclick=async function(){refresh.disabled=true;refresh.textContent="Refreshing…";await load();if(S.tab==="compliance")window.go()};
    header.append(h1,desc,refresh);root.append(header);
    var stats=document.createElement("div");stats.className="cc-stats";
    [[C.apps.length,"Applications"],[approved.length,"Approved"],[blocked,"Approved with missing / stale checks"],[overdue,"Expired evidence"],[due,"Expires in 30 days"]].forEach(function(x){var d=document.createElement("div");d.className="cc-stat";var b=document.createElement("b");b.textContent=x[0];var s=document.createElement("span");s.textContent=x[1];d.append(b,s);stats.append(d)});
    root.append(stats);
    if(C.error){var er=document.createElement("div");er.className="cc-error";er.textContent="Could not load compliance records: "+C.error;root.append(er)}
    var note=document.createElement("div");note.className="cc-note";note.textContent="IMPORTANT: an Approved status is not proof that compliance remains current. Expired or missing evidence is flagged here. Do not deploy a subcontractor until every requirement for the specific job and site is checked. Gas work requires the correct current Gas Safe registration and categories; electrical work requires competence and the correct certification / notification route for the task.";root.append(note);
    var filter=document.createElement("input");filter.className="cc-search";filter.placeholder="Search subcontractor, trade, county or status";filter.type="search";
    var list=document.createElement("div");list.className="cc-apps";
    function draw(){var q=norm(filter.value);list.replaceChildren();var rows=C.apps.filter(function(a){return !q||norm([a.full_name,a.business_name,a.email,a.county,(a.trades||[]).join(" "),a.status].join(" ")).includes(q)});if(!rows.length){var empty=document.createElement("p");empty.className="cc-muted";empty.textContent="No matching applications.";list.append(empty);return}
      rows.forEach(function(a){var gate=gateFor(a),card=document.createElement("article");card.className="cc-app";
        var top=document.createElement("div");top.className="cc-apptop";var left=document.createElement("div");var nm=document.createElement("b");nm.textContent=a.business_name||a.full_name;var detail=document.createElement("small");detail.textContent=[a.full_name,a.county,a.postcode,(a.trades||[]).join(", ")].filter(Boolean).join(" · ");left.append(nm,detail);var st=document.createElement("div");st.innerHTML=tag(a.status);top.append(left,st);
        var foot=document.createElement("div");foot.className="cc-appfoot";var summary=document.createElement("span");summary.textContent=gate.missing.length?gate.missing.length+" of "+gate.required.length+" required checks missing / stale":"All currently configured checks recorded as current";var btn=document.createElement("button");btn.className="cc-btn mini";btn.textContent="Open compliance file";btn.onclick=function(){reviewApp(a)};foot.append(summary,btn);card.append(top,foot);list.append(card);
      });
    }
    filter.addEventListener("input",draw);root.append(filter,list);draw();
    var controls=document.createElement("details");controls.className="cc-library";var sum=document.createElement("summary");sum.textContent="Compliance control library ("+C.controls.length+" controls · "+C.requirements.length+" trade rules)";controls.append(sum);
    var add=document.createElement("p");add.className="cc-muted";add.textContent="Select an applicant, then review the applicable control. Only admin users can read or change these records.";controls.append(add);
    root.append(controls);
    return root;
  }
  function view(){var host=render();var shell=document.createElement("div");shell.append(host);return shell}
  window.shell=function(content){baseShell(content);var nav=document.querySelector("nav");if(nav&&!nav.querySelector('[data-cc-tab]')){var b=document.createElement("button");b.textContent="Compliance";b.dataset.ccTab="1";b.className=S.tab==="compliance"?"on":"";b.onclick=function(){S.tab="compliance";S.q="";window.go()};nav.append(b)}};
  window.go=function(){if(S.tab==="compliance"){window.shell(view());return}baseGo()};
  window.loadCompliance=load;
  window.renderCompliance=render;
  sb.auth.onAuthStateChange(function(event,session){if(session&&session.user&&String(session.user.email||"").toLowerCase()==="riseonemaintenance@proton.me"){load().then(function(){if(S.tab==="compliance")window.go()})}});
  document.addEventListener("visibilitychange",function(){if(!document.hidden&&S.tab==="compliance")load().then(function(){if(S.tab==="compliance")window.go()})});
  load();
})();