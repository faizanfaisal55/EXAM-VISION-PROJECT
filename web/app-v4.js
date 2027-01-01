"use strict";
/* ExamVision v4.1 layer: camera live scan, QR student identity,
   handwritten roll OCR controls, Urdu/English i18n with RTL, multi-subject DMC.
   Loaded after app-v3.js; wraps earlier functions without breaking them. */
(function(){
const V4_VERSION="4.3.0";
const langKey="examvision-lang-v4", rosterKey="examvision-roster-v3";
let lang=localStorage.getItem(langKey)==="ur"?"ur":"en";
const toast=(m,t)=>window.ExamVisionV3?ExamVisionV3.toast(m,t):console.log(m);
const rosterList=()=>{try{const r=JSON.parse(localStorage.getItem(rosterKey)||"[]");return Array.isArray(r)?r:[]}catch{return[]}};

/* ================= Urdu / English i18n ================= */
const UR={
"Dashboard":"ڈیش بورڈ","Grade sheets":"پرچے چیک کریں","Student roster":"طلبہ کی فہرست",
"Sheet designer":"شیٹ ڈیزائنر","Results & analytics":"نتائج و تجزیہ","Gazette / Merit list":"گزٹ / میرٹ لسٹ",
"DMC (All subjects)":"ڈی ایم سی (تمام مضامین)","Guide & CV pipeline":"رہنمائی و سی وی نظام","Settings":"ترتیبات",
"EXAMINATION WING":"شعبہ امتحانات","Board Assessment System · v4.3":"بورڈ اسیسمنٹ سسٹم · v4.3",
"Secure local processing":"محفوظ مقامی پروسیسنگ","Images never leave this device":"تصاویر اس آلے سے باہر نہیں جاتیں",
"Run sample demo":"نمونہ ڈیمو چلائیں","▷ Run sample demo":"▷ نمونہ ڈیمو چلائیں",
"EXAMVISION v4.3 / BOARD EXAMINATION SYSTEM":"ایگزام وژن v4.3 / بورڈ امتحانی نظام",
"Your examination control room: evaluations, merit, analytics and tools at a glance.":"آپ کا امتحانی کنٹرول روم: جانچ، میرٹ، تجزیہ اور اوزار ایک نظر میں۔",
"Grade answer sheets":"جوابی شیٹس چیک کریں",
"Board-grade OMR evaluation: verified marking, grades, merit positions and gazette reporting.":"بورڈ معیار کی او ایم آر جانچ: تصدیق شدہ مارکنگ، گریڈ، میرٹ پوزیشن اور گزٹ رپورٹ۔",
"Create standardized, printable optical mark sheets.":"معیاری، قابلِ طباعت آپٹیکل مارک شیٹس بنائیں۔",
"Grade distribution, pass percentage and question difficulty analysis.":"گریڈ تقسیم، کامیابی کا فیصد اور سوالوں کی مشکل کا تجزیہ۔",
"Official-style ranked result publication for the current batch.":"موجودہ بیچ کے لیے سرکاری طرز کی درجہ بند نتیجہ اشاعت۔",
"Explore the image processing behind automatic marking.":"خودکار مارکنگ کے پیچھے امیج پروسیسنگ کو سمجھیں۔",
"Roll numbers, auto-matching and class lists for board reporting.":"رول نمبر، خودکار ملان اور بورڈ رپورٹنگ کے لیے کلاس فہرستیں۔",
"Theme, animations, defaults, backup and data management.":"تھیم، اینیمیشن، ڈیفالٹ، بیک اپ اور ڈیٹا انتظام۔",
"Detailed Marks Certificate (DMC)":"تفصیلی نمبر سرٹیفکیٹ (ڈی ایم سی)",
"All subjects combined per student, ranked by grand total. Results are matched by roll number.":"ہر طالب علم کے تمام مضامین یکجا، مجموعی نمبروں کے مطابق درجہ بندی۔ نتائج رول نمبر سے ملائے جاتے ہیں۔",
"Welcome to ExamVision v4.3 👋":"ایگزام وژن v4.3 میں خوش آمدید 👋","Got it":"سمجھ گیا",
"BOARD EXAMINATION ASSESSMENT SYSTEM":"بورڈ امتحانی اسیسمنٹ سسٹم",
"Grade a full class in minutes,":"پوری کلاس چند منٹوں میں چیک کریں،",
"publish the gazette the same day.":"اور اسی دن گزٹ شائع کریں۔",
"Computer-vision OMR marking with board grades, merit positions, question analytics and printable result cards — fully offline, on this device.":"کمپیوٹر وژن او ایم آر مارکنگ، بورڈ گریڈ، میرٹ پوزیشن، سوالوں کا تجزیہ اور قابلِ طباعت رزلٹ کارڈ — مکمل آف لائن، اسی آلے پر۔",
"＋ New evaluation":"＋ نئی جانچ","♛ View gazette":"♛ گزٹ دیکھیں","📷 Scan with camera":"📷 کیمرے سے اسکین کریں",
"Sheets evaluated":"چیک شدہ شیٹس","Average score":"اوسط نمبر","Pass percentage":"کامیابی کا فیصد",
"Students on roster":"فہرست میں طلبہ","Quick actions":"فوری اقدامات",
"Everything a board examiner needs, one click away.":"بورڈ ممتحن کی ہر ضرورت، ایک کلک پر۔",
"Grade answer sheets — upload key + up to 100 sheets":"جوابی شیٹس چیک کریں — کلید + 100 تک شیٹس اپ لوڈ کریں",
"Roll numbers & auto-matching":"رول نمبر اور خودکار ملان","Printable blank templates":"قابلِ طباعت خالی ٹیمپلیٹ",
"Grades, difficulty, podium":"گریڈ، مشکل، پوڈیم","Merit list, print-ready":"میرٹ لسٹ، طباعت کے لیے تیار",
"Scan with camera":"کیمرے سے اسکین کریں","Live scan with auto-capture":"خودکار کیپچر کے ساتھ لائیو اسکین",
"DMC":"ڈی ایم سی","All-subject result cards":"تمام مضامین کے رزلٹ کارڈ",
"50-student sample":"50 طلبہ کا نمونہ","How to run the test batch":"ٹیسٹ بیچ کیسے چلائیں",
"Recent results":"حالیہ نتائج","Latest saved evaluations on this device.":"اس آلے پر تازہ ترین محفوظ جانچیں۔",
"View all →":"سب دیکھیں →","Checking engine…":"انجن چیک ہو رہا ہے…",
"0 students":"0 طلبہ","Import roster CSV":"فہرست CSV درآمد کریں","Export roster CSV":"فہرست CSV برآمد کریں",
"Load sample roster":"نمونہ فہرست لوڈ کریں","Add student":"طالب علم شامل کریں",
"Roll number":"رول نمبر","Student name":"طالب علم کا نام","Class / Section":"کلاس / سیکشن",
"Cancel edit":"ترمیم منسوخ کریں","Search roster":"فہرست تلاش کریں","Roll":"رول","Name":"نام","Class":"کلاس",
"Saved results":"محفوظ نتائج","Across saved sheets":"محفوظ شیٹس میں","Board result summary":"بورڈ نتیجہ خلاصہ",
"Review items":"جائزہ طلب اشیاء","Ambiguous or multiple marks":"مبہم یا متعدد نشانات",
"01 / Board & exam setup":"01 / بورڈ و امتحان کی ترتیب",
"Board identity is printed on result cards, the gazette and every CSV export.":"بورڈ کی شناخت رزلٹ کارڈ، گزٹ اور ہر CSV برآمد پر چھپتی ہے۔",
"Exam profile":"امتحانی پروفائل","— Current setup (unsaved) —":"— موجودہ ترتیب (غیر محفوظ) —",
"Save profile":"پروفائل محفوظ کریں","Delete":"حذف کریں","Board / Institution name":"بورڈ / ادارے کا نام",
"Exam session":"امتحانی سیشن","Annual":"سالانہ","Supplementary":"ضمنی","1st Term":"پہلی مدت",
"2nd Term":"دوسری مدت","Final Term":"آخری مدت","Mock Examination":"آزمائشی امتحان","Exam year":"امتحان کا سال",
"Class / Grade level":"کلاس / درجہ","Subject":"مضمون","Exam centre code":"امتحانی مرکز کوڈ",
"Pass percentage (%)":"کامیابی کا فیصد (%)","Exam name":"امتحان کا نام","Questions (5–50)":"سوالات (5–50)",
"Options per question":"فی سوال اختیارات","Marks / correct":"نمبر / درست جواب","Wrong answer penalty":"غلط جواب کی سزا",
"Official answer key":"سرکاری جوابی کلید","Remove":"ہٹائیں","Upload the correct answer key":"درست جوابی کلید اپ لوڈ کریں",
"Filled ExamVision sheet (JPG, PNG, WebP) or CSV / TXT":"بھری ہوئی ایگزام وژن شیٹ (JPG، PNG، WebP) یا CSV / TXT",
"Browse answer key":"جوابی کلید منتخب کریں",
"No key uploaded. Evaluation is locked until a valid key is loaded.":"کوئی کلید اپ لوڈ نہیں۔ درست کلید لوڈ ہونے تک جانچ بند ہے۔",
"✎ Create key manually":"✎ کلید خود بنائیں","Export key CSV":"کلید CSV برآمد کریں",
"Advanced detection settings":"جدید شناختی ترتیبات","Fill threshold":"بھراؤ کی حد",
"Lower for lighter marks; higher for darker marks.":"ہلکے نشانات کے لیے کم؛ گہرے نشانات کے لیے زیادہ۔",
"02 / Upload sheets":"02 / شیٹس اپ لوڈ کریں",
"JPG, PNG or WebP · up to 100 students · 20 MB per image":"JPG، PNG یا WebP · 100 طلبہ تک · فی تصویر 20 MB",
"Drop up to 100 student sheets here":"100 تک طلبہ کی شیٹس یہاں چھوڑیں","or select images from your device":"یا اپنے آلے سے تصاویر منتخب کریں",
"Browse files":"فائلیں منتخب کریں","Clear queue":"قطار صاف کریں",
"Live preview, alignment guide & auto-capture. QR sheets identify the student automatically.":"لائیو پیش منظر، رہنما فریم اور خودکار کیپچر۔ QR شیٹس طالب علم کو خود شناخت کرتی ہیں۔",
"Evaluate answer sheets":"جوابی شیٹس جانچیں","Stop after current sheet":"موجودہ شیٹ کے بعد روکیں",
"↻ Retry failed sheets only":"↻ صرف ناکام شیٹس دوبارہ آزمائیں","Evaluation result":"جانچ کا نتیجہ",
"Export batch CSV":"بیچ CSV برآمد کریں","Export merit list CSV":"میرٹ لسٹ CSV برآمد کریں",
"Print result card":"رزلٹ کارڈ چھاپیں","Save result":"نتیجہ محفوظ کریں",
"RESULT CARD — OBJECTIVE (MCQ) COMPONENT":"رزلٹ کارڈ — معروضی (MCQ) حصہ",
"Visual inspection":"بصری معائنہ","Green: correct key · Red: incorrect mark · Orange: ambiguous":"سبز: درست کلید · سرخ: غلط نشان · نارنجی: مبہم",
"Graded":"چیک شدہ","Markers":"نشان زدہ","Aligned":"ہم آہنگ","Threshold":"حد بندی",
"Question breakdown":"سوال وار تفصیل","Review the reading and override uncertain responses when necessary.":"پڑھت کا جائزہ لیں اور ضرورت پڑنے پر غیر یقینی جوابات درست کریں۔",
"Q":"سوال","Detected":"شناخت شدہ","Key":"کلید","Status":"حیثیت","Review":"جائزہ",
"Generate a printable answer sheet":"قابلِ طباعت جوابی شیٹ بنائیں",
"Uses your current board & exam setup. Choose the number of questions and options before generating.":"آپ کی موجودہ بورڈ و امتحان ترتیب استعمال کرتی ہے۔ بنانے سے پہلے سوالات اور اختیارات منتخب کریں۔",
"Exam title":"امتحان کا عنوان","Download PDF":"PDF ڈاؤن لوڈ کریں","Download PNG":"PNG ڈاؤن لوڈ کریں",
"Blank copies to print":"چھاپنے کے لیے خالی نقول","Print blank sheets":"خالی شیٹس چھاپیں",
"Embed student QR code (auto-identification)":"طالب علم کا QR کوڈ شامل کریں (خودکار شناخت)",
"Handwritten roll number boxes (OCR)":"ہاتھ سے لکھے رول نمبر کے خانے (OCR)",
"Roll digits (boxes)":"رول کے ہندسے (خانے)",
"Students write one digit per box; ExamVision reads it by OCR when no QR is present.":"طلبہ ہر خانے میں ایک ہندسہ لکھیں؛ QR نہ ہو تو ایگزام وژن OCR سے پڑھ لے گا۔",
"Handwritten roll OCR":"ہاتھ سے لکھا رول OCR","Handwritten OCR":"ہاتھ سے لکھا OCR",
"QR identity":"QR شناخت","Manual ID":"دستی شناخت","Needs review — verify roll number":"جائزہ درکار — رول نمبر کی تصدیق کریں",
"Preview student (from roster)":"پیش منظر طالب علم (فہرست سے)","— Sample student —":"— نمونہ طالب علم —",
"⬇ Per-student QR sheets (PDF)":"⬇ فی طالب علم QR شیٹس (PDF)","Sheet preview":"شیٹ پیش منظر",
"Saved evaluations":"محفوظ جانچیں","Results remain in this browser on this device.":"نتائج اس آلے کے براؤزر میں رہتے ہیں۔",
"Export CSV":"CSV برآمد کریں","Export Excel CSV":"ایکسل CSV برآمد کریں","Copy summary":"خلاصہ نقل کریں",
"Print all result cards":"تمام رزلٹ کارڈ چھاپیں","Clear":"صاف کریں","Total evaluated":"کل چیک شدہ",
"Average / Median":"اوسط / درمیانی","Highest / Lowest":"سب سے زیادہ / کم",
"At the configured pass mark":"مقررہ پاس نمبروں پر","Grade distribution":"گریڈ تقسیم",
"How saved results fall across board grade bands.":"محفوظ نتائج بورڈ گریڈ درجوں میں کیسے تقسیم ہیں۔",
"Question difficulty analysis":"سوالوں کی مشکل کا تجزیہ","🏆 Position holders":"🏆 پوزیشن ہولڈرز",
"Pass / Fail":"کامیاب / ناکام","Score histogram":"نمبروں کا ہسٹوگرام",
"Distribution of percentages across saved results.":"محفوظ نتائج میں فیصد کی تقسیم۔",
"Analytics export":"تجزیہ برآمد","Export analytics CSV":"تجزیہ CSV برآمد کریں","Print analytics":"تجزیہ چھاپیں",
"Student":"طالب علم","Exam":"امتحان","Score":"نمبر","Percentage":"فیصد","Grade":"گریڈ",
"Position":"پوزیشن","Date":"تاریخ","All results":"تمام نتائج","Pass only":"صرف کامیاب","Fail only":"صرف ناکام",
"Sort: Position":"ترتیب: پوزیشن","Sort: Marks (high→low)":"ترتیب: نمبر (زیادہ→کم)",
"Sort: Name A–Z":"ترتیب: نام","Sort: Newest first":"ترتیب: تازہ ترین پہلے",
"Delete selected":"منتخب حذف کریں","GAZETTE — MERIT LIST (OBJECTIVE COMPONENT)":"گزٹ — میرٹ لسٹ (معروضی حصہ)",
"Merit list":"میرٹ لسٹ","Ranked by obtained marks; equal marks share a position.":"حاصل کردہ نمبروں کے مطابق درجہ بندی؛ برابر نمبروں کی پوزیشن مشترک۔",
"Print gazette":"گزٹ چھاپیں","Roll / Student ID":"رول / طالب علم شناخت","Obtained":"حاصل کردہ","Total":"کل",
"Load sample multi-subject data":"نمونہ کثیر المضامین ڈیٹا لوڈ کریں","Export DMC CSV":"ڈی ایم سی CSV برآمد کریں",
"Print all DMCs":"تمام ڈی ایم سی چھاپیں","Subjects":"مضامین","Grand total":"مجموعی کل","Result":"نتیجہ",
"How ExamVision works":"ایگزام وژن کیسے کام کرتا ہے","Teacher guide — step by step":"استاد رہنما — مرحلہ وار",
"Keyboard shortcuts":"کی بورڈ شارٹ کٹس","Scope and limitations":"دائرہ کار اور حدود",
"What is new in v4.3":"v4.3 میں نیا کیا ہے","Camera live scan":"کیمرہ لائیو اسکین",
"QR student identity":"QR طالب علم شناخت","Urdu / English interface":"اردو / انگریزی انٹرفیس",
"Multi-subject DMC":"کثیر المضامین ڈی ایم سی",
"Appearance & behaviour":"ظاہری شکل و رویہ","Language / زبان":"زبان / Language","Theme":"تھیم",
"Light":"روشن","Dark":"تاریک","Animations & transitions":"اینیمیشن و تبدیلیاں",
"Confetti on batch completion":"بیچ مکمل ہونے پر کنفیٹی","Default pass percentage (%)":"ڈیفالٹ کامیابی فیصد (%)",
"Data management":"ڈیٹا انتظام","⬇ Export full backup (JSON)":"⬇ مکمل بیک اپ برآمد کریں (JSON)",
"⬆ Import backup":"⬆ بیک اپ درآمد کریں","Clear all data":"تمام ڈیٹا صاف کریں",
"Home":"ہوم","Grade":"جانچ","Roster":"فہرست","Results":"نتائج","Gazette":"گزٹ",
"Capture":"تصویر لیں","Retake":"دوبارہ لیں","Use this scan":"یہ اسکین استعمال کریں",
"Scan another":"ایک اور اسکین کریں","Done":"مکمل","Close":"بند کریں","Torch":"ٹارچ",
"Align the sheet inside the frame":"شیٹ کو فریم کے اندر سیدھا رکھیں",
"Markers detected — hold steady…":"نشان مل گئے — ثابت رکھیں…",
"Camera unavailable":"کیمرہ دستیاب نہیں",
"Print DMC":"ڈی ایم سی چھاپیں","Subject-wise marks":"مضمون وار نمبر",
"Assalam-o-Alaikum 👋":"السلام علیکم 👋","Load sample dashboard data":"نمونہ ڈیش بورڈ ڈیٹا لوڈ کریں",
"Review":"جائزہ","✅ All clear — no sheets need review.":"✅ سب ٹھیک ہے — کوئی شیٹ جائزے کی محتاج نہیں۔",
"Class performance trend":"کلاس کارکردگی کا رجحان","Average percentage per exam, oldest to newest.":"فی امتحان اوسط فیصد، پرانے سے نئے تک۔",
"Subject-wise comparison":"مضمون وار موازنہ","Average percentage by subject across saved results.":"محفوظ نتائج میں مضمون کے مطابق اوسط فیصد۔",
"🏆 Top students":"🏆 نمایاں طلبہ","Highest average percentage across saved results.":"محفوظ نتائج میں سب سے زیادہ اوسط فیصد۔",
"Needs attention":"توجہ درکار","Recent activity":"حالیہ سرگرمی","System health":"نظام کی صحت",
"Engine, identity sources and local storage at a glance.":"انجن، شناخت کے ذرائع اور مقامی ذخیرہ ایک نظر میں۔",
"Engine":"انجن","Version":"ورژن","Sheets graded":"چیک شدہ شیٹس",
"Identity: QR / OCR / manual":"شناخت: QR / OCR / دستی","Average OCR confidence":"اوسط OCR اعتماد",
"Roster / profiles":"فہرست / پروفائل","Local storage":"مقامی ذخیرہ","Storage meter":"ذخیرہ پیمانہ",
"Below pass":"پاس سے کم","Near pass":"پاس کے قریب",
"✅ Every student is comfortably above the pass mark.":"✅ ہر طالب علم پاس نمبروں سے آرام سے اوپر ہے۔",
"No results yet, so nothing to review.":"ابھی کوئی نتیجہ نہیں، اس لیے جائزے کو کچھ نہیں۔",
"No exams graded yet.":"ابھی کوئی امتحان چیک نہیں ہوا۔","No subjects yet.":"ابھی کوئی مضمون نہیں۔",
"No students graded yet.":"ابھی کوئی طالب علم چیک نہیں ہوا۔","Nothing to flag yet.":"ابھی کوئی انتباہ نہیں۔",
"Grade another exam to see the trend over time.":"وقت کے ساتھ رجحان دیکھنے کے لیے ایک اور امتحان چیک کریں۔",
"What is new in v4.3":"v4.3 میں نیا کیا ہے","Dashboard control room":"ڈیش بورڈ کنٹرول روم",
"ExamVision v4.3 · Board Examination Assessment System · Computer Vision-Based Automated Answer Sheet Evaluation":"ایگزام وژن v4.3 · بورڈ امتحانی اسیسمنٹ سسٹم · کمپیوٹر وژن پر مبنی خودکار جوابی شیٹ جانچ",
"🔔 Notifications":"🔔 اطلاعات","Notifications":"اطلاعات",
"Grading updates, sheets needing review and system messages.":"جانچ کی خبریں، جائزہ طلب شیٹس اور نظام کے پیغامات۔",
"Mark all read":"سب پڑھا ہوا نشان زد کریں","Clear all":"سب صاف کریں",
"Browser notifications":"براؤزر اطلاعات","What is new in v4.3":"v4.3 میں نیا کیا ہے",
"Notifications centre":"اطلاعات مرکز"
};
const originals=new WeakMap();
function translateNode(root){
  if(lang!=="ur")return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  for(const node of nodes){
    if(!originals.has(node))originals.set(node,node.nodeValue);
    const raw=originals.get(node),trimmed=raw.trim();
    if(UR[trimmed]){const next=raw.replace(trimmed,UR[trimmed]);if(node.nodeValue!==next)node.nodeValue=next}
  }
  root.querySelectorAll?.("[placeholder],[title]").forEach(el=>{
    for(const attr of ["placeholder","title"]){
      const v=el.getAttribute(attr);if(!v)continue;
      const store="orig"+attr;
      if(!el.dataset[store])el.dataset[store]=v;
      if(UR[el.dataset[store]])el.setAttribute(attr,UR[el.dataset[store]]);
    }
  });
}
function restoreNode(root){
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  for(const node of nodes)if(originals.has(node)&&node.nodeValue!==originals.get(node))node.nodeValue=originals.get(node);
  root.querySelectorAll?.("[placeholder],[title]").forEach(el=>{
    for(const attr of ["placeholder","title"]){
      const store="orig"+attr;
      if(el.dataset[store])el.setAttribute(attr,el.dataset[store]);
    }
  });
}
let translating=false;
const observer=new MutationObserver(mutations=>{
  if(lang!=="ur"||translating)return;
  translating=true;
  try{for(const m of mutations){
    if(m.type==="childList")m.addedNodes.forEach(n=>{if(n.nodeType===1)translateNode(n)});
    else if(m.type==="characterData"&&m.target.parentElement)translateNode(m.target.parentElement);
  }}finally{translating=false}
});
function applyLanguage(next,announce=true){
  lang=next==="ur"?"ur":"en";
  localStorage.setItem(langKey,lang);
  document.documentElement.lang=lang==="ur"?"ur":"en";
  document.documentElement.dir=lang==="ur"?"rtl":"ltr";
  document.body.classList.toggle("rtl",lang==="ur");
  $("langToggle").textContent=lang==="ur"?"🌐 English":"🌐 اردو";
  const sel=$("settingLanguage");if(sel)sel.value=lang;
  if(lang==="ur"){translateNode(document.body);observer.observe(document.body,{childList:true,subtree:true,characterData:true})}
  else{observer.disconnect();restoreNode(document.body)}
  const active=document.querySelector(".nav.active")?.dataset.page||"dashboard";
  page(active);
  if(announce)toast(lang==="ur"?"اردو انٹرفیس فعال ہے":"English interface on","success");
}
const t=s=>lang==="ur"?(UR[s]||s):s;

/* ================= Camera live scan ================= */
const camHost=document.createElement("div");
camHost.id="cameraHost";camHost.hidden=true;
camHost.innerHTML=
 '<div class="cameracard" role="dialog" aria-modal="true" aria-label="Camera scanner">'+
 '<div class="camerahead"><h2>📷 <span data-cam="title">Scan with camera</span></h2>'+
 '<button class="button secondary iconbtn" id="camClose" aria-label="Close">✕</button></div>'+
 '<div class="cameraview"><video id="camVideo" playsinline muted></video>'+
 '<img id="camPreview" alt="Captured sheet" hidden>'+
 '<div class="camguide" id="camGuide"><i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i></div>'+
 '<div class="camstatus" id="camStatus">Align the sheet inside the frame</div></div>'+
 '<div class="cameraactions">'+
 '<button class="button secondary" id="camTorch" hidden>🔦 Torch</button>'+
 '<button class="button gold" id="camCapture">Capture</button>'+
 '<button class="button secondary" id="camRetake" hidden>Retake</button>'+
 '<button class="button primary" id="camAccept" hidden>Use this scan</button>'+
 '<button class="button secondary" id="camAnother" hidden>Scan another</button>'+
 '<button class="button secondary" id="camDone" hidden>Done</button>'+
 '</div><p class="hint camhint">Keep all four black corner markers inside the frame. '+
 'Auto-capture fires when markers are detected and steady. QR sheets identify the student automatically.</p></div>';
document.body.append(camHost);
let camStream=null,camTimer=null,camStable=0,camShot=null,camBusy=false,camScanned=0;
function camSetStatus(msg){$("camStatus").textContent=t(msg)}
function camButtons(state){
  $("camCapture").hidden=state!=="live";
  $("camRetake").hidden=state!=="preview";
  $("camAccept").hidden=state!=="preview";
  $("camAnother").hidden=state!=="saved";
  $("camDone").hidden=state!=="saved";
  $("camGuide").hidden=state!=="live";
  $("camPreview").hidden=state==="live";
  $("camVideo").hidden=state!=="live";
}
async function openCamera(){
  camHost.hidden=false;camShot=null;camStable=0;camScanned=0;camButtons("live");
  camSetStatus("Align the sheet inside the frame");
  if(!navigator.mediaDevices?.getUserMedia){
    camSetStatus("Camera unavailable");
    toast(t("Camera unavailable")+" — "+(lang==="ur"
      ?"یہ براؤزر کیمرہ سپورٹ نہیں کرتا یا صفحہ محفوظ (HTTPS) نہیں ہے۔ شیٹ کی تصویر اپ لوڈ کریں۔"
      :"this browser has no camera support or the page is not on HTTPS/localhost. Upload a photo instead."),"error");
    return;
  }
  try{
    camStream=await navigator.mediaDevices.getUserMedia({
      video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1440}},audio:false});
    const video=$("camVideo");video.srcObject=camStream;
    await video.play();
    const track=camStream.getVideoTracks()[0];
    const caps=track.getCapabilities?track.getCapabilities():{};
    $("camTorch").hidden=!caps.torch;
    $("camTorch").onclick=async()=>{
      const on=$("camTorch").dataset.on!=="1";
      try{await track.applyConstraints({advanced:[{torch:on}]});
        $("camTorch").dataset.on=on?"1":"0";$("camTorch").classList.toggle("gold",on);
      }catch{toast("Torch not available on this device","error")}
    };
    startAutoCapture();
  }catch(e){
    camSetStatus("Camera unavailable");
    const denied=e&&(e.name==="NotAllowedError"||e.name==="SecurityError");
    toast(t("Camera unavailable")+" — "+(denied
      ?(lang==="ur"?"کیمرے کی اجازت مسترد ہو گئی۔ براؤزر ترتیبات میں اجازت دیں یا تصویر اپ لوڈ کریں۔"
                   :"camera permission was denied. Allow camera access in browser settings, or upload a photo instead.")
      :(lang==="ur"?"کوئی کیمرہ نہیں ملا۔ تصویر اپ لوڈ کریں۔":"no camera was found. Upload a photo instead.")),"error");
  }
}
function startAutoCapture(){
  stopAutoCapture();camStable=0;
  camTimer=setInterval(async()=>{
    if(camBusy||!camStream||$("camVideo").hidden)return;
    const video=$("camVideo");
    if(!video.videoWidth)return;
    camBusy=true;
    try{
      const scale=640/video.videoWidth;
      const probe=document.createElement("canvas");
      probe.width=640;probe.height=Math.round(video.videoHeight*scale);
      probe.getContext("2d").drawImage(video,0,0,probe.width,probe.height);
      const corners=await ExamVision.locateMarkers(probe);
      if(corners){
        camStable++;
        $("camGuide").classList.add("locked");
        camSetStatus("Markers detected — hold steady…");
        if(camStable>=2){stopAutoCapture();captureFrame(true)}
      }else{
        camStable=0;$("camGuide").classList.remove("locked");
        camSetStatus("Align the sheet inside the frame");
      }
    }finally{camBusy=false}
  },800);
}
function stopAutoCapture(){if(camTimer){clearInterval(camTimer);camTimer=null}}
function captureFrame(auto=false){
  const video=$("camVideo");if(!video.videoWidth)return;
  const a=document.createElement("canvas");
  a.width=video.videoWidth;a.height=video.videoHeight;
  a.getContext("2d").drawImage(video,0,0);
  camShot=a.toDataURL("image/jpeg",.92);
  $("camPreview").src=camShot;camButtons("preview");
  camSetStatus(auto?"Markers detected — hold steady…":"Align the sheet inside the frame");
  if(auto)toast(lang==="ur"?"خودکار تصویر لے لی گئی":"Auto-captured — check the sheet, then use it","success");
}
async function acceptScan(){
  if(!camShot)return;
  if(queue.length>=100){toast("Batch is full (100 sheets)","error");return}
  const item={file:"camera-scan-"+new Date().toISOString().slice(11,19).replace(/:/g,"")+".jpg",
    name:"",student_id:"",source:null,image:camShot,state:"ready"};
  queue.push(item);
  const identity=await ExamVision.decodeQR(camShot);
  if(identity){item.name=identity.name;item.student_id=identity.student_id;
    toast("QR: "+identity.name+" ("+identity.student_id+")","success")}
  else{
    const hit=rosterList().find(s=>s.roll===item.student_id);
    if(hit)item.name=hit.name;
  }
  camScanned++;camShot=null;renderQueue();camButtons("saved");
  camSetStatus("Align the sheet inside the frame");
  toast(lang==="ur"?camScanned+" شیٹ قطار میں شامل":camScanned+" sheet(s) added to the queue","success");
}
function closeCamera(){
  stopAutoCapture();
  if(camStream){camStream.getTracks().forEach(tr=>tr.stop());camStream=null}
  $("camVideo").srcObject=null;camHost.hidden=true;camShot=null;
  if(camScanned)page("grade");
}

