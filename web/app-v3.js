"use strict";
/* ExamVision v3+v4 layer: dashboard, roster, profiles, key editor, results
   management, analytics, settings, help, animations, theme, PWA.
   Loaded after app.js; wraps v2 functions without breaking their contracts. */
(function(){
const V3_VERSION="4.3.0";
const prefsKey="examvision-prefs-v3", rosterKey="examvision-roster-v3",
      profilesKey="examvision-profiles-v3", onboardKey="examvision-onboarded-v3";
const loadJSON=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");return v??f}catch{return f}};
const saveJSON=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
let prefs={theme:"light",animations:true,confetti:true,defaultPass:33,notifications:true,browserNotifications:false,...loadJSON(prefsKey,{})};
let roster=loadJSON(rosterKey,[]); if(!Array.isArray(roster))roster=[];
let profiles=loadJSON(profilesKey,[]); if(!Array.isArray(profiles))profiles=[];
let editingRoll=null, selectedResults=new Set();
const reducedMotion=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const animOn=()=>prefs.animations&&!reducedMotion();

/* ---------- Toasts / modal / loading / confetti ---------- */
const toastHost=document.createElement("div");toastHost.id="toastHost";toastHost.setAttribute("aria-live","polite");document.body.append(toastHost);
function toast(msg,type="info"){
  const el=document.createElement("div");el.className="toast "+type;el.textContent=msg;toastHost.append(el);
  setTimeout(()=>{el.classList.add("out");setTimeout(()=>el.remove(),380)},4200);
}
window.alert=msg=>toast(String(msg),"info");
const modalHost=document.createElement("div");modalHost.id="modalHost";modalHost.hidden=true;document.body.append(modalHost);
function closeModal(){modalHost.hidden=true;modalHost.replaceChildren()}
function openModal(html){
  modalHost.innerHTML='<div class="modalcard" role="dialog" aria-modal="true">'+html+"</div>";
  modalHost.hidden=false;
  modalHost.querySelectorAll("[data-close]").forEach(b=>b.onclick=closeModal);
  const first=modalHost.querySelector("button,input,select");if(first)first.focus();
  return modalHost.firstElementChild;
}
modalHost.addEventListener("click",e=>{if(e.target===modalHost)closeModal()});
function confirmModal(title,body,confirmLabel="Confirm"){
  return new Promise(resolve=>{
    const card=openModal("<h2>"+escapeHTML(title)+"</h2><p>"+escapeHTML(body)+'</p><div class="actions">'+
      '<button class="button secondary" data-close>Cancel</button>'+
      '<button class="button primary" id="modalConfirm">'+escapeHTML(confirmLabel)+"</button></div>");
    card.querySelector("[data-close]").onclick=()=>{closeModal();resolve(false)};
    card.querySelector("#modalConfirm").onclick=()=>{closeModal();resolve(true)};
  });
}
const loadingBar=document.createElement("div");loadingBar.id="loadingBar";loadingBar.hidden=true;loadingBar.innerHTML="<i></i>";document.body.append(loadingBar);
const loadingChip=document.createElement("div");loadingChip.id="loadingChip";loadingChip.hidden=true;
loadingChip.innerHTML='<span class="spinner"></span><span id="loadingText">Working…</span>';document.body.append(loadingChip);
let loadingCount=0;
function showLoading(text){loadingCount++;$("loadingText").textContent=text||"Working…";loadingBar.hidden=false;loadingChip.hidden=false}
function hideLoading(){loadingCount=Math.max(0,loadingCount-1);if(!loadingCount){loadingBar.hidden=true;loadingChip.hidden=true}}
function confetti(){
  if(!prefs.confetti||!animOn())return;
  const cv=document.createElement("canvas");cv.id="confettiCanvas";document.body.append(cv);
  const ctx=cv.getContext("2d");cv.width=innerWidth;cv.height=innerHeight;
  const colors=["#c9a227","#e3c766","#16335f","#2fbf71","#ffffff"];
  const parts=Array.from({length:130},()=>({x:Math.random()*cv.width,y:-20-Math.random()*cv.height*.35,
    w:6+Math.random()*7,h:8+Math.random()*9,vy:2.4+Math.random()*3.4,vx:-1.6+Math.random()*3.2,
    rot:Math.random()*Math.PI,vr:-.12+Math.random()*.24,c:colors[Math.floor(Math.random()*colors.length)]}));
  const t0=performance.now();
  (function frame(t){
    ctx.clearRect(0,0,cv.width,cv.height);
    for(const p of parts){p.x+=p.vx;p.y+=p.vy;p.rot+=p.vr;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);
      ctx.fillStyle=p.c;ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h);ctx.restore()}
    if(t-t0<2600)requestAnimationFrame(frame);else cv.remove();
  })(t0);
}
function animateCounter(el,target,formatter){
  if(!el)return;const fmt=formatter||(v=>String(Math.round(v)));
  if(!animOn()||!Number.isFinite(target)){el.textContent=fmt(target);return}
  const t0=performance.now(),dur=750;
  const fallback=setTimeout(()=>{el.textContent=fmt(target)},dur+150);
  (function step(t){const k=Math.max(0,Math.min(1,(t-t0)/dur)),e=1-Math.pow(1-k,3);
    el.textContent=fmt(target*e);if(k<1)requestAnimationFrame(step);else clearTimeout(fallback)})(t0);
}
function animateBars(scope){
  (scope||document).querySelectorAll(".bar i").forEach(bar=>{
    const target=bar.style.width;if(!animOn())return;
    bar.style.width="0%";requestAnimationFrame(()=>requestAnimationFrame(()=>bar.style.width=target));
  });
}

/* ---------- Theme & preferences ---------- */
function applyPrefs(){
  document.documentElement.dataset.theme=prefs.theme;
  document.documentElement.classList.toggle("no-anim",!prefs.animations);
  const st=$("settingTheme");if(st)st.value=prefs.theme;
  const tt=$("themeToggle");if(tt)tt.textContent=prefs.theme==="dark"?"☀":"☾";
  const sa=$("settingAnimations");if(sa)sa.checked=!!prefs.animations;
  const sc=$("settingConfetti");if(sc)sc.checked=!!prefs.confetti;
  const sp=$("settingPass");if(sp)sp.value=prefs.defaultPass;
  if(typeof syncNotifControls==="function")syncNotifControls();
  saveJSON(prefsKey,prefs);
}
function toggleTheme(){prefs.theme=prefs.theme==="dark"?"light":"dark";applyPrefs();
  toast((prefs.theme==="dark"?"Dark":"Light")+" theme on","success")}

/* ---------- Navigation (extends v2 page()) ---------- */
const v2page=page;
const pageNamesV3={dashboard:["Dashboard","Your examination control room: evaluations, merit, analytics and tools at a glance."],
  roster:["Student roster","Roll numbers, auto-matching and class lists for board reporting."],
  settings:["Settings","Theme, animations, defaults, backup and data management."]};
page=function(id){
  if(pageNamesV3[id]){
    document.querySelectorAll(".page").forEach(x=>x.hidden=x.id!==id);
    $("pageTitle").textContent=pageNamesV3[id][0];$("pageDesc").textContent=pageNamesV3[id][1];
    if(id==="dashboard")renderDashboardV3();
    if(id==="roster")renderRoster();
    if(id==="settings")renderSettings();
  }else v2page(id);
  document.querySelectorAll(".nav,.bottomnav button").forEach(x=>x.classList.toggle("active",x.dataset.page===id));
  window.scrollTo({top:0,behavior:animOn()?"smooth":"auto"});
};
document.querySelectorAll(".nav,.bottomnav button").forEach(x=>x.onclick=()=>page(x.dataset.page));
document.querySelectorAll("[data-goto]").forEach(x=>x.onclick=()=>page(x.dataset.goto));


/* ---------- Notifications centre (v4.3, replaces Review Queue card) ---------- */
const notifKey="examvision-notifications-v43", seenVersionKey="examvision-seen-version";
let notifications=loadJSON(notifKey,[]); if(!Array.isArray(notifications))notifications=[];
const NOTIF_ICONS={grading:"✅",review:"⚠️","identity-ocr":"✎","identity-qr":"▦",sample:"⬇",
  "backup-export":"⬇","backup-import":"⬆",welcome:"🎉",settings:"⚙",info:"🔔"};
