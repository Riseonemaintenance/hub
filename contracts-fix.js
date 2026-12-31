/* RiseOne contract pipeline repair — additive override, preserves existing records */
(function(){
  "use strict";
  if(!window.sb||!window.S)return;
  var stages=["New","Interested","Bidding","Submitted","Won","Lost","Skipped"];
  function isEngland(t){
    var r=String(t.region||"").toLowerCase();
    var excluded=[t.buyer,t.title,t.source,t.url].join(" ").toLowerCase();
    if(/cornwall\\s+council|cornwall\\s+housing|crown commercial service|\\bccs\\b|corserv/.test(excluded))return false;
    // A buyer's registered address is not proof of the contract delivery location.
    if(/buyer address only|delivery site unverified/.test(r))return false;
    // Show only records whose actual tender-item delivery region has been verified as England.
    if(!/confirmed england delivery region/.test(r))return false;
    if(/\\b(scotland|wales|northern ireland|republic of ireland)\\b/.test(r))return false;
    if(/\\b(ukm|ukl|ukn)\\d*/i.test(r))return false;
    return true;
  }
  function expired(t){
    if(!t.deadline)return false;
    var d=new Date(t.deadline);
    return !isNaN(d.getTime())&&d.getTime()<Date.now()&&String(t.status||"").toLowerCase()!=="won";
  }
  var baseLoad=window.loadTenders;
  window.loadTenders=async function(){
    var ok=await baseLoad();
    if(!ok)return false;
    // Keep the database intact; apply England-only display scope and sort urgency first.
    S.tenders=S.tenders.filter(isEngland).sort(function(a,b){
      var da=a.deadline?new Date(a.deadline).getTime():Infinity;
      var db=b.deadline?new Date(b.deadline).getTime():Infinity;
      return da-db;
    });
    return true;
  };
  window.viewTenders=function(){
    var rows=S.tenders.slice();
    var open=rows.filter(function(t){return !expired(t)&&!["Won","Lost","Skipped"].includes(t.status||"");});
    var due=rows.filter(expired);
    var won=rows.filter(function(t){return t.status==="Won";});
    var box=h("div",null,
      h("h1",null,"England contract pipeline"),
      h("p",{class:"lead"},rows.length+" opportunities with confirmed England delivery regions · buyer-office postcodes alone are excluded. Check the official notice for exact sites, subcontracting eligibility and bid terms."),
      S.tendersErr?h("div",{class:"msg err"},"Tender data error: "+S.tendersErr):null,
      h("div",{class:"stats"},
        h("div",{class:"stat"},h("b",null,String(open.length)),h("span",null,"Open / actionable")),
        h("div",{class:"stat"},h("b",null,String(due.length)),h("span",null,"Past deadline")),
        h("div",{class:"stat"},h("b",null,String(won.length)),h("span",null,"Marked awarded")),
        h("div",{class:"stat"},h("b",null,String(rows.filter(function(t){return t.status==="Submitted";}).length)),h("span",null,"Submitted"))
      ),
      h("div",{class:"msg"},"Pipeline stages are separate: New → Interested → Bidding → Submitted → Won/Lost. Only mark Won after a formal buyer award is evidenced. No bid, rate, contract or subcontractor commitment is made by this screen.")
    );
    if(S.workerRunsErr)box.append(h("div",{class:"msg err"},"Monitor status unavailable: "+S.workerRunsErr));
    else if(S.workerRuns.length){
      var latest=S.workerRuns[0];
      box.append(h("div",{class:"msg "+(latest.status==="success"?"ok":latest.status==="running"?"":"err")},"Tender monitor: "+String(latest.status||"unknown").toUpperCase()+" · "+new Date(latest.started_at).toLocaleString("en-GB")+" · "+(latest.inserted||0)+" inserted / "+(latest.fetched||0)+" fetched"+(latest.error_message?" · "+latest.error_message:"")));
    }
    var filter=h("select",{"aria-label":"Filter pipeline stage"});
    [["all","All stages"],["open","Open / actionable"],["past","Past deadline"],["New","New"],["Interested","Interested"],["Bidding","Bidding"],["Submitted","Submitted"],["Won","Won"],["Lost","Lost"],["Skipped","Skipped"]].forEach(function(x){filter.append(h("option",{value:x[0]},x[1]));});
    var search=h("input",{type:"search",placeholder:"Search buyer, title, trade or county"});
    var list=h("ul",{class:"list"});
    function draw(){
      var q=search.value.trim().toLowerCase();
      var f=filter.value;
      var shown=rows.filter(function(t){
        var st=t.status||"New";
        var matches=f==="all"||(f==="open"?!expired(t)&&!["Won","Lost","Skipped"].includes(st):f==="past"?expired(t):st===f);
        return matches&&(!q||[t.title,t.buyer,t.sector,t.region,t.description,t.notes].join(" ").toLowerCase().includes(q));
      });
      list.replaceChildren();
      shown.forEach(function(t){
        var stage=h("select",{"aria-label":"Pipeline stage"});
        stages.forEach(function(s){stage.append(h("option",{value:s},s));});
        stage.value=stages.includes(t.status)?t.status:"New";
        var save=h("button",{class:"mini",onclick:async function(){
          save.disabled=true;
          var patch={status:stage.value,updated_at:new Date().toISOString()};
          var result=await sb.from("tenders").update(patch).eq("id",t.id);
          save.disabled=false;
          if(result.error){say("Stage not saved: "+result.error.message,"err");go();return;}
          t.status=stage.value;say("Pipeline stage updated: "+stage.value,"ok");go();
        }},"Save stage");
        var deadline=t.deadline?new Date(t.deadline):null;
        var past=expired(t);
        var card=h("li",{style:"cursor:default"},
          h("div",{class:"grow"},
            h("div",{class:"t"},t.title||"Untitled opportunity"),
            h("div",{class:"s"},[t.sector||"Unclassified",t.buyer,t.region].filter(Boolean).join(" · ")),
            h("div",{class:"s"},(t.value!=null?new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP",maximumFractionDigits:0}).format(Number(t.value)):"Value not stated")+" · Deadline: "+(deadline&&!isNaN(deadline)?deadline.toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short"}):"Not stated")),
            past?h("div",{class:"msg err"},"Deadline passed — retain for history, not active bidding."):null,
            t.notes?h("div",{class:"s"},t.notes):null,
            t.url?h("div",{class:"acts"},h("a",{class:"mini",href:t.url,target:"_blank",rel:"noopener"},"Open official notice")):null,
            h("div",{class:"field",style:"margin-top:10px"},h("label",null,"Pipeline stage"),stage,h("div",{class:"row-btns"},save))
          ),
          h("span",{class:"tag "+(t.status==="Won"?"Approved":past?"Rejected":"Pending")},t.status||"New")
        );
        list.append(card);
      });
      if(!shown.length)list.append(h("li",{style:"cursor:default"},h("div",{class:"empty"},"No records match this filter. Refresh or broaden the search.")));
    }
    filter.addEventListener("change",draw);search.addEventListener("input",draw);
    box.append(h("div",{class:"field"},h("label",null,"Search pipeline"),search,h("label",null,"Stage filter"),filter),list);
    draw();
    box.append(h("div",{class:"msg"},"Commercial gate: confirm buyer eligibility, subcontracting permission, delivery capacity, insurance, qualifications, scope, payment terms and full costs before any bid. Target 50% gross margin where commercially viable; do not bid at a loss. Customer award evidence is required before dispatch."));
    return box;
  };
})();