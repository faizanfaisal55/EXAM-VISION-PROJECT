"use strict";
const $=id=>document.getElementById(id), letters="ABCDE", storage="examvision-results-v1";
let key=[], keySource=null, keyRequest=0, keyLoading=false, queue=[], result=null, saved=[], batchResults=[], busy=false, stopRequested=false, previewURL=null;
const MAX_BATCH=100;
try{saved=JSON.parse(localStorage.getItem(storage)||"[]");if(!Array.isArray(saved))saved=[]}catch{saved=[]}
const escapeHTML=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const finite=(id,min,max)=>{const v=Number($(id).value);if(!Number.isFinite(v)||v<min||v>max)throw Error("Invalid "+id+" value.");return v};
function settings(){const n=finite("count",5,50),choices=finite("choices",4,5),points=finite("points",.001,100),penalty=finite("penalty",0,points);if(!Number.isInteger(n)||!keySource||keySource.n!==n||keySource.choices!==choices||key.length!==n||key.some(x=>!letters.slice(0,choices).includes(x)))throw Error("Upload a valid answer key matching the exam settings first.");return {n,choices,points,penalty,threshold:finite("threshold",.25,.7),key:[...key],exam:$("exam").value.trim()||"Untitled exam"}}
function setStatus(msg,error=false){$("status").textContent=msg;$("status").classList.toggle("error",error)}
function updateControls(){
  const locked=busy||keyLoading;
  for(const id of ["exam","count","choices","points","penalty","threshold","keyFile","chooseKey","clearKey","demoBtn"])$(id).disabled=locked;
  for(const id of ["files","chooseBtn","clearQueue"])$(id).disabled=busy;
  $("gradeBtn").disabled=locked||!keySource||!queue.length;
  $("cancelBatch").hidden=!busy;$("cancelBatch").disabled=stopRequested;
  document.querySelectorAll("#queue input,#queue button").forEach(el=>el.disabled=busy);
}
function setKeyStatus(msg,error=false){$("keyStatus").textContent=msg;$("keyStatus").classList.toggle("error",error)}
function renderKey(){
  $("keyGrid").replaceChildren();$("keyGrid").hidden=!keySource;$("keyFileInfo").hidden=!keySource;$("clearKey").hidden=!keySource;
  $("keyPreview").hidden=!keySource?.image;
  if(keySource?.image)$("keyPreview").src=keySource.image;else $("keyPreview").removeAttribute("src");
  if(keySource){$("keyName").textContent=keySource.filename;$("keySummary").textContent=key.length+" answers detected · "+keySource.choices+" options";key.forEach((v,i)=>{const cell=document.createElement("div");cell.className="keycell";const n=document.createElement("span");n.textContent=String(i+1).padStart(2,"0");const b=document.createElement("b");b.textContent=v;cell.append(n,b);$("keyGrid").append(cell)})}
  updateControls();
}
function clearKey(message="No key uploaded. Evaluation is locked until a valid key is loaded."){
  keyRequest++;keyLoading=false;keySource=null;key=[];$("keyFile").value="";renderKey();setKeyStatus(message);
}
function configurationChanged(){
  $("count").value=Math.max(5,Math.min(50,Math.floor(Number($("count").value)||20)));
  clearKey("Exam layout changed. Upload a new answer key matching these settings.");
}
$("count").onchange=configurationChanged;$("choices").onchange=configurationChanged;
$("threshold").oninput=()=>$("thresholdLabel").textContent=$("threshold").value;
function parseKeyText(text,n,c){
  text=text.replace(/^\uFEFF/,"").trim();if(!text)throw Error("Answer key is empty.");
  const lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  if(/^(?:question|q|number)\s*[,;\t]\s*(?:answer|key|correct(?:_answer)?)$/i.test(lines[0]))lines.shift();
  let entries=[];
  if(lines.every(x=>/^Q?\s*\d+\s*[,;:\t .)\-]+\s*[A-E]$/i.test(x))){
    const mapped=new Map();for(const line of lines){const m=line.match(/^Q?\s*(\d+)\s*[,;:\t .)\-]+\s*([A-E])$/i);const i=Number(m[1]);if(i<1||i>n||mapped.has(i))throw Error("Numbered key must contain each question exactly once.");mapped.set(i,m[2].toUpperCase())}
    entries=Array.from({length:n},(_,i)=>mapped.get(i+1)||"");
  }else{
    const compact=lines.join(" ").toUpperCase().replace(/[\s,;]+/g,"");entries=compact.split("");
  }
  if(entries.length!==n||entries.some(x=>!letters.slice(0,c).includes(x)))throw Error("Key must contain exactly "+n+" valid answers (A–"+letters[c-1]+").");
  return entries;
}
async function loadAnswerKey(file){
  if(busy||keyLoading||!file)return;
  clearKey();let n,c;try{n=finite("count",5,50);c=Number($("choices").value);if(!Number.isInteger(n)||![4,5].includes(c))throw Error("Select a valid sheet layout first.")}catch(e){setKeyStatus(e.message,true);return}const token=++keyRequest;keyLoading=true;updateControls();
  setKeyStatus("Reading answer key…");
  let image=null;
  try{
    if(file.size>20*1024*1024)throw Error("Key exceeds 20 MB.");
    let detected;
    if(/\.(csv|txt)$/i.test(file.name)||["text/csv","text/plain"].includes(file.type))detected=parseKeyText(await file.text(),n,c);
    else if(/^image\/(jpeg|png|webp)$/.test(file.type)||/\.(jpe?g|png|webp)$/i.test(file.name)){
      setKeyStatus("Detecting marked bubbles in the answer key…");
      image=await readFile(file);
      const result=await ExamVision.evaluate({image,key:Array(n).fill("A"),choices:c,points:1,penalty:0,threshold:Number($("threshold").value)});
      const bad=result.rows.filter(r=>!["correct","incorrect"].includes(r.status));
      if(bad.length)throw Error("Answer key must have exactly one clear mark per question. Check question(s): "+bad.map(r=>r.question).join(", ")+".");
      detected=result.rows.map(r=>r.answer);
    }else throw Error("Use a filled PNG/JPG/WebP sheet or a CSV/TXT key.");
    if(token!==keyRequest)return;
    key=detected;keySource={filename:file.name,n,choices:c,image};setKeyStatus("Answer key verified and ready.");
  }catch(e){if(token===keyRequest){key=[];keySource=null;setKeyStatus(e.message,true)}}
  finally{if(token===keyRequest){keyLoading=false;renderKey()}}
}
$("chooseKey").onclick=()=>$("keyFile").click();
$("keyFile").onchange=()=>{const f=$("keyFile").files[0];$("keyFile").value="";loadAnswerKey(f)};
$("clearKey").onclick=()=>clearKey();
$("keyDrop").ondragover=e=>{e.preventDefault();if(!busy&&!keyLoading)$("keyDrop").classList.add("drag")};
$("keyDrop").ondragleave=()=>$("keyDrop").classList.remove("drag");
$("keyDrop").ondrop=e=>{e.preventDefault();$("keyDrop").classList.remove("drag");if(e.dataTransfer.files.length!==1){setKeyStatus("Upload one official answer key at a time.",true);return}loadAnswerKey(e.dataTransfer.files[0])};
$("keyDrop").onkeydown=e=>{if(e.key==="Enter"&&!busy&&!keyLoading)$("keyFile").click()};
const pageNames={grade:["Grade answer sheets","Turn scanned answer sheets into verified, actionable results."],template:["Sheet designer","Create standardized, printable optical mark sheets."],history:["Results & analytics","Review saved grades and question-level performance."],guide:["Computer vision pipeline","Explore the image processing behind automatic marking."]};
function page(id){document.querySelectorAll(".page").forEach(x=>x.hidden=x.id!==id);document.querySelectorAll(".nav").forEach(x=>x.classList.toggle("active",x.dataset.page===id));$("pageTitle").textContent=pageNames[id][0];$("pageDesc").textContent=pageNames[id][1];if(id==="template"){$("templateTitle").value=$("exam").value;refreshTemplate()}if(id==="history")renderHistory()}
document.querySelectorAll(".nav").forEach(x=>x.onclick=()=>page(x.dataset.page));
function readFile(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}
async function addFiles(files){
  if(busy)return;const list=[...files];let skipped=0,limit=0;
  for(const f of list){
    if(queue.length>=MAX_BATCH){limit++;continue}
    if((!/^image\/(jpeg|png|webp)$/.test(f.type)&&!/\.(jpg|jpeg|png|webp)$/i.test(f.name))||f.size>20*1024*1024){skipped++;continue}
    queue.push({file:f.name,name:f.name.replace(/\.[^.]+$/,""),student_id:"",source:f,state:"ready"});
  }
  renderQueue();setStatus((queue.length+" sheet(s) ready.")+(skipped?" "+skipped+" unsupported or oversized file(s) skipped.":"")+(limit?" "+limit+" file(s) exceed the 100-sheet batch limit.":""),Boolean(skipped||limit));
}
$("chooseBtn").onclick=()=>$("files").click();$("files").onchange=()=>{addFiles($("files").files);$("files").value=""};$("drop").ondragover=e=>{e.preventDefault();if(!busy)$("drop").classList.add("drag")};$("drop").ondragleave=()=>$("drop").classList.remove("drag");$("drop").ondrop=e=>{e.preventDefault();$("drop").classList.remove("drag");addFiles(e.dataTransfer.files)};$("drop").onkeydown=e=>{if(e.key==="Enter"&&!busy)$("files").click()};
$("clearQueue").onclick=()=>{if(!busy){queue=[];renderQueue();setStatus("Queue cleared.")}};
function renderQueue(){
  $("queue").replaceChildren();queue.forEach((item,i)=>{
    const row=document.createElement("div");row.className="queueitem";
    const name=document.createElement("b");name.textContent=item.file;
    const fields=document.createElement("div");const a=document.createElement("input");a.placeholder="Student name";a.value=item.name;a.setAttribute("aria-label","Student name");a.oninput=()=>item.name=a.value;
    const b=document.createElement("input");b.placeholder="Student ID (optional)";b.value=item.student_id;b.setAttribute("aria-label","Student ID");b.oninput=()=>item.student_id=b.value;fields.append(a,b);
    const state=document.createElement("span");state.className="queue-state";state.dataset.state=item.state;state.textContent=({ready:"Ready",running:"Reading",done:"Graded",error:"Failed"})[item.state]||"Ready";state.title=item.error||"";item.stateEl=state;
    const remove=document.createElement("button");remove.textContent="×";remove.title="Remove";remove.onclick=()=>{if(!busy){queue.splice(i,1);renderQueue()}};
    row.append(name,fields,state,remove);$("queue").append(row)
  });
  $("queueCount").textContent=queue.length+" / "+MAX_BATCH+" sheets";$("clearQueue").hidden=!queue.length;$("previewBox").hidden=!queue.length;
  if(previewURL){URL.revokeObjectURL(previewURL);previewURL=null}
  if(queue.length){if(queue[0].source){previewURL=URL.createObjectURL(queue[0].source);$("preview").src=previewURL}else $("preview").src=queue[0].image}else $("preview").removeAttribute("src");
  updateControls();
}
function markQueue(item,state,error=""){item.state=state;item.error=error;if(item.stateEl){item.stateEl.dataset.state=state;item.stateEl.textContent=({ready:"Ready",running:"Reading",done:"Graded",error:"Failed"})[state];item.stateEl.title=error}}
function canvasFile(canvas,name){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(new File([b],name,{type:b.type})):reject(Error("Could not generate sample key.")),"image/png"))}
$("demoBtn").onclick=async()=>{
  if(busy||keyLoading)return;
  try{
    page("grade");clearKey();const d=ExamVision.demo();$("count").value=20;$("choices").value=4;$("points").value=1;$("penalty").value=0;$("threshold").value=.44;$("thresholdLabel").textContent="0.44";
    const f=await canvasFile(ExamVision.sheet(20,4,"Official sample key",d.key),"sample_answer_key.png");
    await loadAnswerKey(f);
    queue=[{file:"sample_answer_sheet.png",name:d.name,student_id:d.student_id,image:d.image,state:"ready"}];renderQueue();await grade();
  }catch(e){setStatus(e.message,true)}
};
$("gradeBtn").onclick=grade;
$("cancelBatch").onclick=()=>{stopRequested=true;$("cancelBatch").disabled=true;setStatus("Stopping after the current sheet…")};
const yieldUI=()=>new Promise(resolve=>setTimeout(resolve,0));
function progress(total,done,ok,failed,label){
  $("batchProgress").hidden=false;$("progressBar").max=total;$("progressBar").value=done;$("batchLabel").textContent=label;$("batchTally").textContent=done+" / "+total;$("batchStats").textContent=ok+" graded · "+failed+" failed";
}
function saveBatch(items){
  const records=items.map(r=>{const row={...r,saved:true};delete row.images;return row});
  const ids=new Set(records.map(r=>r.uid)),next=[...saved.filter(x=>!ids.has(x.uid)),...records];
  try{localStorage.setItem(storage,JSON.stringify(next));saved=next;items.forEach(r=>r.saved=true);renderDashboard();return true}catch{return false}
}
async function grade(){
  if(busy||keyLoading)return;let s;
  try{s=settings();if(!queue.length)throw Error("Upload at least one student sheet.")}catch(e){setStatus(e.message,true);return}
  busy=true;stopRequested=false;result=null;batchResults=[];$("result").hidden=true;const batch=[...queue],total=batch.length;let success=0,errors=[],done=0,savedOK=true;
  batch.forEach(item=>markQueue(item,"ready"));updateControls();progress(total,0,0,0,"Preparing CV engine");setStatus("Processing sheets one at a time in your browser.");
  try{
    await ExamVision.loadCV();
    for(let i=0;i<total&&!stopRequested;i++){
      const item=batch[i];markQueue(item,"running");progress(total,done,success,errors.length,"Evaluating sheet "+(i+1));await yieldUI();
      try{
        const image=item.source?await readFile(item.source):item.image;
        const data=await ExamVision.evaluate({...s,image});
        const record={...data,uid:globalThis.crypto?.randomUUID?.()||Date.now()+"-"+i,name:item.name||"Unnamed student",student_id:item.student_id,exam:s.exam,points:s.points,penalty:s.penalty,choices:s.choices,key:s.key,date:new Date().toISOString(),saved:false};
        batchResults.push(record);success++;markQueue(item,"done");
      }catch(e){const reason=e?.message||"Unable to read sheet";errors.push(item.file+": "+reason);markQueue(item,"error",reason)}
      done++;progress(total,done,success,errors.length,"Evaluating sheets");await yieldUI()
    }
    if(total>1&&batchResults.length)savedOK=saveBatch(batchResults);
    if(success){
      result=batchResults.at(-1);$("batchSelect").replaceChildren();batchResults.forEach((r,i)=>{const o=document.createElement("option");o.value=i;o.textContent=r.name+" · "+r.score+"/"+r.maximum;$("batchSelect").append(o)});$("batchSelect").value=batchResults.length-1;$("batchSelect").hidden=batchResults.length<2;renderResult();
    }
    progress(total,done,success,errors.length,stopRequested?"Batch stopped":"Batch complete");
    setStatus(success+" of "+total+" evaluated."+(stopRequested?" Stopped after "+done+" sheets.":"")+(total>1&&success?(savedOK?" Successful results saved.":" Results evaluated but local storage is full; use Export batch CSV to retain them."):"")+(errors.length?"\n"+errors.join("\n"):""),Boolean(errors.length||!savedOK));
    if(success)$("result").scrollIntoView({behavior:"smooth",block:"start"});
  }catch(e){setStatus(e?.message||"Computer vision engine failed to load.",true);progress(total,done,success,errors.length,"Batch interrupted")}
  finally{busy=false;stopRequested=false;updateControls()}
}
function recalc(){const c={correct:0,incorrect:0,blank:0,multiple:0,review:0};result.rows.forEach(r=>c[r.status]++);result.counts=c;result.score=Math.round((c.correct*result.points-c.incorrect*result.penalty)*1000)/1000;result.percentage=Math.round(10000*result.score/result.maximum)/100}
function renderMetrics(){const c=result.counts;$("resultMetrics").innerHTML=[["Score",result.score+" / "+result.maximum],["Percentage",result.percentage+"%"],["Correct",c.correct],["Incorrect",c.incorrect],["Blank / Review",(c.blank)+" / "+(c.multiple+c.review)]].map(([k,v])=>'<div class="metric"><small>'+k+'</small><strong>'+v+'</strong></div>').join("");$("reviewNote").textContent=(c.multiple+c.review)+" item(s) require verification. Blank and ambiguous marks receive zero by default. Manual changes affect scoring, not the original CV overlay."}
function renderResult(){$("result").hidden=false;$("exportBatch").hidden=batchResults.length<2;$("resultName").textContent=result.name+(result.student_id?" · "+result.student_id:"")+" · "+result.exam;$("saveBtn").textContent=result.saved?"Update saved result":"Save result";renderMetrics();$("resultRows").replaceChildren();for(const r of result.rows){const tr=document.createElement("tr");const select=document.createElement("select");select.setAttribute("aria-label","Review question "+r.question);const opts=[["auto","Auto"],["","Blank"],...letters.slice(0,result.choices).split("").map(x=>[x,x])];for(const [v,l] of opts){const o=document.createElement("option");o.value=v;o.textContent=l;select.append(o)}if(!r.original)r.original={answer:r.answer,status:r.status};select.value=r.override===undefined?"auto":r.override;const answer=document.createElement("td");answer.textContent=r.answer||"—";answer.title="Fill density: "+r.densities.join(", ");const status=document.createElement("td");const pill=document.createElement("span");const update=()=>{pill.className="pill "+r.status;pill.textContent=r.status+(r.override!==undefined?" *":"");answer.textContent=r.answer||"—"};update();status.append(pill);select.onchange=()=>{if(select.value==="auto"){r.answer=r.original.answer;r.status=r.original.status;delete r.override}else{r.override=select.value;r.answer=select.value;r.status=r.answer?(r.answer===r.key?"correct":"incorrect"):"blank"}update();recalc();renderMetrics()};const q=document.createElement("td");q.textContent=r.question;const k=document.createElement("td");k.textContent=r.key;const last=document.createElement("td");last.append(select);tr.append(q,answer,k,status,last);$("resultRows").append(tr)}showImage("graded")}
function showImage(type){if(!result)return;document.querySelectorAll("#imageTabs button").forEach(x=>x.classList.toggle("selected",x.dataset.img===type));$("resultImage").src=result.images[type]}
document.querySelectorAll("#imageTabs button").forEach(x=>x.onclick=()=>showImage(x.dataset.img));
function persistResult(notify=true){if(!result)return;const item={...result,saved:true};delete item.images;const next=[...saved.filter(x=>x.uid!==item.uid),item];try{localStorage.setItem(storage,JSON.stringify(next));saved=next;result.saved=true;$("saveBtn").textContent="Update saved result";renderDashboard();if(notify)setStatus("Result saved locally.")}catch{setStatus("Storage unavailable or full. Export existing results before clearing.",true)}}
$("batchSelect").onchange=()=>{result=batchResults[Number($("batchSelect").value)];renderResult()};$("saveBtn").onclick=()=>persistResult();$("printBtn").onclick=()=>window.print();
function renderDashboard(){let avg=saved.length?saved.reduce((s,r)=>s+r.percentage,0)/saved.length:null;let review=saved.reduce((s,r)=>s+r.counts.multiple+r.counts.review,0);$("metricSheets").textContent=saved.length;$("metricAverage").textContent=avg===null?"—":avg.toFixed(1)+"%";$("metricReview").textContent=review;$("historyTotal").textContent=saved.length;$("historyMean").textContent=avg===null?"—":avg.toFixed(1)+"%";$("historyHigh").textContent=saved.length?Math.max(...saved.map(r=>r.percentage)).toFixed(1)+"%":"—"}
function renderHistory(){renderDashboard();const body=$("historyRows");body.replaceChildren();for(const r of [...saved].reverse()){const tr=document.createElement("tr");for(const value of [r.name+(r.student_id?" ("+r.student_id+")":""),r.exam,r.score+" / "+r.maximum,r.percentage+"%",r.counts.multiple+r.counts.review,new Date(r.date).toLocaleDateString()]){const td=document.createElement("td");td.textContent=value;tr.append(td)}const td=document.createElement("td");const b=document.createElement("button");b.className="textbutton";b.textContent="Delete";b.onclick=()=>{if(confirm("Delete this result?")){const next=saved.filter(x=>x.uid!==r.uid);try{localStorage.setItem(storage,JSON.stringify(next));saved=next;renderHistory()}catch{alert("Could not update local storage.")}}};td.append(b);tr.append(td);body.append(tr)}if(!saved.length)body.innerHTML='<tr><td colspan="7">No saved evaluations yet.</td></tr>';let matching=saved.filter(r=>r.exam===($("exam").value.trim()||"Untitled exam")&&r.key.join("")===key.join(""));$("analytics").replaceChildren();if(!keySource){$("analytics").textContent="Upload the matching answer key in Grade sheets to see question-level analytics.";return}if(!matching.length){$("analytics").textContent="No matching evaluations available.";return}key.forEach((_,i)=>{const pct=Math.round(100*matching.filter(r=>r.rows[i]?.status==="correct").length/matching.length);const row=document.createElement("div");row.className="barrow";row.innerHTML='<span>Q'+(i+1)+'</span><div class="bar"><i style="width:'+pct+'%"></i></div><span>'+pct+'%</span>';$("analytics").append(row)})}
$("clearHistory").onclick=()=>{if(!confirm("Clear all locally saved evaluations?"))return;try{localStorage.removeItem(storage);saved=[];renderHistory()}catch{alert("Could not clear storage.")}};
function csvCell(v){let s=String(v??"");if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
function exportResults(records,filename){if(!records.length){alert("No results to export.");return}const rows=[["Student","Student ID","Exam","Score","Maximum","Percentage","Correct","Incorrect","Blank","Multiple","Review","Responses","Date"],...records.map(r=>[r.name,r.student_id,r.exam,r.score,r.maximum,r.percentage,r.counts.correct,r.counts.incorrect,r.counts.blank,r.counts.multiple,r.counts.review,r.rows.map(x=>x.question+":"+(x.answer||"-")).join(" "),r.date])];const blob=new Blob([rows.map(r=>r.map(csvCell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
$("exportCsv").onclick=()=>exportResults(saved,"ExamVision_results.csv");$("exportBatch").onclick=()=>exportResults(batchResults,"ExamVision_batch_results.csv");
function templateURL(fmt){return "/api/template?"+new URLSearchParams({n:$("count").value,choices:$("choices").value,title:$("templateTitle").value,format:fmt})}
function refreshTemplate(){$("templateSummary").textContent=$("count").value+" questions · "+$("choices").value+" choices each · 4 registration markers";$("sheetPreview").src=ExamVision.sheet(Number($("count").value),Number($("choices").value),$("templateTitle").value).toDataURL("image/png")}
$("templateTitle").onchange=()=>{$("exam").value=$("templateTitle").value;refreshTemplate()};$("downloadPdf").onclick=()=>ExamVision.download(Number($("count").value),Number($("choices").value),$("templateTitle").value,"pdf");$("downloadPng").onclick=()=>ExamVision.download(Number($("count").value),Number($("choices").value),$("templateTitle").value,"png");
renderKey();renderDashboard();renderQueue();