const isUrdu=()=>document.documentElement.lang==="ur";
function notifText(n){
  const p=n.params||{};
  if(isUrdu()){
    switch(n.type){
      case "grading":return ["جانچ مکمل",p.count+" شیٹ(س) چیک ہو گئیں"+(p.exam?" · "+p.exam:"")];
      case "review":return ["شیٹ کا جائزہ درکار",p.name+" · "+(p.reasonsUr||p.reasons||"")];
      case "identity-ocr":return ["OCR سے طالب علم شناخت",p.name+" · رول "+p.roll+(p.confidence!=null?" · "+Math.round(p.confidence*100)+"% اعتماد":"")];
      case "identity-qr":return ["QR سے طالب علم شناخت",p.name+" · رول "+p.roll];
      case "sample":return ["نمونہ ڈیٹا لوڈ ہو گیا",p.detailUr||p.detail||""];
      case "backup-export":return ["بیک اپ برآمد ہو گیا","ExamVision_backup.json ڈاؤن لوڈ ہو گئی۔"];
      case "backup-import":return ["بیک اپ درآمد ہو گیا",p.count+" نتیجہ/نتائج بحال ہو گئے۔"];
      case "welcome":return ["ایگزام وژن v"+V3_VERSION+" میں خوش آمدید","اطلاعات اب ڈیش بورڈ پر ہیں — جانچ، جائزہ اور شناخت کی خبریں یہاں ملیں گی۔"];
      case "settings":return ["ترتیبات تبدیل ہو گئیں",p.detailUr||p.detail||""];
    }
  }
  return [n.title,n.detail];
}
function relTime(ts){
  const diff=Math.max(0,Date.now()-ts),min=Math.floor(diff/60000);
  if(isUrdu()){
    if(min<1)return "ابھی"; if(min<60)return min+" منٹ پہلے";
    const h=Math.floor(min/60); if(h<24)return h+" گھنٹے پہلے";
    return Math.floor(h/24)+" دن پہلے";
  }
  if(min<1)return "just now"; if(min<60)return min+"m ago";
  const h=Math.floor(min/60); if(h<24)return h+"h ago";
  return Math.floor(h/24)+"d ago";
}
function saveNotifications(){saveJSON(notifKey,notifications.slice(0,50))}
function browserNotify(title,detail){
  if(!prefs.browserNotifications||!("Notification" in window))return;
  if(Notification.permission!=="granted")return;
  try{new Notification("ExamVision — "+title,{body:detail})}catch{}
}
function notify(type,title,detail,opts={}){
  if(prefs.notifications===false&&type!=="welcome")return null;
  if(opts.dedupe&&notifications.some(n=>n.dedupe===opts.dedupe))return null;
  const n={id:Date.now()+"-"+Math.random().toString(36).slice(2,8),type,title,detail,
    params:opts.params||{},uid:opts.uid||null,page:opts.page||null,
    dedupe:opts.dedupe||null,ts:Date.now(),read:false};
  notifications=[n,...notifications].slice(0,50);
  saveNotifications();renderNotifications();
  if(type==="grading"||type==="review")browserNotify(title,detail);
  return n;
}
function notifBrowserStatusText(){
  if(!("Notification" in window))return isUrdu()?"اس براؤزر میں براؤزر اطلاعات دستیاب نہیں۔":"Browser notifications are not supported in this browser.";
  if(Notification.permission==="denied")return isUrdu()?"براؤزر اطلاعات بلاک ہیں — براؤزر ترتیبات سے اجازت دیں۔":"Browser notifications are blocked — allow them in your browser site settings.";
  if(prefs.browserNotifications&&Notification.permission==="granted")return isUrdu()?"براؤزر اطلاعات فعال ہیں۔":"Browser notifications are on.";
  return isUrdu()?"جانچ مکمل ہونے اور جائزے کی اطلاع کے لیے فعال کریں۔":"Turn on to get system alerts when grading finishes or a sheet needs review.";
}
function syncNotifControls(){
  const unread=notifications.filter(n=>!n.read).length;
  const badge=$("notifUnreadCount");if(badge)badge.textContent=unread;
  const bell=$("notifBellBadge");
  if(bell){bell.textContent=unread;bell.hidden=!unread}
  const supported="Notification" in window;
  const on=!!prefs.browserNotifications&&supported&&Notification.permission==="granted";
  ["notifBrowserToggle","settingBrowserNotifications"].forEach(id=>{
    const el=$(id);if(el){el.checked=on;el.disabled=!supported}});
  const sn=$("settingNotifications");if(sn)sn.checked=prefs.notifications!==false;
  ["notifBrowserStatus","settingNotifStatus"].forEach(id=>{
    const el=$(id);if(el)el.textContent=notifBrowserStatusText()});
}
function renderNotifications(){
  const list=$("notifList");syncNotifControls();if(!list)return;
  if(!notifications.length){
    list.innerHTML=saved.length
      ?'<div class="emptystate allclear">🔔 '+(isUrdu()?"ابھی کوئی اطلاع نہیں۔":"No notifications yet.")+"</div>"
      :emptyDash(isUrdu()?"ابھی کوئی اطلاع نہیں۔ نمونہ ڈیٹا لوڈ کریں یا پہلا بیچ چیک کریں۔":"No notifications yet. Load sample data or grade your first batch.");
    list.querySelectorAll("[data-dash-sample]").forEach(b=>b.onclick=loadDashSample);
    return;
  }
  list.innerHTML=notifications.slice(0,8).map(n=>{
    const [title,detail]=notifText(n);
    return '<button class="recentitem notifitem'+(n.read?"":" unread")+'" data-notif-id="'+n.id+'">'+
      '<span class="notificon">'+(NOTIF_ICONS[n.type]||"🔔")+"</span>"+
      "<div class=\"notifbody\"><b>"+escapeHTML(title)+"</b><small>"+escapeHTML(detail)+"</small></div>"+
      '<span class="notifmeta">'+(n.read?"":'<i class="unreaddot"></i>')+
      "<small>"+relTime(n.ts)+"</small></span></button>";
  }).join("")+(notifications.length>8?'<p class="hint">+ '+(notifications.length-8)+
    (isUrdu()?" مزید اطلاعات محفوظ ہیں۔":" older notification(s) stored.")+"</p>":"");
  list.querySelectorAll("[data-notif-id]").forEach(b=>b.onclick=()=>{
    const n=notifications.find(x=>x.id===b.dataset.notifId);if(!n)return;
    n.read=true;saveNotifications();renderNotifications();
    if(n.uid){const r=saved.find(x=>x.uid===n.uid)||batchResults.find(x=>x.uid===n.uid);
      if(r){openStudentDetail(r);return}}
    if(n.page)page(n.page);
  });
}
async function setBrowserNotifications(on){
  if(!on){prefs.browserNotifications=false;saveJSON(prefsKey,prefs);syncNotifControls();
    toast(isUrdu()?"براؤزر اطلاعات بند":"Browser notifications off","info");return}
  if(!("Notification" in window)){
    toast(isUrdu()?"اس براؤزر میں اطلاعات دستیاب نہیں":"Notifications are not supported in this browser","error");
    syncNotifControls();return}
  let perm=Notification.permission;
  if(perm==="default"){try{perm=await Notification.requestPermission()}catch{perm="denied"}}
  if(perm==="granted"){prefs.browserNotifications=true;saveJSON(prefsKey,prefs);
    toast(isUrdu()?"براؤزر اطلاعات فعال ہیں":"Browser notifications on","success");
    browserNotify(isUrdu()?"اطلاعات فعال":"Notifications on",
      isUrdu()?"جانچ اور جائزے کی خبریں یہاں ملیں گی۔":"Grading and review alerts will appear here.");}
  else{prefs.browserNotifications=false;saveJSON(prefsKey,prefs);
    toast(isUrdu()?"اطلاعات کی اجازت نہیں ملی":"Notification permission was not granted","error")}
  syncNotifControls();
}

