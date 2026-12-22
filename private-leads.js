/* RiseOne public private-cleaning and Airbnb opportunity feed */
(function(){
"use strict";
if(!window.sb||!window.S)return;
var baseShell=window.shell,baseGo=window.go,rows=[],error="",busy=false;
function el(tag,attrs){var n=document.createElement(tag);Object.keys(attrs||{}).forEach(function(k){if(k==="class")n.className=attrs[k];else n.setAttribute(k,attrs[k])});Array.prototype.slice.call(arguments,2).forEach(function(c){if(c==null)return;n.append(c instanceof Node?c:document.createTextNode(String(c)))});return n}
function btn(label,cls,fn){var b=el("button",{class:"cl-btn "+(cls||""),type:"button"},label);b.onclick=fn;return b}
function field(label,node){var l=el("label",{class:"cl-field"});l.append(el("span",{},label),node);return l}
async function load(){busy=true;var r=await sb.from("riseone_private_leads").select("id,source,lead_type,title,description,location,region,contact_name,contact_details,url,published_at,deadline,status,fit_score,notes,created_at").order("created_at",{ascending:false}).limit(300);busy=false;if(r.error){error=r.error.message;return false}rows=r.data||[];error="";return true}
window.riseoneRefreshPrivateLeads=load;
var previousRefresh=window.riseoneRefreshWork;
window.riseoneRefreshWork=async function(){var a=previousRefresh?await previousRefresh():true;var b=await load();return a&&b};
function statusSelect(row){var s=el("select",{});["New","Reviewed","Contacted","Response received","Quoted","Won","Closed","Not suitable"].forEach(function(v){s.append(el("option",{value:v},v))});s.value=row.status||"New";s.onchange=async function(){s.disabled=true;var r=await sb.from("riseone_private_leads").update({status:s.value,updated_at:new Date().toISOString()}).eq("id",row.id);s.disabled=false;if(r.error){alert("Status update failed: "+r.error.message);s.value=row.status||"New";return}row.status=s.value};return s}
function render(){
var root=el("section",{class:"cl-page"}),q="",kind="all";
root.append(el("div",{class:"cl-head"},el("h1",{},"Private cleaning & Airbnb opportunities"),el("p",{class:"cl-muted"},"Publicly advertised customer requests and recurring cleaning opportunities. Every listing must be checked before quoting; none is automatically contacted or treated as won.")));
var stats=el("div",{class:"cl-stats"},el("div",{class:"cl-stat"},el("b",{},String(rows.length)),el("span",{},"Saved opportunities")),el("div",{class:"cl-stat"},el("b",{},String(rows.filter(function(r){return /Airbnb|holiday/i.test(r.lead_type)}).length)),el("span",{},"Airbnb / holiday lets")),el("div",{class:"cl-stat"},el("b",{},String(rows.filter(function(r){return r.status==="New"}).length)),el("span",{},"New to review")));
root.append(stats);
if(error)root.append(el("div",{class:"cl-note"}, "Could not load opportunities: "+error));
var search=el("input",{type:"search",placeholder:"Search advert, town, postcode or service"}),filter=el("select",{});[["all","All opportunity types"],["private","Private domestic cleaning"],["airbnb","Airbnb / holiday-let cleaning"]].forEach(function(x){filter.append(el("option",{value:x[0]},x[1]))});
var controls=el("div",{class:"cl-controls"});controls.append(search,filter);
var refresh=btn(busy?"Refreshing…":"Refresh leads","secondary",async function(){refresh.disabled=true;await load();window.go()});root.append(controls,el("div",{class:"cl-actions"},refresh));
var list=el("div",{class:"cl-list"});
function draw(){list.replaceChildren();var term=String(q||"").toLowerCase();var data=rows.filter(function(r){var txt=[r.title,r.description,r.location,r.lead_type,r.source].join(" ").toLowerCase();var type=kind==="all"||(kind==="private"&&r.lead_type==="Private domestic cleaning")||(kind==="airbnb"&&/Airbnb|holiday/i.test(r.lead_type));return type&&(!term||txt.indexOf(term)>-1)});
if(!data.length){list.append(el("p",{class:"cl-muted"},rows.length?"No adverts match this filter.":"No public cleaning adverts have been captured yet. The hourly monitor is installed; check again after its next run."));return}
data.forEach(function(r){var card=el("article",{class:"cl-card"}),head=el("div",{});head.append(el("b",{},r.title||"Cleaning opportunity"),el("p",{class:"cl-muted"},[r.lead_type,r.location,r.source].filter(Boolean).join(" · ")));
card.append(head);if(r.description)card.append(el("p",{class:"cl-muted"},r.description));if(r.contact_name||r.contact_details)card.append(el("p",{class:"cl-phone"},[r.contact_name,r.contact_details].filter(Boolean).join(" · ")));
card.append(el("p",{class:"cl-state"},"Fit score "+(r.fit_score||0)+"/100 · "+(r.status||"New")+" · Added "+new Date(r.created_at).toLocaleDateString("en-GB")));
if(r.notes)card.append(el("p",{class:"cl-muted"},r.notes));
var actions=el("div",{class:"cl-actions"});if(r.url)actions.append(el("a",{class:"cl-btn",href:r.url,target:"_blank",rel:"noopener"},"Open original advert"));
var digits=String(r.contact_details||"").replace(/\D/g,"");if(digits.length>=10)actions.append(el("a",{class:"cl-btn secondary",href:"tel:"+digits},"Call advertiser"));
actions.append(statusSelect(r));card.append(actions);list.append(card)});
}
search.oninput=function(){q=search.value;draw()};filter.onchange=function(){kind=filter.value;draw()};draw();root.append(list);
root.append(el("div",{class:"cl-note"},"Commercial gate: check that the advertiser is the property owner or authorised manager, obtain the full scope and payment terms, confirm a suitable subcontractor, and price at RiseOne's required margin. No emails or messages are sent automatically."));
return root;
}
window.shell=function(content){baseShell(content);var nav=document.querySelector("nav");if(nav&&!nav.querySelector("[data-private-cleaning-tab]")){var b=el("button",{"data-private-cleaning-tab":"1",class:S.tab==="privatecleaning"?"on":""},"Cleaning jobs");b.onclick=function(){S.tab="privatecleaning";load().then(function(){window.go()})};nav.append(b)}};
window.go=function(){if(S.tab==="privatecleaning"){window.shell(render());return}baseGo()};
sb.auth.onAuthStateChange(function(event,session){if(session&&session.user&&String(session.user.email||"").toLowerCase()==="riseonemaintenance@proton.me")load()});
load();
})();