/* ================= QR identity on upload ================= */
const v3addFiles=addFiles;
addFiles=async function(files){
  const before=queue.length;
  await v3addFiles(files);
  let identified=0;
  for(const item of queue.slice(before)){
    try{
      const image=item.source?await readFile(item.source):item.image;
      if(!image)continue;
      const identity=await ExamVision.decodeQR(image);
      if(identity){item.name=identity.name||item.name;item.student_id=identity.student_id||item.student_id;identified++}
    }catch{}
  }
  if(identified){renderQueue();
    toast(identified+(lang==="ur"?" شیٹ QR سے شناخت ہوئی":" sheet(s) identified by QR code"),"success")}
};

/* ================= Template QR sheets ================= */
function templateStudent(){
  const sel=$("templateStudent"),roll=sel?sel.value:"";
  const hit=rosterList().find(s=>s.roll===roll);
  return hit||{roll:"1042",name:"Sample Student",class:""};
}
function populateTemplateStudents(){
  const sel=$("templateStudent");if(!sel)return;
  const current=sel.value;
  sel.innerHTML='<option value="">— Sample student —</option>'+
    rosterList().map(s=>'<option value="'+escapeHTML(s.roll)+'">'+
      escapeHTML(s.roll+" · "+s.name)+"</option>").join("");
  sel.value=current;
}
const v3refreshTemplate=refreshTemplate;
function templateRollBoxes(){
  return $("templateRollBoxes")?.checked?Number($("templateRollLength")?.value||6):0;
}
refreshTemplate=function(){
  populateTemplateStudents();
  const student=templateStudent(),qr=$("templateQr")?.checked,rollBoxes=templateRollBoxes();
  $("templateSummary").textContent=boardInfo().board+" · "+boardLine(boardInfo())+" — "+
    $("count").value+" questions · "+$("choices").value+" choices each · 4 registration markers"+
    (qr?" · QR identity: "+student.name+" ("+student.roll+")":"")+
    (rollBoxes?" · "+rollBoxes+" handwritten roll boxes (OCR)":"");
  $("sheetPreview").src=ExamVision.sheet(Number($("count").value),Number($("choices").value),
    $("templateTitle").value,null,qr?student.name:"",qr?student.roll:"",
    {qr:!!qr,exam:$("templateTitle").value,rollBoxes}).toDataURL("image/png");
};
function templateOpts(){
  const student=templateStudent(),qr=$("templateQr")?.checked;
  return {qr:!!qr,name:qr?student.name:"",id:qr?student.roll:"",
    exam:$("templateTitle").value,rollBoxes:templateRollBoxes()};
}
async function rosterSheetsPdf(){
  const roster=rosterList();
  if(!roster.length){toast(lang==="ur"?"پہلے فہرست میں طلبہ شامل کریں":"Add students to the roster first","error");return}
  const {jsPDF}=window.jspdf;
  const doc=new jsPDF({orientation:"portrait",unit:"mm",format:"a4"});
  roster.forEach((s,i)=>{
    if(i)doc.addPage();
    const img=ExamVision.sheet(Number($("count").value),Number($("choices").value),
      $("templateTitle").value,null,s.name,s.roll,
      {qr:true,exam:$("templateTitle").value,rollBoxes:templateRollBoxes()});
    doc.addImage(img.toDataURL("image/png"),"PNG",5,5,200,280);
  });
  doc.save("ExamVision_QR_Sheets_"+roster.length+"_students.pdf");
  toast(roster.length+(lang==="ur"?" QR شیٹس PDF میں تیار":" QR sheets ready in PDF"),"success");
}