/* ---------- Dashboard ---------- */
function storageBytes(){
  let total=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);
    total+=(k.length+(localStorage.getItem(k)||"").length)*2}
  return total;
}
const fmtBytes=b=>b<1024?b+" B":b<1048576?(b/1024).toFixed(1)+" KB":(b/1048576).toFixed(2)+" MB";
function engineMode(){return window.EXAMVISION_PYTHON?"Python / OpenCV (local server)":"Browser / OpenCV.js (offline)"}
function reviewReasons(r){
  const reasons=[],c=r.counts||{};
  if(c.multiple)reasons.push(c.multiple+" multiple-mark question(s)");
  if(c.review)reasons.push(c.review+" ambiguous question(s)");
  const id=r.identity,ocr=r.roll_ocr;
  if(id?.needs_review||ocr?.needs_review)reasons.push("low-confidence OCR roll");
  else if(id?.source==="ocr"&&id.confidence!=null&&id.confidence<0.6)reasons.push("low-confidence OCR roll");
  return reasons;
}
const emptyDash=msg=>'<div class="emptystate">'+msg+
  '<br><button class="button secondary dash-empty-btn" data-dash-sample>Load sample dashboard data</button></div>';
function dashBars(rows){
  return rows.map(([label,pct,note])=>
    '<div class="barrow dashbar"><span class="dashbarlabel" title="'+escapeHTML(label)+'">'+escapeHTML(label)+
    '</span><span class="bar"><i class="'+(pct>=70?"easy":pct>=50?"gold":"hard")+
    '" style="width:'+Math.max(2,Math.min(100,pct))+'%"></i></span><span class="tag">'+
    pct.toFixed(1)+"%"+(note?' <small>'+escapeHTML(note)+"</small>":"")+"</span></div>").join("");
}
function renderDashboardV3(){
  renderDashboard();
  const st=stats(saved);
  animateCounter($("dashSheets"),saved.length);
  animateCounter($("dashRoster"),roster.length);
  if(st){animateCounter($("dashAverage"),st.average,v=>v.toFixed(1)+"%");
         animateCounter($("dashPass"),st.passPct,v=>v.toFixed(1)+"%")}
  else{$("dashAverage").textContent="—";$("dashPass").textContent="—"}
  $("systemStatus").textContent="Engine: "+engineMode()+" · Storage used: "+fmtBytes(storageBytes())+
    " · "+profiles.length+" exam profile(s) · ExamVision v"+V3_VERSION;
  /* Greeting header */
  const now=new Date(),hour=now.getHours();
  $("dashGreeting").textContent="Assalam-o-Alaikum 👋";
  const profileSel=$("profileSelect");
  const profileName=profileSel&&profileSel.value!==""?
    profileSel.options[profileSel.selectedIndex].text:
    ($("subject").value+" · "+$("classLevel").value);
  $("dashGreetingSub").textContent=
    now.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"})+
    " · "+(hour<12?"Good morning":hour<17?"Good afternoon":"Good evening")+
    " · Current exam: "+profileName;
  /* Notifications panel (replaces Review Queue) */
  renderNotifications();
  /* Performance trend: average % per exam, chronological */
  const byExam=new Map();
  saved.forEach(r=>{const k=r.exam||"Exam";
    if(!byExam.has(k))byExam.set(k,{sum:0,n:0,latest:0});
    const g=byExam.get(k);g.sum+=r.percentage;g.n++;
    g.latest=Math.max(g.latest,new Date(r.date).getTime()||0)});
  const trend=[...byExam.entries()].sort((a,b)=>a[1].latest-b[1].latest)
    .map(([k,g])=>[k,g.sum/g.n,g.n+" sheet(s)"]);
  $("dashTrend").innerHTML=trend.length?dashBars(trend)+
    (trend.length<2?'<p class="hint">Grade another exam to see the trend over time.</p>':"")
    :emptyDash("No exams graded yet.");
  /* Subject comparison */
  const bySubject=new Map();
  saved.forEach(r=>{const k=r.subject||(r.exam||"").split("—")[0].trim()||"Subject";
    if(!bySubject.has(k))bySubject.set(k,{sum:0,n:0});
    const g=bySubject.get(k);g.sum+=r.percentage;g.n++});
  const subjects=[...bySubject.entries()].map(([k,g])=>[k,g.sum/g.n,g.n+" sheet(s)"])
    .sort((a,b)=>b[1]-a[1]);
  $("dashSubjects").innerHTML=subjects.length?dashBars(subjects)
    :emptyDash("No subjects yet.");
  /* Top students + attention (per-student average) */
  const byStudent=new Map();
  saved.forEach(r=>{const k=(r.student_id||r.name);
    if(!byStudent.has(k))byStudent.set(k,{name:r.name,roll:r.student_id,sum:0,n:0,fails:0,pass:r.pass_percentage??33});
    const g=byStudent.get(k);g.sum+=r.percentage;g.n++;if(!ensureFields(r).passed)g.fails++});
  const students=[...byStudent.values()].map(g=>({...g,avg:g.sum/g.n}));
  const studentRow=(g,badge)=>'<div class="recentitem"><div><b>'+escapeHTML(g.name)+"</b><small>"+
    (g.roll?"Roll "+escapeHTML(g.roll)+" · ":"")+g.n+" result(s)"+(g.fails?" · "+g.fails+" fail":"")+
    '</small></div><div>'+badge+" <b>"+g.avg.toFixed(1)+"%</b></div></div>";
  const medals=["🥇","🥈","🥉"];
  $("dashTop").innerHTML=students.length?
    [...students].sort((a,b)=>b.avg-a.avg).slice(0,3)
      .map((g,i)=>studentRow(g,medals[i])).join("")
    :emptyDash("No students graded yet.");
  const attention=students.filter(g=>g.fails||g.avg<g.pass+15)
    .sort((a,b)=>a.avg-b.avg).slice(0,3);
  $("dashAttention").innerHTML=students.length?(attention.length?
    attention.map(g=>studentRow(g,'<span class="pill '+(g.avg<g.pass?"fail":"review")+'">'+
      (g.avg<g.pass?"Below pass":"Near pass")+"</span>")).join("")
    :'<div class="emptystate allclear">✅ Every student is comfortably above the pass mark.</div>')
    :emptyDash("Nothing to flag yet.");
  /* Recent activity, newest first */
  const recent=[...saved].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,6);
  $("recentResults").innerHTML=recent.length?recent.map(r=>
    '<div class="recentitem"><div><b>'+escapeHTML(r.name)+"</b><small>"+escapeHTML(r.exam)+" · "+
    new Date(r.date).toLocaleDateString()+'</small></div><div class="recentmeta"><span class="pill grade">'+escapeHTML(r.grade)+
    '</span> <span class="pill '+(r.passed?"pass":"fail")+'">'+escapeHTML(r.status)+"</span> <b>"+
    r.percentage+"%</b></div></div>").join("")
    :emptyDash("No results yet. Run the sample demo or grade your first batch.");
  /* System health */
  const idCounts={qr:0,ocr:0,manual:0};let ocrConf=[];
  saved.forEach(r=>{const src=r.identity?.source;
    if(src==="qr")idCounts.qr++;else if(src==="ocr"){idCounts.ocr++;
      if(r.identity.confidence!=null)ocrConf.push(r.identity.confidence)}
    else idCounts.manual++});
  const bytes=storageBytes(),quota=5*1024*1024;
  const health=[
    ["Engine",engineMode()],
    ["Version","ExamVision v"+V3_VERSION],
    ["Sheets graded",String(saved.length)],
    ["Identity: QR / OCR / manual",idCounts.qr+" / "+idCounts.ocr+" / "+idCounts.manual],
    ["Average OCR confidence",ocrConf.length?
      Math.round(100*ocrConf.reduce((a,b)=>a+b,0)/ocrConf.length)+"%":"—"],
    ["Roster / profiles",roster.length+" students · "+profiles.length+" profile(s)"],
    ["Local storage",fmtBytes(bytes)+" of ~5 MB ("+Math.min(100,Math.round(100*bytes/quota))+"%)"]];
  $("dashHealth").innerHTML=health.map(([k,v])=>
    '<div class="healthitem"><small>'+escapeHTML(k)+"</small><strong>"+escapeHTML(v)+"</strong></div>").join("")+
    '<div class="healthitem healthstorage"><small>Storage meter</small>'+
    '<div class="storagebar"><i style="width:'+Math.min(100,100*bytes/quota)+'%"></i></div></div>';
  document.querySelectorAll("[data-dash-sample]").forEach(b=>b.onclick=loadDashSample);
  animateBars($("dashboard"));
  $("onboardTip").hidden=!!localStorage.getItem(onboardKey);
}
function loadDashSample(){
  const before=saved.length;
  $("dmcSampleBtn")?.click();
  if(saved.length===before&&before)toast("Sample data already loaded","info");
  page("dashboard");
}
const v2renderDashboard=renderDashboard;
renderDashboard=function(){
  v2renderDashboard();
  animateCounter($("metricSheets"),saved.length);
  const st=stats(saved);
  if(st){animateCounter($("metricAverage"),st.average,v=>v.toFixed(1)+"%");
         animateCounter($("metricPass"),st.passPct,v=>v.toFixed(1)+"%")}
};

