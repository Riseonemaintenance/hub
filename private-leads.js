/* RiseOne public web and social opportunity feed */
(function(){
"use strict";
if(!window.sb||!window.S)return;
var baseShell=window.shell,baseGo=window.go,rows=[],error="",busy=false;
function el(tag,attrs){var n=document.createElement(tag);Object.keys(attrs||{}).forEach(function(k){if(k==="class")n.className=attrs[k];else n.setAttribute(k,attrs[k])});Array.prototype.slice.call(arguments,2).forEach(function(c){if(c==null)return;n.append(c instanceof Node?c:document.createTextNode(String(c)))});return n}
function btn(label,cls,fn){var b=el("button",{class:"cl-btn "+(cls||""),type:"button"},label);b.onclick=fn;return b}
async function load(){busy=true;var r=await sb.from("riseone_private_leads").select("id,source,lead_type,title,description,location,region,contact_name,contact_details,url,published_at,deadline,status,fit_score,notes,created_at").order("created_at",{ascending:false}).limit(500);busy=false;if(r.error){error=r.error.message;return false}rows=r.data||[];error="";S.lastRefresh=new Date();return true}
window.riseoneRefreshPrivateLeads=load;
var previousRefresh=window.riseoneRefreshWork;
window.riseoneRefreshWork=async function(){var a=previousRefresh?await previousRefresh():true;var b=await load();return a&&b};
function statusSelect(row){var s=el("select",{});["New","Needs verification","Reviewed","Contacted","Response received","Quoted","Won","Closed","Not suitable"].forEach(function(v){s.append(el("option",{value:v},v))});s.value=row.status||"New";s.onchange=async function(){s.disabled=true;var r=await sb.from("riseone_private_leads").update({status:s.value,updated_at:new Date().toISOString()}).eq("id",row.id);s.disabled=false;if(r.error){alert("Status update failed: "+r.error.message);s.value=row.status||"New";return}row.status=s.value};return s}
function group(r){var t=[r.lead_type,r.title,r.description].join(" ").toLowerCase();if(/airbnb|holiday.?let|short.?let|serviced accommodation/.test(t))return"Airbnb / holiday lets";if(/clean|housekeep|window cleaning|communal cleaning/.test(t))return"Cleaning";if(/plumb|gas|electric|carpent|joiner|roof|decorat|grounds|landscap|drain|fire|water hygiene|waste|multi.?trade|maintenance|refurb|void|facilit|mould|mold|hvac/.test(t))return"Maintenance & trades";return"Other opportunities"}
function render(){
var root=el("section",{class:"cl-page"}),q="",kind="all";
root.append(el("div",{class:"cl-head"},el("h1",{},"Public leads & opportunities"),el("p",{class:"cl-muted"},"Publicly indexed adverts, tender approaches and subcontractor opportunities across cleaning and maintenance sectors. A candidate is not a confirmed job until the original source, scope, buyer and terms are checked.")));
var stats=el("div",{class:"cl-stats"},el("div",{class:"cl-stat"},el("b",{},String(rows.length)),el("span",{},"Saved opportunities")),el("div",{class:"cl-stat"},el("b",{},String(rows.filter(function(r){return group(r)==="Cleaning"||group(r)==="Airbnb / holiday lets"}).length)),el("span",{},"Cleaning-related")),el("div",{class:"cl-stat"},el("b",{},String(rows.filter(function(r){return r.status==="New"||r.status==="Needs verification"}).length)),el("span",{},"To review")));
root.append(stats);
if(error)root.append(el("div",{class:"cl-note"},"Could not load opportunities: "+error));
var search=el("input",{type:"search",placeholder:"Search advert, company, town, postcode or service"}),filter=el("select",{});
[["all","All opportunity types"],["clean","Cleaning"],["airbnb","Airbnb / holiday lets"],["trades","Maintenance & trades"],["other","Other opportunities"]].forEach(function(x){filter.append(el("option",{value:x[0]},x[1]))});
var controls=el("div",{class:"cl-controls"});controls.append(search,filter);
var refresh=btn(busy?"Refreshing…":"Refresh leads","secondary",async function(){refresh.disabled=true;await load();window.go()});root.append(controls,el("div",{class:"cl-actions"},refresh));
var list=el("div",{class:"cl-list"});
function draw(){list.replaceChildren();var term=String(q||"").toLowerCase();var data=rows.filter(function(r){var txt=[r.title,r.description,r.location,r.lead_type,r.source,r.contact_details].join(" ").toLowerCase();var g=group(r);var type=kind==="all"||(kind==="clean"&&g==="Cleaning")||(kind==="airbnb"&&g==="Airbnb / holiday lets")||(kind==="trades"&&g==="Maintenance & trades")||(kind==="other"&&g==="Other opportunities");return type&&(!term||txt.indexOf(term)>-1)});
if(!data.length){list.append(el("p",{class:"cl-muted"},rows.length?"No adverts match this filter.":"No public opportunities have been captured yet. Refresh after the next scheduled scan."));return}
data.forEach(function(r){var card=el("article",{class:"cl-card"}),head=el("div",{});head.append(el("b",{},r.title||"Public opportunity"),el("p",{class:"cl-muted"},[r.lead_type,r.location,r.source].filter(Boolean).join(" · ")));card.append(head);
if(r.description)card.append(el("p",{class:"cl-muted"},r.description));
if(r.contact_name||r.contact_details)card.append(el("p",{class:"cl-phone"},[r.contact_name,r.contact_details].filter(Boolean).join(" · ")));
card.append(el("p",{class:"cl-state"},"Category: "+group(r)+" · Fit score "+(r.fit_score||0)+"/100 · "+(r.status||"New")+" · Added "+new Date(r.created_at).toLocaleDateString("en-GB")));
if(r.notes)card.append(el("p",{class:"cl-muted"},r.notes));
var actions=el("div",{class:"cl-actions"});if(r.url)actions.append(el("a",{class:"cl-btn",href:r.url,target:"_blank",rel:"noopener"},"Open original source"));
var digits=String(r.contact_details||"").replace(/\D/g,"");if(digits.length>=10)actions.append(el("a",{class:"cl-btn secondary",href:"tel:"+digits},"Call"));
var em=(String(r.contact_details||"").match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)||[])[0];if(em)actions.append(el("a",{class:"cl-btn secondary",href:"mailto:"+em},"Email"));
actions.append(statusSelect(r));card.append(actions);list.append(card)});
}
search.oninput=function(){q=search.value;draw()};filter.onchange=function(){kind=filter.value;draw()};draw();root.append(list);
root.append(el("div",{class:"cl-note"},"Commercial gate: verify that the advertiser is the buyer or authorised manager, confirm the live scope, geography, start date, budget and payment terms, and check a qualified subcontractor is available. RiseOne must preserve its required margin. No messages or applications are sent automatically."));
return root;
}
window.shell=function(content){baseShell(content);var nav=document.querySelector("nav");if(nav&&!nav.querySelector("[data-public-leads-tab]")){var b=el("button",{"data-public-leads-tab":"1",class:S.tab==="publicleads"?"on":""},"Public leads");b.onclick=function(){S.tab="publicleads";load().then(function(){window.go()})};nav.append(b)}};
window.go=function(){if(S.tab==="publicleads"){window.shell(render());return}baseGo()};
sb.auth.onAuthStateChange(function(event,session){if(session&&session.user&&String(session.user.email||"").toLowerCase()==="riseonemaintenance@proton.me")load()});
load();
})();