/* ================= Multi-subject DMC ================= */
function dmcRows(){return ExamVision.dmcAggregate(saved,Number($("passPercentage").value)||33)}
function renderDmc(){
  const rows=dmcRows();
  const subjects=[...new Set(rows.flatMap(r=>r.subjects.map(s=>s.subject)))];
  const pass=rows.filter(r=>r.passed).length;
  $("dmcStats").innerHTML=rows.length?[
    ["Students",rows.length],["Subjects",subjects.length],
    ["Overall pass",Math.round(1000*pass/rows.length)/10+"%"],
    ["Top position",rows[0].name+" · "+rows[0].percentage+"%"]]
    .map(([k,v])=>'<div class="metric"><small>'+k+"</small><strong>"+escapeHTML(v)+
      "</strong><span>DMC summary</span></div>").join(""):"";
  $("dmcRows").innerHTML=rows.length?rows.map((r,i)=>
    '<tr data-dmc="'+i+'" title="View DMC"><td><b>'+r.position+"</b></td><td>"+
    escapeHTML(r.student_id||"—")+"</td><td><b>"+escapeHTML(r.name)+"</b>"+
    (r.class_level?" <small>("+escapeHTML(r.class_level)+")</small>":"")+"</td><td>"+
    r.subjects.map(s=>escapeHTML(s.subject)+" "+s.score+"/"+s.maximum).join(" · ")+
    "</td><td><b>"+r.obtained+" / "+r.total+"</b></td><td>"+r.percentage+
    '%</td><td><span class="pill grade">'+r.grade+'</span></td><td><span class="pill '+
    (r.passed?"pass":"fail")+'">'+r.status+"</span>"+
    (r.all_subjects_passed?"":' <span class="pill review">subject fail</span>')+
    '</td><td><button class="textbutton">View</button></td></tr>').join("")
    :'<tr><td colspan="9">No results yet. Grade sheets in two or more subjects, or load the sample multi-subject data.</td></tr>';
  $("dmcRows").querySelectorAll("[data-dmc]").forEach(tr=>
    tr.onclick=()=>openDmcDetail(rows[Number(tr.dataset.dmc)],subjects));
  if(lang==="ur")translateNode($("dmc"));
}
function dmcCardHTML(r,allSubjects){
  const b=boardInfo();
  const bySubject=Object.fromEntries(r.subjects.map(s=>[s.subject,s]));
  const subjectRows=(allSubjects&&allSubjects.length?allSubjects:r.subjects.map(s=>s.subject)).map(subject=>{
    const s=bySubject[subject];
    return s?"<tr><td>"+escapeHTML(subject)+"</td><td>"+s.maximum+"</td><td><b>"+s.score+
      "</b></td><td>"+s.percentage+'%</td><td><span class="pill grade">'+s.grade+
      '</span></td><td><span class="pill '+(s.passed?"pass":"fail")+'">'+s.status+"</span></td></tr>"
      :"<tr><td>"+escapeHTML(subject)+"</td><td>—</td><td>—</td><td>—</td><td>—</td><td>Absent</td></tr>";
  }).join("");
  return '<div class="resultcard dmccard"><div class="resultcard-head"><div class="rc-brand">EV<span>.</span></div><div>'+
    '<div class="rc-board">'+escapeHTML(b.board)+'</div><div class="rc-sub">'+escapeHTML(boardLine(b))+
    '</div><div class="rc-title">DETAILED MARKS CERTIFICATE (DMC)</div></div>'+
    '<div class="rc-centre">'+(b.centre_code?"Centre: "+escapeHTML(b.centre_code):"")+"</div></div>"+
    '<div class="rc-student"><b>'+escapeHTML(r.name)+"</b>"+
    (r.student_id?" · Roll No: <b>"+escapeHTML(r.student_id)+"</b>":"")+
    (r.class_level?" · "+escapeHTML(r.class_level):"")+" · Class position <b>"+r.position+"</b></div>"+
    '<div class="tablewrap"><table class="gazette-table"><thead><tr><th>Subject</th><th>Total</th>'+
    "<th>Obtained</th><th>Percentage</th><th>Grade</th><th>Status</th></tr></thead><tbody>"+
    subjectRows+"</tbody></table></div>"+
    '<div class="resultmetrics">'+
    [["Grand total",r.obtained+" / "+r.total],["Percentage",r.percentage+"%"],
     ["Overall grade",r.grade],["Result",r.status]]
     .map(([k,v])=>'<div class="metric"><small>'+k+"</small><strong>"+v+"</strong></div>").join("")+
    "</div><p class=\"hint\">Generated by ExamVision v4.3 · Verify ambiguous responses before official publication.</p></div>";
}
const dmcModalHost=document.createElement("div");
dmcModalHost.id="dmcModalHost";dmcModalHost.hidden=true;document.body.append(dmcModalHost);
function openDmcDetail(r,subjects){
  dmcModalHost.innerHTML='<div class="modalcard dmcmodal" role="dialog" aria-modal="true">'+
    dmcCardHTML(r,subjects)+
    '<div class="actions"><button class="button primary" id="dmcPrintOne">Print DMC</button>'+
    '<button class="button secondary" id="dmcClose">Close</button></div></div>';
  dmcModalHost.hidden=false;
  if(lang==="ur")translateNode(dmcModalHost);
  $("dmcClose").onclick=()=>{dmcModalHost.hidden=true;dmcModalHost.replaceChildren()};
  $("dmcPrintOne").onclick=()=>printDmcs([r],subjects);
}
dmcModalHost.addEventListener("click",e=>{
  if(e.target===dmcModalHost){dmcModalHost.hidden=true;dmcModalHost.replaceChildren()}});