/* ---------- Roster ---------- */
function saveRoster(){saveJSON(rosterKey,roster)}
function renderRoster(){
  const q=($("rosterSearch").value||"").toLowerCase();
  const rows=roster.filter(s=>!q||(s.roll+" "+s.name+" "+(s.class||"")).toLowerCase().includes(q));
  $("rosterCount").textContent=roster.length+" student(s) on roster";
  $("rosterRows").innerHTML=rows.length?rows.map(s=>
    "<tr><td><b>"+escapeHTML(s.roll)+"</b></td><td>"+escapeHTML(s.name)+"</td><td>"+escapeHTML(s.class||"—")+
    '</td><td><button class="textbutton" data-edit="'+escapeHTML(s.roll)+'">Edit</button> '+
    '<button class="textbutton" data-del="'+escapeHTML(s.roll)+'">Delete</button></td></tr>').join("")
    :'<tr><td colspan="4">No students yet. Add one, import a CSV, or load the sample roster.</td></tr>';
  $("rosterRows").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>{
    const s=roster.find(x=>x.roll===b.dataset.edit);if(!s)return;editingRoll=s.roll;
    $("rosterRoll").value=s.roll;$("rosterName").value=s.name;$("rosterClass").value=s.class||"";
    $("rosterFormTitle").textContent="Edit student";$("saveStudentBtn").textContent="Save changes";
    $("cancelStudentEdit").hidden=false;$("rosterName").focus();
  });
  $("rosterRows").querySelectorAll("[data-del]").forEach(b=>b.onclick=async()=>{
    if(await confirmModal("Delete student?","Remove roll "+b.dataset.del+" from the roster?","Delete")){
      roster=roster.filter(x=>x.roll!==b.dataset.del);saveRoster();renderRoster();toast("Student removed","success");
    }});
}
function upsertStudent(s){
  const i=roster.findIndex(x=>x.roll===s.roll);
  if(i>=0)roster[i]=s;else roster.push(s);
  roster.sort((a,b)=>a.roll.localeCompare(b.roll,undefined,{numeric:true}));
}
function parseRosterCsv(text){
  const lines=text.replace(/^\uFEFF/,"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  if(lines.length&&/roll/i.test(lines[0])&&/name/i.test(lines[0]))lines.shift();
  const out=[];
  for(const line of lines){
    const parts=line.split(/[,;\t]/).map(x=>x.trim().replace(/^"|"$/g,""));
    if(parts.length>=2&&parts[0]&&parts[1])out.push({roll:parts[0],name:parts[1],class:parts[2]||""});
  }
  return out;
}
function matchRoster(item){
  const base=item.file.replace(/\.[^.]+$/,"").toLowerCase();
  const hit=roster.find(s=>{
    const roll=s.roll.toLowerCase();
    return base===roll||base.endsWith("_"+roll)||base.endsWith("-"+roll)||base.endsWith(" "+roll)||
           base.includes("roll"+roll)||base===s.name.toLowerCase().replace(/\s+/g,"_");
  });
  if(hit){item.name=hit.name;item.student_id=hit.roll;return true}
  return false;
}

/* ---------- Exam profiles ---------- */
const PROFILE_FIELDS=[...BOARD_FIELDS,"count","choices","points","penalty","threshold"];
function renderProfiles(){
  const sel=$("profileSelect"),current=sel.value;
  sel.innerHTML='<option value="">— Current setup (unsaved) —</option>'+
    profiles.map((p,i)=>'<option value="'+i+'">'+escapeHTML(p.name)+"</option>").join("");
  sel.value=current;
}
function applyProfile(p){
  PROFILE_FIELDS.forEach(id=>{if(p.fields[id]!==undefined&&$(id))$(id).value=p.fields[id]});
  $("thresholdLabel").textContent=$("threshold").value;
  persistSetup();configurationChanged();
  toast('Profile "'+p.name+'" loaded — upload its answer key to grade',"success");
}

/* ---------- Answer key editor ---------- */
function keyValidation(){
  const box=$("keyValidation");
  if(!keySource){box.hidden=true;return}
  const n=keySource.n,choices=keySource.choices;
  const missing=key.map((v,i)=>letters.slice(0,choices).includes(v)?null:i+1).filter(Boolean);
  const counts={};key.forEach(v=>{if(v)counts[v]=(counts[v]||0)+1});
  const dist=letters.slice(0,choices).split("").map(l=>l+":"+(counts[l]||0)).join("  ");
  box.hidden=false;
  box.classList.toggle("error",missing.length>0);
  box.textContent=missing.length
    ?"⚠ Key incomplete — question(s) "+missing.join(", ")+" still need an answer.  Distribution: "+dist
    :"✓ Key complete: "+n+" answers.  Distribution: "+dist+
      (Object.keys(counts).length===1?"  ⚠ All answers are identical — double-check the key.":"");
}
const v2renderKey=renderKey;
renderKey=function(){
  v2renderKey();
  if(keySource){
    const cells=$("keyGrid").children;
    key.forEach((v,i)=>{
      const cell=cells[i];if(!cell)return;cell.classList.add("editable");
      cell.classList.toggle("missing",!letters.slice(0,keySource.choices).includes(v));
      const opts=document.createElement("div");opts.className="keyopts";
      letters.slice(0,keySource.choices).split("").forEach(l=>{
        const b=document.createElement("button");b.type="button";b.textContent=l;
        b.classList.toggle("sel",v===l);b.title="Set Q"+(i+1)+" = "+l;
        b.onclick=()=>{key[i]=l;renderKey();toast("Q"+(i+1)+" set to "+l,"success")};
        opts.append(b);
      });
      cell.append(opts);
    });
    $("keySummary").textContent=key.filter(x=>x).length+"/"+keySource.n+" answers · "+keySource.choices+" options · click to edit";
  }
  keyValidation();
};
function createManualKey(){
  const n=Math.max(5,Math.min(50,Math.floor(Number($("count").value)||20)));
  const c=Number($("choices").value);
  $("count").value=n;key=Array(n).fill("");keySource={filename:"Manual key (click options below)",n,choices:c,image:null};
  renderKey();setKeyStatus("Manual key started — click the correct option for every question.");
  toast("Manual key editor ready","info");
}

/* ---------- Queue / batch tools ---------- */
const v2renderQueue=renderQueue;
renderQueue=function(){
  v2renderQueue();
  const rows=$("queue").children;
  queue.forEach((item,i)=>{
    const row=rows[i];if(!row)return;
    row.style.animationDelay=(i*0.04)+"s";
    const tools=document.createElement("span");tools.className="queuetools";
    const up=document.createElement("button");up.textContent="↑";up.title="Move up";up.disabled=busy||i===0;
    up.onclick=()=>{[queue[i-1],queue[i]]=[queue[i],queue[i-1]];renderQueue()};
    const down=document.createElement("button");down.textContent="↓";down.title="Move down";down.disabled=busy||i===queue.length-1;
    down.onclick=()=>{[queue[i+1],queue[i]]=[queue[i],queue[i+1]];renderQueue()};
    tools.append(up,down);row.append(tools);
    if(item.state==="error")row.title=item.error||"Failed";
  });
  const failed=queue.filter(x=>x.state==="error").length;
  $("retryFailedBtn").hidden=!failed||busy;
  $("retryFailedBtn").textContent="↻ Retry failed sheets only ("+failed+")";
};
const v2addFiles=addFiles;
addFiles=async function(files){
  const before=queue.length;
  await v2addFiles(files);
  let matched=0;
  queue.slice(before).forEach(item=>{if(matchRoster(item))matched++});
  if(matched){renderQueue();toast(matched+" sheet(s) auto-matched to roster names","success")}
};
const v2grade=grade;
grade=async function(){
  showLoading(window.EXAMVISION_PYTHON?"Grading with Python/OpenCV…":"Loading CV engine & grading…");
  try{
    await v2grade();
    if(batchResults.length){
      toast(batchResults.length+" sheet(s) graded successfully","success");
      notify("grading","Grading complete",
        batchResults.length+" sheet(s) graded"+(batchResults[0]?.exam?" · "+batchResults[0].exam:""),
        {params:{count:batchResults.length,exam:batchResults[0]?.exam||""},page:"history"});
      batchResults.forEach(r=>{
        const reasons=reviewReasons(r);
        if(reasons.length)notify("review","Sheet needs review",
          r.name+" · "+reasons.join(" · "),
          {uid:r.uid,dedupe:"review-"+r.uid,params:{name:r.name,reasons:reasons.join(" · "),
            reasonsUr:reasons.join(" · ").replace(/multiple-mark question\(s\)/g,"متعدد نشان والے سوال")
              .replace(/ambiguous question\(s\)/g,"مبہم سوال").replace("low-confidence OCR roll","کم اعتماد OCR رول")}});
        const id=r.identity;
        if(id?.source==="ocr")notify("identity-ocr","Student identified by OCR",
          r.name+" · Roll "+(id.student_id||r.student_id||"")+
          (id.confidence!=null?" · "+Math.round(id.confidence*100)+"% confidence":""),
          {uid:r.uid,dedupe:"id-ocr-"+r.uid,
           params:{name:r.name,roll:id.student_id||r.student_id||"",confidence:id.confidence}});
        else if(id?.source==="qr")notify("identity-qr","Student identified by QR",
          r.name+" · Roll "+(id.student_id||r.student_id||""),
          {uid:r.uid,dedupe:"id-qr-"+r.uid,
           params:{name:r.name,roll:id.student_id||r.student_id||""}});
      });
      confetti();renderDashboardV3();
    }
  }finally{hideLoading();renderQueue()}
};
async function retryFailed(){
  const failed=queue.filter(x=>x.state==="error");
  if(!failed.length){toast("No failed sheets to retry","info");return}
  const all=queue;queue=failed;
  try{await grade()}finally{queue=all;renderQueue()}
}
const v2loadAnswerKey=loadAnswerKey;
loadAnswerKey=async function(file){
  showLoading("Reading answer key…");
  try{await v2loadAnswerKey(file);
    if(keySource)toast("Answer key verified and ready","success");
  }finally{hideLoading()}
};

/* ---------- Results management + analytics ---------- */
function visibleResults(){
  const q=($("resultSearch").value||"").toLowerCase(),f=$("resultFilter").value,sort=$("resultSort").value;
  let rows=saved.filter(r=>(!q||(r.name+" "+(r.student_id||"")).toLowerCase().includes(q))&&
    (!f||r.status===f||r.grade===f));
  const groups={};saved.forEach(r=>{(groups[r.exam]=groups[r.exam]||[]).push(r)});
  Object.values(groups).forEach(g=>merit(g));
  if(sort==="marks")rows.sort((a,b)=>b.score-a.score);
  else if(sort==="name")rows.sort((a,b)=>a.name.localeCompare(b.name));
  else if(sort==="date")rows.sort((a,b)=>new Date(b.date)-new Date(a.date));
  else rows.sort((a,b)=>(a.position||999)-(b.position||999)||b.score-a.score);
  return rows;
}
function renderAnalyticsExtras(){
  const ranked=merit(saved);
  const medals=["🥇","🥈","🥉"],cls=["first","second","third"];
  $("podium").innerHTML=saved.length?ranked.slice(0,3).map((r,i)=>
    '<div class="podiumcard '+cls[i]+'" style="animation-delay:'+(i*.12)+'s"><div class="medal">'+medals[i]+
    "</div><strong>"+escapeHTML(r.name)+"</strong><small>Position "+r.position+" · "+r.score+"/"+r.maximum+
    "</small><div><span class=\"pill grade\">"+r.grade+"</span> <b>"+r.percentage+"%</b></div></div>").join("")
    :'<div class="emptystate">Grade a batch to crown the position holders.</div>';
  const pass=saved.filter(r=>ensureFields(r).passed).length,fail=saved.length-pass;
  const pct=saved.length?Math.round(1000*pass/saved.length)/10:0;
  const C=2*Math.PI*52;
  $("passDonut").innerHTML=saved.length?
    '<svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Pass '+pct+'%">'+
    '<circle cx="70" cy="70" r="52" fill="none" stroke="#e5484d" stroke-width="17" opacity=".85"/>'+
    '<circle cx="70" cy="70" r="52" fill="none" stroke="#117a4d" stroke-width="17" stroke-linecap="round" '+
    'stroke-dasharray="'+(C*pct/100)+" "+C+'" transform="rotate(-90 70 70)"/>'+
    '<text x="70" y="66" text-anchor="middle" font-size="24" font-weight="800" fill="currentColor">'+pct+'%</text>'+
    '<text x="70" y="88" text-anchor="middle" font-size="12" fill="currentColor">PASS</text></svg>'+
    '<div class="donutlegend"><div>🟢 Pass: '+pass+"</div><div>🔴 Fail: "+fail+"</div></div>"
    :'<div class="emptystate">No results yet.</div>';
  const bins=Array(10).fill(0);
  saved.forEach(r=>bins[Math.min(9,Math.floor(r.percentage/10))]++);
  const max=Math.max(1,...bins);
  $("histogram").innerHTML=bins.map((n,i)=>
    '<div class="histcol" title="'+(i*10)+"–"+(i*10+9)+'%: '+n+' student(s)"><b>'+(n||"")+
    '</b><i style="height:'+Math.round(100*n/max)+'%"></i><small>'+(i*10)+"</small></div>").join("");
  const st=stats(saved);
  $("analyticsSummary").textContent=st?
    saved.length+" result(s) · average "+st.average.toFixed(1)+"% · median "+st.median.toFixed(1)+
    "% · highest "+st.highest.toFixed(1)+"% · pass "+st.passPct.toFixed(1)+"%"
    :"No saved results yet.";
}
const v2renderHistory=renderHistory;
renderHistory=function(){
  v2renderHistory();
  animateBars($("history"));
  document.querySelectorAll("#analytics .barrow,#gradeChart .barrow").forEach(row=>row.title=row.textContent.trim());
  renderAnalyticsExtras();
  const rows=visibleResults();
  const body=$("historyRows");body.replaceChildren();
  for(const r of rows){
    const tr=document.createElement("tr");tr.title="Open student detail";
    const sel=document.createElement("td");
    const cb=document.createElement("input");cb.type="checkbox";cb.checked=selectedResults.has(r.uid);
    cb.setAttribute("aria-label","Select "+r.name);
    cb.onclick=e=>{e.stopPropagation();cb.checked?selectedResults.add(r.uid):selectedResults.delete(r.uid);syncSelectionUI()};
    sel.append(cb);tr.append(sel);
    const cells=[r.name+(r.student_id?" ("+r.student_id+")":""),r.exam,r.score+" / "+r.maximum,r.percentage+"%"];
    cells.forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.append(td)});
    const g=document.createElement("td");g.innerHTML='<span class="pill grade">'+r.grade+"</span>";tr.append(g);
    const s=document.createElement("td");s.innerHTML='<span class="pill '+(r.passed?"pass":"fail")+'">'+r.status+"</span>";tr.append(s);
    [r.position||"—",r.counts.multiple+r.counts.review,new Date(r.date).toLocaleDateString()]
      .forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.append(td)});
    const act=document.createElement("td");
    const del=document.createElement("button");del.className="textbutton";del.textContent="Delete";
    del.onclick=async e=>{e.stopPropagation();
      if(await confirmModal("Delete result?","Delete "+r.name+"'s saved result?","Delete")){
        saved=saved.filter(x=>x.uid!==r.uid);selectedResults.delete(r.uid);
        saveJSON(storage,saved);renderHistory();renderGazette();toast("Result deleted","success");
      }};
    act.append(del);tr.append(act);
    tr.onclick=()=>openStudentDetail(r);
    body.append(tr);
  }
  if(!rows.length)body.innerHTML='<tr><td colspan="11">No results match. Grade a batch or clear search/filter.</td></tr>';
  syncSelectionUI();
};
function syncSelectionUI(){
  const n=selectedResults.size;
  $("deleteSelectedBtn").hidden=!n;
  $("deleteSelectedBtn").textContent="Delete selected ("+n+")";
}
function recomputeRecord(r){
  const c={correct:0,incorrect:0,blank:0,multiple:0,review:0};
  r.rows.forEach(x=>c[x.status]++);r.counts=c;
  r.score=Math.round((c.correct*r.points-c.incorrect*r.penalty)*1000)/1000;
  r.percentage=Math.round(10000*r.score/r.maximum)/100;
  r.grade=gradeFor(r.percentage);r.passed=r.percentage>=(r.pass_percentage??33);
  r.status=r.passed?"Pass":"Fail";
}
function openStudentDetail(r){
  ensureFields(r);
  const live=batchResults.find(x=>x.uid===r.uid);
  const img=live?.images?.graded;
  const card=openModal(
    "<h2>"+escapeHTML(r.name)+(r.student_id?" · Roll "+escapeHTML(r.student_id):"")+"</h2>"+
    "<p>"+escapeHTML(r.exam)+" · <b>"+r.score+"/"+r.maximum+"</b> · "+r.percentage+
    '% · <span class="pill grade">'+r.grade+'</span> <span class="pill '+(r.passed?"pass":"fail")+'">'+r.status+"</span></p>"+
    '<div class="detailgrid"><div>'+(img?'<img alt="Graded sheet" src="'+img+'">':
      '<div class="emptystate">Graded image is available right after grading;<br>saved records keep the question breakdown.</div>')+
    '</div><div class="tablewrap tall"><table><thead><tr><th>Q</th><th>Detected</th><th>Key</th><th>Status</th><th>Override</th></tr></thead><tbody id="detailRows"></tbody></table></div></div>'+
    '<div class="actions"><button class="button secondary" id="detailPrint">Print result card</button>'+
    '<button class="button primary" data-close>Close</button></div>');
  const body=card.querySelector("#detailRows");
  r.rows.forEach(row=>{
    const tr=document.createElement("tr");
    [row.question,row.answer||"—",row.key].forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.append(td)});
    const st=document.createElement("td");st.innerHTML='<span class="pill '+row.status+'">'+row.status+"</span>";tr.append(st);
    const td=document.createElement("td");const sel=document.createElement("select");
    [["auto","Auto"],["","Blank"],...letters.slice(0,r.choices).split("").map(x=>[x,x])]
      .forEach(([v,l])=>{const o=document.createElement("option");o.value=v;o.textContent=l;sel.append(o)});
    if(!row.original)row.original={answer:row.answer,status:row.status};
    sel.value=row.override===undefined?"auto":row.override;
    sel.onchange=()=>{
      if(sel.value==="auto"){row.answer=row.original.answer;row.status=row.original.status;delete row.override}
      else{row.override=sel.value;row.answer=sel.value;
        row.status=row.answer?(row.answer===row.key?"correct":"incorrect"):"blank"}
      recomputeRecord(r);
      if(saved.some(x=>x.uid===r.uid))saveJSON(storage,saved);
      toast("Updated: "+r.score+"/"+r.maximum+" · "+r.percentage+"% · "+r.grade+" "+r.status,"success");
      renderHistory();
    };
    td.append(sel);tr.append(td);body.append(tr);
  });
  card.querySelector("#detailPrint").onclick=()=>printResultCards([r]);
}
function resultCardHTML(r){
  const b=recordBoard(r);
  return '<div class="resultcard"><div class="resultcard-head"><div class="rc-brand">EV<span>.</span></div><div>'+
    '<div class="rc-board">'+escapeHTML(b.board)+'</div><div class="rc-sub">'+escapeHTML(boardLine(b))+
    '</div><div class="rc-title">RESULT CARD — OBJECTIVE (MCQ) COMPONENT</div></div>'+
    '<div class="rc-centre">'+(b.centre_code?"Centre: "+escapeHTML(b.centre_code):"")+"</div></div>"+
    '<div class="rc-student"><b>'+escapeHTML(r.name)+"</b>"+
    (r.student_id?" · Roll No: <b>"+escapeHTML(r.student_id)+"</b>":"")+" · "+escapeHTML(r.exam)+"</div>"+
    '<div class="resultmetrics">'+
    [["Obtained",r.score+" / "+r.maximum],["Percentage",r.percentage+"%"],["Grade",r.grade],["Result",r.status]]
      .map(([k,v])=>'<div class="metric"><small>'+k+"</small><strong>"+v+"</strong></div>").join("")+"</div></div>";
}
function printResultCards(records){
  if(!records.length){toast("No results to print","info");return}
  const w=window.open("","_blank");
  if(!w){toast("Allow pop-ups to print result cards","error");return}
  w.document.write("<!doctype html><title>ExamVision Result Cards</title>"+
    '<link rel="stylesheet" href="style.css"><body class="print-cards" style="display:block;padding:24px">'+
    records.map(resultCardHTML).join("")+
    "<script>window.onload=()=>setTimeout(()=>window.print(),350)<\/script></body>");
  w.document.close();
}

