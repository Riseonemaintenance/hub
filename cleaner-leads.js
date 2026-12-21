/* RiseOne cleaner coverage and availability leads */
(function(){
  "use strict";
  if(!window.sb || !window.S) return;
  var baseShell=window.shell, baseGo=window.go;
  function el(tag,attrs){var n=document.createElement(tag);Object.keys(attrs||{}).forEach(function(k){if(k==="class")n.className=attrs[k];else n.setAttribute(k,attrs[k])});Array.prototype.slice.call(arguments,2).forEach(function(c){if(c==null)return;n.append(c instanceof Node?c:document.createTextNode(String(c)))});return n}
  function norm(v){return String(v||"").toLowerCase().trim()}
  function rows(){return (S.prospects||[]).filter(function(r){return r.pipelineGroup==="Cleaner contact leads" || String(r._id||"").indexOf("timeforyou-franchise-")===0})}
  function mobile(phone){var d=String(phone||"").replace(/[^0-9+]/g,"");return /^07\d{9}$/.test(d.replace(/^\+44/,"0").replace(/^0044/,"0"))}
  function waNumber(phone){var d=String(phone||"").replace(/\D/g,"");if(d.indexOf("0044")===0)d=d.slice(2);if(d.indexOf("44")===0)return d;if(d.charAt(0)==="0")return "44"+d.slice(1);return d}
  function render(){
    var root=el("section",{class:"cl-page"});
    var all=rows(),q="",county="";
    var available=all.filter(function(r){return /available|yes|capacity confirmed/i.test(norm(r.availabilityStatus||r.cleanerAvailability||"")) && !/unconfirmed|not confirmed/i.test(norm(r.availabilityStatus||r.cleanerAvailability||""))}).length;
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
        var state=el("p",{class:"cl-state"},"Availability: "+(r.cleanerAvailability||r.availabilityStatus||"Not yet asked")+" · Areas confirmed: "+(r.coverageConfirmed||"Not yet asked")+" · Capacity: "+(r.cleanerCapacity||"Not yet asked"));
        var actions=el("div",{class:"cl-actions"});
        if(r.phone){actions.append(el("a",{class:"cl-btn",href:"tel:"+String(r.phone).replace(/[^0-9+]/g,"")},"Call"));if(mobile(r.phone)){var msg="Hello, I'm contacting you from RiseOne Maintenance. Could you tell me which areas and postcodes you cover, what types of cleaning you undertake, and whether you currently have cleaners available for additional work? We're only checking scope and availability at this stage. Thank you.";actions.append(el("a",{class:"cl-btn secondary",href:"https://wa.me/"+waNumber(r.phone)+"?text="+encodeURIComponent(msg),target:"_blank",rel:"noopener"},"Open WhatsApp"))}}
        var edit=el("button",{class:"cl-btn secondary",type:"button"},"Record scope / availability");
        edit.onclick=function(){if(typeof window.editRecord==="function")window.editRecord(r,false);else alert("Open this contact in Prospects to update its details.")};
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