function printDmcs(rows,subjects){
  if(!rows.length){toast("No DMC data to print","info");return}
  const w=window.open("","_blank");
  if(!w){toast("Allow pop-ups to print DMCs","error");return}
  w.document.write("<!doctype html><title>ExamVision DMC</title>"+
    '<link rel="stylesheet" href="'+new URL("style.css",location.href).href+'">'+
    '<body class="print-cards" style="display:block;padding:24px">'+
    rows.map(r=>dmcCardHTML(r,subjects)).join("")+
    "<script>window.onload=()=>setTimeout(()=>window.print(),400)<\/script></body>");
  w.document.close();
}
function loadDmcSample(){
  if(saved.some(r=>String(r.uid).startsWith("dmc-sample-"))){
    toast("Sample multi-subject data already loaded","info");page("dmc");return;
  }
  const students=[["1001","Ali Raza"],["1002","Fatima Noor"],["1003","Usman Tariq"],
    ["1004","Ayesha Khan"],["1005","Bilal Ahmed"],["1006","Hira Shahid"]];
  const subjects=[["English",18,16,14,19,12,15],["Urdu",17,18,13,18,11,14],
    ["Mathematics",19,15,10,20,6,16],["Physics",16,17,12,19,9,13]];
  const key=list=>list;
  const records=[];
  students.forEach(([roll,name],si)=>{
    subjects.forEach(([subject,...scores])=>{
      const score=scores[si],maximum=20,pct=score*5;
      records.push({uid:"dmc-sample-"+roll+"-"+subject,name,student_id:roll,
        exam:subject+" — Annual",subject,class_level:"Class 10 (SSC-II)",
        board:$("boardName").value,session:$("examSession").value,year:$("examYear").value,
        centre_code:$("centreCode").value,score,maximum,percentage:pct,
        grade:gradeFor(pct),passed:pct>=33,status:pct>=33?"Pass":"Fail",
        pass_percentage:33,points:1,penalty:0,choices:4,key:key(Array(20).fill("A")),
        rows:Array.from({length:20},(_,i)=>({question:i+1,answer:i<score?"A":"B",key:"A",
          status:i<score?"correct":"incorrect",densities:[.9,.1,.1,.1]})),
        counts:{correct:score,incorrect:20-score,blank:0,
          multiple:(roll==="1005"&&subject==="Mathematics")?1:0,
          review:(roll==="1005"&&subject==="Mathematics")?1:0},
        identity:roll==="1002"?{source:"ocr",student_id:roll,confidence:.93,needs_review:false}
          :roll==="1005"?{source:"ocr",student_id:roll,confidence:.52,needs_review:true}
          :{source:"qr",name,student_id:roll},
        roll_ocr:(roll==="1002"||roll==="1005")?
          {roll,confidence:roll==="1005"?.52:.93,needs_review:roll==="1005",digits:[]}:null,
        date:new Date(Date.now()-(subjects.length-subjects.findIndex(s=>s[0]===subject))*7*86400000).toISOString(),
        saved:true,sample:true});
    });
  });
  saved=[...saved,...records];
  try{localStorage.setItem(storage,JSON.stringify(saved))}catch{}
  window.ExamVisionV3?.notify("sample","Sample data loaded",
    "6 students × 4 subjects (24 sheets) added.",
    {dedupe:"sample-dmc",page:"dashboard",
     params:{detail:"6 students × 4 subjects (24 sheets) added.",
             detailUr:"6 طلبہ × 4 مضامین (24 شیٹس) شامل ہو گئیں۔"}});
  const bilal=records.find(r=>r.uid==="dmc-sample-1005-Mathematics");
  if(bilal)window.ExamVisionV3?.notify("review","Sheet needs review",
    bilal.name+" · 1 multiple-mark question(s) · 1 ambiguous question(s) · low-confidence OCR roll",
    {uid:bilal.uid,dedupe:"review-"+bilal.uid,
     params:{name:bilal.name,reasons:"1 multiple-mark question(s) · 1 ambiguous question(s) · low-confidence OCR roll",
             reasonsUr:"1 متعدد نشان والے سوال · 1 مبہم سوال · کم اعتماد OCR رول"}});
  const fatima=records.find(r=>r.uid==="dmc-sample-1002-English");
  if(fatima)window.ExamVisionV3?.notify("identity-ocr","Student identified by OCR",
    fatima.name+" · Roll 1002 · 93% confidence",
    {uid:fatima.uid,dedupe:"id-ocr-"+fatima.uid,
     params:{name:fatima.name,roll:"1002",confidence:.93}});
  renderDashboard();renderDmc();
  toast(lang==="ur"?"نمونہ ڈیٹا لوڈ ہو گیا: 6 طلبہ × 4 مضامین":"Sample loaded: 6 students × 4 subjects","success");
}

