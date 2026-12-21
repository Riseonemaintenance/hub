/* RiseOne cleaner coverage and availability leads */
(function(){
  "use strict";
  if(!window.sb || !window.S) return;
  var baseShell=window.shell, baseGo=window.go;
  var style=document.createElement("style");style.textContent=".cl-page{max-width:980px;margin:0 auto;padding:12px 0 120px}.cl-head h1{margin:8px 0 4px;font-size:26px}.cl-muted{color:#a4a9b0;font-size:14px}.cl-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:16px 0}.cl-stat,.cl-card{background:#25282c;border:1px solid #3a3e44;border-radius:8px;padding:13px}.cl-stat b{display:block;color:#f59e0b;font-size:25px}.cl-stat span{font-size:12px;color:#c2c6cc}.cl-note{padding:12px;background:#25282c;border-left:4px solid #f59e0b;margin:12px 0;font-size:13px}.cl-controls{display:grid;grid-template-columns:1fr;gap:8px;margin:12px 0}.cl-controls input,.cl-controls select,.cl-field input,.cl-field select,.cl-field textarea{width:100%;background:#1b1d20;color:#f5f2ed;border:1px solid #59606a;border-radius:6px;padding:10px;min-height:44px}.cl-list{display:grid;gap:9px}.cl-card b{display:block;font-size:16px}.cl-phone{font-weight:700;margin:8px 0}.cl-state{font-size:13px;color:#f59e0b}.cl-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.cl-btn{display:inline-flex;align-items:center;justify-content:center;background:#f59e0b;color:#1b1d20;border:0;border-radius:6px;padding:10px 12px;min-height:40px;font-weight:700;text-decoration:none;cursor:pointer}.cl-btn.secondary{background:transparent;color:#f5f2ed;border:1px solid #59606a}.cl-btn:disabled{opacity:.5}.cl-overlay{position:fixed;inset:0;background:#000b;z-index:30;display:flex;align-items:flex-end;justify-content:center;padding:12px}.cl-modal{width:100%;max-width:640px;max-height:92vh;overflow:auto;background:#1b1d20;border:1px solid #f59e0b;border-top:4px solid #f59e0b;border-radius:10px;padding:16px}.cl-modal h2{margin:0 0 12px;font-size:20px}.cl-field{display:block;margin:10px 0;color:#a4a9b0;font-size:13px}.cl-field span{display:block;margin-bottom:4px}.cl-field textarea{min-height:80px}@media(min-width:700px){.cl-controls{grid-template-columns:2fr 1fr}.cl-overlay{align-items:center}}";document.head.append(style);
  function el(tag,attrs){var n=document.createElement(tag);Object.keys(attrs||{}).forEach(function(k){if(k==="class")n.className=attrs[k];else n.setAttribute(k,attrs[k])});Array.prototype.slice.call(arguments,2).forEach(function(c){if(c==null)return;n.append(c instanceof Node?c:document.createTextNode(String(c)))});return n}
  function norm(v){return String(v||"").toLowerCase().trim()}
  function isCCS(r){var v=[r.name,r.business_name,r.company,r.customer,r.client,r.contact,r.prospectType,r.source,r.notes].filter(Boolean).join(" ");return /\bCCS\b/i.test(v)}
 function rows(){return (S.prospects||[]).filter(function(r){return (r.pipelineGroup==="Cleaner contact leads" || String(r._id||"").indexOf("timeforyou-franchise-")===0)&&!isCCS(r)})}
  function mobile(phone){var d=String(phone||"").replace(/\D/g,"");if(d.indexOf("0044")===0)d="0"+d.slice(4);else if(d.indexOf("44")===0)d="0"+d.slice(2);return /^07\d{9}$/.test(d)}
  function waNumber(phone){var d=String(phone||"").replace(/\D/g,"");if(d.indexOf("0044")===0)return d.slice(2);if(d.indexOf("44")===0)return d;if(d.charAt(0)==="0")return "44"+d.slice(1);return d}
  function openUpdate(r){
    var overlay=el("div",{class:"cl-overlay"});
    var panel=el("section",{class:"cl-modal"});
    var coverage=el("input",{value:r.coverageConfirmed||"",placeholder:"Towns, postcodes and counties"});
    var services=el("input",{value:r.servicesConfirmed||"",placeholder:"Domestic, commercial, holiday lets, deep cleans…"});
    var availability=el("select",{});
    [["Not yet asked","Not yet asked"],["Available now","Available now"],["Available from a future date","Available from a future date"],["No current capacity","No current capacity"],["Not interested","Not interested"],["Awaiting response","Awaiting response"]].forEach(function(x){availability.append(el("option",{value:x[0]},x[1]))});
    availability.value=r.cleanerAvailability||"Not yet asked";
    var capacity=el("input",{value:r.cleanerCapacity||"",placeholder:"Number of cleaners / hours / days"});
    var date=el("input",{type:"date",value:r.availabilityDate||""});
    var notes=el("textarea",{placeholder:"Reply notes and restrictions"});
    notes.value=r.availabilityNotes||"";
    function field(label,node){var l=el("label",{class:"cl-field"});l.append(el("span",{},label),node);return l}
    var save=el("button",{class:"cl-btn",type:"button"},"Save enquiry details");
    var cancel=el("button",{class:"cl-btn secondary",type:"button"},"Cancel");
    cancel.onclick=function(){overlay.remove()};
    save.onclick=async function(){
      save.disabled=true;save.textContent="Saving…";
      r.coverageConfirmed=coverage.value.trim();
      r.servicesConfirmed=services.value.trim();
      r.cleanerAvailability=availability.value;
      r.cleanerCapacity=capacity.value.trim();
      r.availabilityDate=date.value;
      r.availabilityNotes=notes.value.trim();
      r.availabilityStatus=availability.value;
      r.manualOutreachStatus="Contacted - scope / availability enquiry";
      var ok=await saveProspects();
      if(!ok){save.disabled=false;save.textContent="Save enquiry details";return}
      overlay.remove();window.go();
    };
    panel.append(el("h2",{},"Record scope and availability"),field("Coverage confirmed",coverage),field("Cleaning services confirmed",services),field("Current availability",availability),field("Available capacity",capacity),field("Availability date",date),field("Reply notes",notes),el("div",{class:"cl-actions"},save,cancel));
    overlay.append(panel);overlay.addEventListener("click",function(e){if(e.target===overlay)overlay.remove()});document.body.append(overlay);
  }
  function render(){
    var root=el("section",{class:"cl-page"});
    var all=rows(),q="",county="";
    var available=all.filter(function(r){return norm(r.cleanerAvailability)==="available now"}).length;
    var head=el("div",{class:"cl-head"},el("div",{},el("h1",{},"Cleaner coverage & availability"),el("p",{class:"cl-muted"},"Business enquiries only: confirm their service scope, locations and current capacity. These contacts are not approved RiseOne subcontractors.")));
    var stats=el("div",{class:"cl-stats"},el("div",{class:"cl-stat"},el("b",{},String(all.length)),el("span",{},"Business contacts")),el("div",{class:"cl-stat"},el("b",{},String(all.filter(function(r){return !!r.phone}).length)),el("span",{},"With phone number")),el("div",{class:"cl-stat"},el("b",{},String(available)),el("span",{},"Availability confirmed")));
    var note=el("div",{class:"cl-note"},"Enquiry only — ask what areas they cover, which cleaning services they offer and whether they currently have spare cleaner capacity. Do not treat a franchise listing as evidence that they are willing to subcontract.");
    var controls=el("div",{class:"cl-controls"});
    var search=el("input",{type:"search",placeholder:"Search business, contact, phone, area or county","aria-label":"Search cleaner leads"});
    var counties=Array.from(new Set(all.map(function(r){return r.county||""}).filter(Boolean))).sort();
    var sel=el("select",{});sel.append(el("option",{value:""},"All counties"));counties.forEach(function(c){sel.append(el("option",{value:c},c))});
    controls.append(search,sel);
    var list=el("div",{class:"cl-list"});
    function draw(){
      var filtered=all.filter(function(r){var hay=[r.name,r.contact,r.phone,r.location,r.county,r.trade,r.notes].join(" ").toLowerCase();return (!q||hay.indexOf(q)>-1)&&(!county||r.county===county)});
      list.replaceChildren();
      if(!filtered.length){list.append(el("p",{class:"cl-muted"},"No matching cleaning contacts."));return}
      filtered.forEach(function(r){
        var card=el("article",{class:"cl-card"});
        var name=el("b",{} ,r.name||"Unnamed cleaning business");
        var details=el("p",{class:"cl-muted"},[r.contact,r.location,r.county].filter(Boolean).join(" · "));
        var phone=el("p",{class:"cl-phone"},r.phone||"No phone number recorded");
        var service=el("p",{class:"cl-muted"},"Listed scope: "+(r.trade||"Confirm directly"));
        var state=el("p",{class:"cl-state"},"Availability: "+(r.cleanerAvailability||(String(r.availabilityStatus||"").indexOf("Unconfirmed")===0?"Not yet asked":r.availabilityStatus)||"Not yet asked")+" · Areas confirmed: "+(r.coverageConfirmed||"Not yet asked")+" · Capacity: "+(r.cleanerCapacity||"Not yet asked"));
        var actions=el("div",{class:"cl-actions"});
        if(r.phone){actions.append(el("a",{class:"cl-btn",href:"tel:"+String(r.phone).replace(/[^0-9+]/g,"")},"Call"));if(mobile(r.phone)){var msg="Hello, I'm contacting you from RiseOne Maintenance. Could you tell me which areas and postcodes you cover, what types of cleaning you undertake, and whether you currently have cleaners available for additional work? We're only checking scope and availability at this stage. Thank you.";actions.append(el("a",{class:"cl-btn secondary",href:"https://wa.me/"+waNumber(r.phone)+"?text="+encodeURIComponent(msg),target:"_blank",rel:"noopener"},"Open WhatsApp"))}}
        var edit=el("button",{class:"cl-btn secondary",type:"button"},"Record scope / availability");
        edit.onclick=function(){openUpdate(r)};
        actions.append(edit);
        card.append(name,details,phone,service,state,actions);list.append(card);
      });
    }
    search.addEventListener("input",function(){q=norm(search.value);draw()});
    sel.addEventListener("change",function(){county=sel.value;draw()});
    root.append(head,stats,note,controls,list);draw();return root;
  }
  window.shell=function(content){baseShell(content);var nav=document.querySelector("nav");if(nav&&!nav.querySelector("[data-cl-tab]")){var b=el("button",{"data-cl-tab":"1",class:S.tab==="cleanerleads"?"on":""},"Cleaner leads");b.onclick=function(){S.tab="cleanerleads";S.q="";window.go()};nav.append(b)}};
  window.go=function(){if(S.tab==="cleanerleads"){window.shell(render());return}baseGo()};
})();