/* ---------- Settings / backup ---------- */
function renderSettings(){
  applyPrefs();
  $("engineStatus").textContent="Engine: "+engineMode()+" · Version "+V3_VERSION+
    " · "+saved.length+" result(s), "+roster.length+" roster student(s), "+profiles.length+" profile(s)";
  const bytes=storageBytes(),quota=5*1024*1024;
  $("storageText").textContent="Storage used: "+fmtBytes(bytes)+" of ~5 MB browser quota ("+
    Math.min(100,Math.round(100*bytes/quota))+"%)";
  requestAnimationFrame(()=>$("storageBarFill").style.width=Math.min(100,100*bytes/quota)+"%");
}
function downloadBlob(content,filename,type){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([content],{type}));a.download=filename;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1200);
}
function exportBackup(){
  const data={app:"ExamVision",version:V3_VERSION,exported:new Date().toISOString(),
    results:saved,roster,profiles,prefs,setup:loadJSON(setupStorage,{})};
  downloadBlob(JSON.stringify(data,null,2),"ExamVision_backup.json","application/json");
  notify("backup-export","Backup exported","ExamVision_backup.json downloaded.",{page:"settings"});
  toast("Backup exported","success");
}
async function importBackup(file){
  try{
    const data=JSON.parse(await file.text());
    if(data.app!=="ExamVision"||!Array.isArray(data.results))throw Error("Not an ExamVision backup file.");
    if(!await confirmModal("Import backup?","Replace current results, roster and profiles with the backup from "+
      (data.exported||"unknown date")+"?","Import"))return;
    saved=data.results;roster=Array.isArray(data.roster)?data.roster:[];
    profiles=Array.isArray(data.profiles)?data.profiles:[];
    if(data.prefs)prefs={...prefs,...data.prefs};
    saveJSON(storage,saved);saveRoster();saveJSON(profilesKey,profiles);
    if(data.setup)saveJSON(setupStorage,data.setup);
    loadSetup();applyPrefs();renderProfiles();renderDashboardV3();renderHistory();renderGazette();
    notify("backup-import","Backup imported",saved.length+" result(s) restored.",{params:{count:saved.length},page:"dashboard"});
    toast("Backup imported: "+saved.length+" result(s), "+roster.length+" student(s)","success");
  }catch(e){toast(e.message,"error")}
}