/* ================= Navigation + init ================= */
const v3page=page;
page=function(id){
  if(id==="dmc"){
    document.querySelectorAll(".page").forEach(x=>x.hidden=x.id!=="dmc");
    $("pageTitle").textContent=t("Detailed Marks Certificate (DMC)");
    $("pageDesc").textContent=t("All subjects combined per student, ranked by grand total. Results are matched by roll number.");
    renderDmc();
    document.querySelectorAll(".nav,.bottomnav button").forEach(x=>
      x.classList.toggle("active",x.dataset.page==="dmc"));
    window.scrollTo({top:0,behavior:"smooth"});
    return;
  }
  v3page(id);
  if(lang==="ur")translateNode(document.body);
};
document.querySelectorAll(".nav,.bottomnav button").forEach(x=>x.onclick=()=>page(x.dataset.page));
document.querySelectorAll("[data-goto]").forEach(x=>x.onclick=()=>page(x.dataset.goto));

function initV4(){
  $("langToggle").onclick=()=>applyLanguage(lang==="ur"?"en":"ur");
  $("settingLanguage").onchange=e=>applyLanguage(e.target.value);
  ["scanCameraBtn","heroScanBtn","quickScanBtn"].forEach(id=>{
    const el=$(id);if(el)el.onclick=openCamera;
  });
  $("camClose").onclick=closeCamera;
  $("camCapture").onclick=()=>{stopAutoCapture();captureFrame(false)};
  $("camRetake").onclick=()=>{camShot=null;camButtons("live");startAutoCapture()};
  $("camAccept").onclick=acceptScan;
  $("camAnother").onclick=()=>{camButtons("live");startAutoCapture()};
  $("camDone").onclick=closeCamera;
  camHost.addEventListener("click",e=>{if(e.target===camHost)closeCamera()});
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&!camHost.hidden)closeCamera();
    if(e.key==="Escape"&&!dmcModalHost.hidden){
      dmcModalHost.hidden=true;dmcModalHost.replaceChildren();
    }
  });
  $("templateQr").onchange=refreshTemplate;
  $("templateRollBoxes").onchange=refreshTemplate;
  $("templateRollLength").onchange=refreshTemplate;
  $("templateStudent").onchange=refreshTemplate;
  $("rosterSheetsPdfBtn").onclick=rosterSheetsPdf;
  $("downloadPdf").onclick=()=>ExamVision.download(Number($("count").value),
    Number($("choices").value),$("templateTitle").value,"pdf",templateOpts());
  $("downloadPng").onclick=()=>ExamVision.download(Number($("count").value),
    Number($("choices").value),$("templateTitle").value,"png",templateOpts());
  $("dmcSampleBtn").onclick=loadDmcSample;
  $("dmcExportBtn").onclick=()=>{
    const rows=dmcRows();
    if(!rows.length){toast("No DMC data to export","info");return}
    const subjects=[...new Set(rows.flatMap(r=>r.subjects.map(s=>s.subject)))];
    downloadCsv([["Position","Roll","Student","Class",...subjects.map(s=>s+" obtained"),
      "Grand total obtained","Grand total","Percentage","Grade","Result"],
      ...rows.map(r=>[r.position,r.student_id,r.name,r.class_level,
        ...subjects.map(s=>r.subjects.find(x=>x.subject===s)?.score??""),
        r.obtained,r.total,r.percentage,r.grade,r.status])],"ExamVision_DMC.csv");
    toast("DMC exported","success");
  };
  $("dmcPrintAllBtn").onclick=()=>{
    const rows=dmcRows();
    printDmcs(rows,[...new Set(rows.flatMap(r=>r.subjects.map(s=>s.subject)))]);
  };
  populateTemplateStudents();
  if(lang==="ur")applyLanguage("ur",false);
  window.ExamVisionV4={version:V4_VERSION,openCamera,renderDmc,applyLanguage,translate:t,
    get language(){return lang}};
}
initV4();
})();
