/* Live updates: other devices and new website sign-ups appear automatically */
(function(){
var timer=null,busy=false,own=0,ch=null;
var _save=saveProspects;
saveProspects=async function(){var ok=await _save();own=Date.now();return ok};
function typing(){var a=document.activeElement;return !!document.querySelector(".sheet")||(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))}
async function refresh(){
  if(!S.user||busy)return;
  if(typing()){clearTimeout(timer);timer=setTimeout(refresh,5000);return}
  busy=true;
  try{
    var before=JSON.stringify([S.prospects,S.apps]);
    await Promise.all([loadProspects(),loadApps()]);
    if(JSON.stringify([S.prospects,S.apps])!==before){var y=window.scrollY;go();window.scrollTo(0,y)}
  }finally{busy=false}
}
function soon(){clearTimeout(timer);timer=setTimeout(refresh,800)}
function start(){
  if(ch||!S.user)return;
  ch=sb.channel("riseone-live")
    .on("postgres_changes",{event:"*",schema:"public",table:"riseone_data"},function(){if(Date.now()-own>4000)soon()})
    .on("postgres_changes",{event:"*",schema:"public",table:"subcontractor_applications"},soon)
    .subscribe();
}
sb.auth.onAuthStateChange(function(ev,session){
  if(session&&session.user){setTimeout(start,1500)}
  else if(ch){sb.removeChannel(ch);ch=null}
});
setInterval(function(){if(!document.hidden)refresh()},60000);
document.addEventListener("visibilitychange",function(){if(!document.hidden)soon()});
})();