/* ---------- Help / shortcuts ---------- */
function openHelp(){
  openModal("<h2>ExamVision v4.3 — Help</h2>"+
   "<p><b>Workflow:</b> Dashboard → Grade sheets (setup + key + sheets) → review overrides → "+
   "Results &amp; analytics → Gazette print/export. Roster names auto-match sheet filenames containing the roll number. "+
   "Identity priority: QR code, then handwritten roll-number OCR (one digit per printed box), then manual entry; "+
   "low-confidence OCR digits are flagged for review. Grading, review and identity events appear in the dashboard Notifications panel (🔔), with optional browser notifications in Settings.</p>"+
   "<p><b>Keyboard:</b> <kbd>1</kbd>–<kbd>8</kbd> pages · <kbd>D</kbd> demo · <kbd>T</kbd> theme · "+
   "<kbd>?</kbd> help · <kbd>Esc</kbd> close</p>"+
   "<p><b>Privacy:</b> all processing and storage stay on this device. Export a backup from Settings before switching devices.</p>"+
   '<div class="actions"><button class="button secondary" id="helpGuide">Open teacher guide</button>'+
   '<button class="button primary" data-close>Close</button></div>');
  $("helpGuide").onclick=()=>{closeModal();page("guide")};
}

/* ---------- Wire up ---------- */
function initV3(){
  applyPrefs();
  if(prefs.defaultPass!==undefined&&!localStorage.getItem(setupStorage))
    $("passPercentage").value=prefs.defaultPass;
  renderProfiles();renderDashboardV3();renderRoster();renderQueue();
  $("gradeBtn").onclick=()=>grade();
  page("dashboard");
  $("themeToggle").onclick=toggleTheme;
  $("notifBell").onclick=()=>{page("dashboard");
    setTimeout(()=>$("notifPanel")?.scrollIntoView({behavior:animOn()?"smooth":"auto",block:"center"}),60)};
  $("notifMarkAll").onclick=()=>{notifications.forEach(n=>n.read=true);
    saveNotifications();renderNotifications();
    toast(isUrdu()?"تمام اطلاعات پڑھی ہوئی نشان زد":"All notifications marked read","success")};
  $("notifClear").onclick=()=>{notifications=[];saveNotifications();renderNotifications();
    toast(isUrdu()?"اطلاعات صاف ہو گئیں":"Notifications cleared","success")};
  $("notifBrowserToggle").onchange=e=>setBrowserNotifications(e.target.checked);
  $("settingBrowserNotifications").onchange=e=>setBrowserNotifications(e.target.checked);
  $("settingNotifications").onchange=e=>{prefs.notifications=e.target.checked;
    saveJSON(prefsKey,prefs);syncNotifControls();
    if(prefs.notifications)notify("settings","Notifications on","In-app notifications are enabled.",
      {params:{detail:"In-app notifications are enabled.",detailUr:"ایپ کے اندر اطلاعات فعال ہیں۔"},page:"settings"});
    toast(isUrdu()?(prefs.notifications?"اطلاعات فعال":"اطلاعات بند"):"Notifications "+(prefs.notifications?"on":"off"),"success")};
  if(localStorage.getItem(seenVersionKey)!==V3_VERSION){
    localStorage.setItem(seenVersionKey,V3_VERSION);
    notify("welcome","Welcome to ExamVision v"+V3_VERSION,
      "Notifications now live on the dashboard — grading, review and identity updates appear here.",
      {dedupe:"welcome-"+V3_VERSION,page:"dashboard"});
  }
  renderNotifications();
  $("helpBtn").onclick=openHelp;
  $("heroDemoBtn").onclick=()=>$("demoBtn").click();
  $("dashSampleBtn").onclick=loadDashSample;
  $("dismissOnboard").onclick=()=>{localStorage.setItem(onboardKey,"1");$("onboardTip").hidden=true};
  $("sampleBatchInfo").onclick=()=>openModal("<h2>50-student sample batch</h2>"+
    "<p>Download <b>ExamVision_50_Student_Test_Batch.zip</b> from the repository <code>samples/</code> folder, extract it, "+
    "then on Grade sheets: set 20 questions, 4 options, 1 mark, 0 penalty → upload <code>Answer_Key.png</code> as the key → "+
    "drop all 50 sheets from <code>Students/</code> → Evaluate. Expected scores are in <code>Expected_Results.csv</code>.</p>"+
    '<div class="actions"><button class="button primary" data-close>Close</button></div>');
  /* Roster */
  $("saveStudentBtn").onclick=()=>{
    const roll=$("rosterRoll").value.trim(),name=$("rosterName").value.trim();
    if(!roll||!name){toast("Roll number and name are required","error");return}
    if(editingRoll&&editingRoll!==roll)roster=roster.filter(x=>x.roll!==editingRoll);
    upsertStudent({roll,name,class:$("rosterClass").value.trim()});
    saveRoster();editingRoll=null;
    $("rosterRoll").value=$("rosterName").value=$("rosterClass").value="";
    $("rosterFormTitle").textContent="Add student";$("saveStudentBtn").textContent="Add student";
    $("cancelStudentEdit").hidden=true;renderRoster();toast("Student saved","success");
  };
  $("cancelStudentEdit").onclick=()=>{editingRoll=null;
    $("rosterRoll").value=$("rosterName").value=$("rosterClass").value="";
    $("rosterFormTitle").textContent="Add student";$("saveStudentBtn").textContent="Add student";
    $("cancelStudentEdit").hidden=true};
  $("rosterSearch").oninput=renderRoster;
  $("importRosterBtn").onclick=()=>$("rosterFile").click();
  $("rosterFile").onchange=async()=>{
    const f=$("rosterFile").files[0];$("rosterFile").value="";if(!f)return;
    const rows=parseRosterCsv(await f.text());
    if(!rows.length){toast("No valid roster rows found (roll,name,class)","error");return}
    rows.forEach(upsertStudent);saveRoster();renderRoster();
    toast(rows.length+" student(s) imported","success");
  };
  $("exportRosterBtn").onclick=()=>{
    if(!roster.length){toast("Roster is empty","info");return}
    downloadCsv([["roll","name","class"],...roster.map(s=>[s.roll,s.name,s.class||""])],"ExamVision_roster.csv");
    toast("Roster exported","success");
  };
  $("sampleRosterBtn").onclick=()=>{
    [["1001","Ali Raza","10-A"],["1002","Fatima Noor","10-A"],["1003","Usman Tariq","10-A"],
     ["1004","Ayesha Khan","10-B"],["1005","Bilal Ahmed","10-B"]]
     .forEach(([roll,name,cls])=>upsertStudent({roll,name,class:cls}));
    saveRoster();renderRoster();toast("Sample roster loaded","success");
  };
  /* Profiles */
  $("saveProfileBtn").onclick=()=>{
    const name=($("subject").value.trim()||"Exam")+" · "+$("classLevel").value.trim()+" · "+
      $("examSession").value+" "+$("examYear").value;
    const fields={};PROFILE_FIELDS.forEach(id=>fields[id]=$(id).value);
    const i=profiles.findIndex(p=>p.name===name);
    if(i>=0)profiles[i]={name,fields};else profiles.push({name,fields});
    saveJSON(profilesKey,profiles);renderProfiles();
    $("profileSelect").value=profiles.findIndex(p=>p.name===name);
    toast('Profile saved: '+name,"success");
  };
  $("profileSelect").onchange=()=>{
    const p=profiles[Number($("profileSelect").value)];
    if(p)applyProfile(p);
  };
  $("deleteProfileBtn").onclick=async()=>{
    const i=Number($("profileSelect").value),p=profiles[i];
    if(!p){toast("Select a profile first","info");return}
    if(await confirmModal("Delete profile?",'Delete exam profile "'+p.name+'"?',"Delete")){
      profiles.splice(i,1);saveJSON(profilesKey,profiles);renderProfiles();toast("Profile deleted","success");
    }};
  /* Key editor */
  $("manualKeyBtn").onclick=createManualKey;
  $("exportKeyBtn").onclick=()=>{
    if(!keySource||key.some(x=>!x)){toast("Complete the answer key first","error");return}
    downloadCsv([["question","answer"],...key.map((v,i)=>[i+1,v])],"ExamVision_answer_key.csv");
    toast("Answer key exported","success");
  };
  $("retryFailedBtn").onclick=retryFailed;
  /* Template */
  ["count","choices"].forEach(id=>$(id).addEventListener("change",()=>{
    if(!$("template").hidden)refreshTemplate();
  }));
  $("templateTitle").addEventListener("input",()=>{
    if(!$("template").hidden)refreshTemplate();
  });
  $("printBlanksBtn").onclick=()=>{
    const copies=Math.max(1,Math.min(200,Number($("sheetCopies").value)||1));
    const src=ExamVision.sheet(Number($("count").value),Number($("choices").value),
      $("templateTitle").value,null,"","",
      {rollBoxes:$("templateRollBoxes")?.checked?Number($("templateRollLength")?.value||6):0}
      ).toDataURL("image/png");
    const w=window.open("","_blank");
    if(!w){toast("Allow pop-ups to print blank sheets","error");return}
    w.document.write("<!doctype html><title>ExamVision Blank Sheets</title><body style='margin:0'>"+
      Array.from({length:copies},()=>'<img src="'+src+'" style="width:100%;page-break-after:always">').join("")+
      "<script>window.onload=()=>setTimeout(()=>window.print(),400)<\/script></body>");
    w.document.close();toast(copies+" blank sheet(s) ready to print","success");
  };
  /* Results */
  ["resultSearch","resultFilter","resultSort"].forEach(id=>$(id).addEventListener("input",renderHistory));
  $("selectAllResults").onchange=e=>{
    visibleResults().forEach(r=>e.target.checked?selectedResults.add(r.uid):selectedResults.delete(r.uid));
    renderHistory();
  };
  $("deleteSelectedBtn").onclick=async()=>{
    if(!selectedResults.size)return;
    if(await confirmModal("Delete selected?","Delete "+selectedResults.size+" saved result(s)?","Delete")){
      saved=saved.filter(r=>!selectedResults.has(r.uid));selectedResults.clear();
      saveJSON(storage,saved);renderHistory();renderGazette();renderDashboardV3();
      toast("Selected results deleted","success");
    }};
  $("clearHistory").onclick=async()=>{
    if(!saved.length){toast("No saved results","info");return}
    if(await confirmModal("Clear all results?","Clear all locally saved evaluations?","Clear")){
      saved=[];selectedResults.clear();localStorage.removeItem(storage);
      renderHistory();renderGazette();renderDashboardV3();toast("Results cleared","success");
    }};
  $("exportExcelBtn").onclick=()=>{
    if(!saved.length){toast("No results to export","info");return}
    const rows=[["Student","Roll","Exam","Score","Maximum","Percentage","Grade","Status","Position"],
      ...merit(saved).map(r=>[r.name,r.student_id||"",r.exam,r.score,r.maximum,r.percentage,r.grade,r.status,r.position||""])];
    downloadBlob("\uFEFF"+rows.map(r=>r.map(csvCell).join(";")).join("\r\n"),
      "ExamVision_results_excel.csv","text/csv;charset=utf-8");
    toast("Excel CSV exported","success");
  };
  $("copySummaryBtn").onclick=async()=>{
    const st=stats(saved);
    const text=st?$("exam").value+" — "+saved.length+" student(s), average "+st.average.toFixed(1)+
      "%, pass "+st.passPct.toFixed(1)+"%, highest "+st.highest.toFixed(1)+"% (ExamVision v4.3)"
      :"No saved results yet.";
    try{await navigator.clipboard.writeText(text);toast("Summary copied to clipboard","success")}
    catch{const ta=document.createElement("textarea");ta.value=text;document.body.append(ta);
      ta.select();document.execCommand("copy");ta.remove();toast("Summary copied","success")}
  };
  $("printAllCardsBtn").onclick=()=>printResultCards(visibleResults());
  $("exportAnalyticsBtn").onclick=()=>{
    if(!saved.length){toast("No results for analytics","info");return}
    const st=stats(saved),rows=[["Metric","Value"],
      ["Total evaluated",saved.length],["Average %",st.average.toFixed(1)],
      ["Median %",st.median.toFixed(1)],["Highest %",st.highest.toFixed(1)],
      ["Lowest %",st.lowest.toFixed(1)],["Pass %",st.passPct.toFixed(1)],[],["Grade","Students"]];
    GRADE_BANDS.forEach(([,g])=>rows.push([g,saved.filter(r=>r.grade===g).length]));
    rows.push([],["Question","% correct"]);
    const matching=saved.filter(r=>r.key&&key.length&&r.key.join("")===key.join(""));
    if(matching.length)key.forEach((_,i)=>rows.push(["Q"+(i+1),
      Math.round(100*matching.filter(r=>r.rows[i]?.status==="correct").length/matching.length)]));
    downloadCsv(rows,"ExamVision_analytics.csv");toast("Analytics exported","success");
  };
  $("printAnalyticsBtn").onclick=()=>window.print();
  /* Settings */
  $("settingTheme").onchange=e=>{prefs.theme=e.target.value;applyPrefs()};
  $("settingAnimations").onchange=e=>{prefs.animations=e.target.checked;applyPrefs();
    toast("Animations "+(prefs.animations?"on":"off"),"success")};
  $("settingConfetti").onchange=e=>{prefs.confetti=e.target.checked;applyPrefs()};
  $("settingPass").onchange=e=>{prefs.defaultPass=Math.max(0,Math.min(100,Number(e.target.value)||33));
    $("passPercentage").value=prefs.defaultPass;persistSetup();applyPrefs();
    toast("Default pass mark: "+prefs.defaultPass+"%","success")};
  $("exportBackupBtn").onclick=exportBackup;
  $("importBackupBtn").onclick=()=>$("backupFile").click();
  $("backupFile").onchange=()=>{const f=$("backupFile").files[0];$("backupFile").value="";if(f)importBackup(f)};
  $("clearAllDataBtn").onclick=async()=>{
    if(await confirmModal("Clear ALL data?","Delete results, roster, profiles, setup and preferences from this browser? Export a backup first if unsure.","Clear everything")){
      [storage,setupStorage,rosterKey,profilesKey,prefsKey,onboardKey,notifKey,seenVersionKey].forEach(k=>localStorage.removeItem(k));
      notifications=[];
      saved=[];roster=[];profiles=[];selectedResults.clear();
      prefs={theme:"light",animations:true,confetti:true,defaultPass:33,notifications:true,browserNotifications:false};
      applyPrefs();renderProfiles();renderRoster();renderHistory();renderGazette();renderDashboardV3();renderSettings();
      toast("All local data cleared","success");
    }};
  /* Keyboard shortcuts */
  const order=["dashboard","grade","roster","template","history","gazette","guide","settings"];
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"){closeModal();return}
    const tag=(e.target.tagName||"").toLowerCase();
    if(tag==="input"||tag==="select"||tag==="textarea"||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.key>="1"&&e.key<="8")page(order[Number(e.key)-1]);
    else if(e.key==="?")openHelp();
    else if(e.key.toLowerCase()==="d")$("demoBtn").click();
    else if(e.key.toLowerCase()==="t")toggleTheme();
  });
  /* PWA service worker (relative path: works on Pages subpath + localhost) */
  if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost"||location.hostname==="127.0.0.1")){
    navigator.serviceWorker.register("sw.js").catch(()=>{});
  }
  window.ExamVisionV3={version:V3_VERSION,toast,page,renderDashboardV3,notify,renderNotifications,
    get notifications(){return notifications}};
}
initV3();
})();
