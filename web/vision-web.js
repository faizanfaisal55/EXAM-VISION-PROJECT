/* ExamVision v2.0 web runtime: browser OpenCV.js port of vision.py (identical result fields). */
"use strict";
window.ExamVision = (() => {
  const W=1000,H=1400,L="ABCDE",anchors=[[65,65],[935,65],[935,1335],[65,1335]];
  const VERSION="2.0.0",DEFAULT_PASS_PERCENTAGE=33; // BISE-style default pass mark
  const GRADE_BANDS=[[90,"A+"],[80,"A"],[70,"B"],[60,"C"],[50,"D"],[33,"E"],[0,"F"]];
  function gradeFor(percentage){for(const [min,g] of GRADE_BANDS)if(percentage>=min)return g;return "F"}
  function resultSummary(score,maximum,passPercentage=DEFAULT_PASS_PERCENTAGE){
    if(!(maximum>0))throw Error("Maximum marks must be positive.");
    if(!(passPercentage>=0&&passPercentage<=100))throw Error("Pass percentage must be between 0 and 100.");
    const percentage=Math.round(10000*score/maximum)/100,passed=percentage>=passPercentage;
    return {percentage,grade:gradeFor(percentage),passed,status:passed?"Pass":"Fail",pass_percentage:Number(passPercentage)};
  }
  let cvPromise=null;
  async function loadBundledCV(){
    // Prefer the assembled vendor/opencv.js (GitHub Pages build); fall back to
    // the gzipped parts shipped in the repository for local static hosting.
    try {
      const head=await fetch("vendor/opencv.js",{method:"HEAD"});
      if(head.ok){
        await new Promise((resolve,reject)=>{
          const el=document.createElement("script");el.src="vendor/opencv.js";el.onload=resolve;
          el.onerror=()=>reject(Error("Could not load the computer vision engine. Reload and try again."));
          document.head.append(el);
        });
        const c=await window.cv;if(!c.Mat)throw Error("OpenCV failed to initialize.");return c;
      }
    } catch(e) { if(window.cv) throw e; /* assembled file absent: use parts below */ }
    const responses=await Promise.all([1,2,3].map(i=>fetch("vendor/opencv.js.gz.part"+i)));
    if(responses.some(r=>!r.ok)) throw Error("Could not download the bundled OpenCV engine.");
    const chunks=await Promise.all(responses.map(r=>r.arrayBuffer()));
    const stream=new Blob(chunks).stream().pipeThrough(new DecompressionStream("gzip"));
    const source=await new Response(stream).blob();
    const url=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));
    try {
      await new Promise((resolve,reject)=>{
        const el=document.createElement("script");el.src=url;el.onload=resolve;
        el.onerror=()=>reject(Error("Could not load the computer vision engine. Reload and try again."));
        document.head.append(el);
      });
      const c=await window.cv;if(!c.Mat)throw Error("OpenCV failed to initialize.");return c;
    } finally {URL.revokeObjectURL(url);}
  }
  function loadCV(){if(window.EXAMVISION_PYTHON)return Promise.resolve(null);if(!cvPromise)cvPromise=loadBundledCV().catch(e=>{cvPromise=null;throw e});return cvPromise;}
  function validate(n,c){if(!Number.isInteger(n)||n<5||n>50||![4,5].includes(c))throw Error("Choose 5–50 questions and 4 or 5 options.");}
  function positions(n,c){validate(n,c);let rows=Math.ceil(n/2);return Array.from({length:n},(_,i)=>Array.from({length:c},(_,j)=>[151+Math.floor(i/rows)*470+j*65,355+i%rows*36]));}
  function bits(n,c){const p=n.toString(2).padStart(6,"0").split("").map(Number).concat(Number(c===5));return [1,0,1,...p,p.reduce((a,b)=>a+b,0)%2]}
  const canvas=(w=W,h=H)=>{const a=document.createElement("canvas");a.width=w;a.height=h;return a};
  function circle(ctx,x,y,r,color,width,fill=false){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=color;ctx.fill()}else{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}}
  function sheet(n=20,c=4,title="Computer Vision • Sample Exam",answers=null,name="",id=""){
    validate(n,c);let a=canvas(),g=a.getContext("2d");g.fillStyle="white";g.fillRect(0,0,W,H);g.fillStyle="#000";anchors.forEach(([x,y])=>g.fillRect(x-22,y-22,45,45));
    g.font="bold 42px Arial";g.fillStyle="#10263b";g.textBaseline="top";g.fillText("EXAMVISION",110,100);
    bits(n,c).forEach((b,j)=>{let x=690+j*17;g.fillStyle=b?"#000":"#fff";g.fillRect(x-5,115,11,11);g.strokeStyle="#000";g.lineWidth=1;g.strokeRect(x-5,115,10,10)});
    g.font="24px Arial";g.fillStyle="#142d43";g.fillText(title.slice(0,65),110,160,780);
    g.font="22px Arial";g.fillStyle="#000";g.fillText("Name: "+(name||"________________________"),110,206,425);g.fillText("ID: "+(id||"____________"),550,206,340);
    g.font="20px Arial";g.fillText(n+" questions  |  "+c+" choices  |  Fill one circle completely per question.",110,252,780);
    g.strokeStyle="#aab1b9";g.lineWidth=2;for(const y of [295,1290]){g.beginPath();g.moveTo(110,y);g.lineTo(890,y);g.stroke()}
    g.textBaseline="middle";g.textAlign="center";g.fillStyle="#000";g.font="bold 19px Arial";for(let col=0;col<2;col++)for(let j=0;j<c;j++)g.fillText(L[j],151+col*470+j*65,323);
    g.font="19px Arial";g.textAlign="right";positions(n,c).forEach((row,i)=>{g.fillStyle="#000";g.fillText(String(i+1).padStart(2,"0"),row[0][0]-35,row[0][1]);row.forEach(([x,y],j)=>circle(g,x,y,11.5,"#000",2,answers!==null&&String(answers[i]||"").includes(L[j])))});
    g.textAlign="left";g.textBaseline="top";g.font="16px Arial";g.fillStyle="#000";g.fillText("Keep all four black corner markers visible. Do not fold or crop.",110,1300);return a;
  }
  function demo(){let key=Array.from({length:20},(_,i)=>L[i%4]),ans=[...key];ans[2]="D";ans[6]="";ans[10]="AC";ans[15]="A";return {key,image:sheet(20,4,"Computer Vision • Sample Exam",ans,"Demo Student","BAI-001").toDataURL("image/png"),name:"Demo Student",student_id:"BAI-001"}}
  function decode(data){return new Promise((resolve,reject)=>{if(typeof data!=="string"||data.length>28000000)return reject(Error("Invalid image or image exceeds 20 MB."));const im=new Image();im.onload=()=>{if(im.width*im.height>40000000)return reject(Error("Image too large."));let s=Math.min(1,2400/Math.max(im.width,im.height));const a=canvas(Math.max(1,Math.round(im.width*s)),Math.max(1,Math.round(im.height*s)));a.getContext("2d").drawImage(im,0,0,a.width,a.height);resolve(a)};im.onerror=()=>reject(Error("Invalid image. Use JPG, PNG or WebP."));im.src=data})}
  const round=(v,d=3)=>Math.round(v*10**d)/10**d;
  const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
  function percentile(a,p){if(!a.length)return 0;const b=Array.from(a).sort((x,y)=>x-y),r=(b.length-1)*p,i=Math.floor(r);return b[i]+(b[Math.min(i+1,b.length-1)]-b[i])*(r-i)}
  function histPercentile(data,p){const h=new Uint32Array(256);for(let i=0;i<data.length;i++)h[data[i]]++;let t=data.length*p,sum=0;for(let i=0;i<256;i++){sum+=h[i];if(sum>=t)return i}return 255}
  function orderQuad(p){let x=avg(p.map(a=>a[0])),y=avg(p.map(a=>a[1]));let q=[...p].sort((a,b)=>Math.atan2(a[1]-y,a[0]-x)-Math.atan2(b[1]-y,b[0]-x));let k=q.reduce((m,a,i)=>a[0]+a[1]<q[m][0]+q[m][1]?i:m,0);return q.slice(k).concat(q.slice(0,k))}
  function area(p){return Math.abs(p.reduce((s,a,i)=>{let b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0))/2}
  function convex(p){let d=p.map((a,i)=>{let b=p[(i+1)%4],c=p[(i+2)%4];return (b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])});return d.every(x=>x>0)||d.every(x=>x<0)}
  function grayOf(cv,im){const g=new cv.Mat();cv.cvtColor(im,g,cv.COLOR_RGBA2GRAY);return g}
  function threshold(cv,g){let blur=new cv.Mat(),bin=new cv.Mat();cv.GaussianBlur(g,blur,new cv.Size(5,5),0,0,cv.BORDER_DEFAULT);cv.adaptiveThreshold(blur,bin,255,cv.ADAPTIVE_THRESH_GAUSSIAN_C,cv.THRESH_BINARY_INV,41,9);blur.delete();return bin;}
  function locate(cv,image){
    const g=grayOf(cv,image),bin=threshold(cv,g),cs=new cv.MatVector(),hier=new cv.Mat(),cand=[];const w=g.cols,h=g.rows,cut=histPercentile(g.data,.65)*.6;
    try{cv.findContours(bin,cs,hier,cv.RETR_LIST,cv.CHAIN_APPROX_SIMPLE);for(let i=0;i<cs.size();i++){const c=cs.get(i);try{let a=cv.contourArea(c),r=cv.boundingRect(c),{x,y,width:bw,height:bh}=r; if(Math.min(bw,bh)<9||bw/bh<=.42||bw/bh>=2.35||a<85||a/(bw*bh)<=.54||a>=h*w*.025)continue;let p=[];for(let yy=y+Math.floor(bh/4);yy<y+Math.floor(3*bh/4);yy++)for(let xx=x+Math.floor(bw/4);xx<x+Math.floor(3*bw/4);xx++)p.push(g.data[yy*w+xx]);if(!p.length||percentile(p,.5)>cut)continue;let m=cv.moments(c,false);if(m.m00)cand.push({a,p:[m.m10/m.m00,m.m01/m.m00]})}finally{c.delete()}}}finally{cs.delete();hier.delete();g.delete();bin.delete()}
    cand.sort((a,b)=>b.a-a.a);cand.length=Math.min(14,cand.length);let best=null;
    for(let a=0;a<cand.length-3;a++)for(let b=a+1;b<cand.length-2;b++)for(let c=b+1;c<cand.length-1;c++)for(let d=c+1;d<cand.length;d++){let v=[cand[a],cand[b],cand[c],cand[d]],p=orderQuad(v.map(x=>x.p)),ar=area(p),arMin=Math.min(...v.map(x=>x.a)),arMax=Math.max(...v.map(x=>x.a));if(ar<h*w*.16||!convex(p)||arMax/arMin>7)continue;let score=ar*(arMin/arMax)**.16;if(!best||score>best.score)best={score,p}}
    if(!best)throw Error("Four registration markers not found. Use an ExamVision sheet with all corners visible.");return best.p;
  }
  function patch(g,x,y,r1,r2){let v=[],w=g.cols;for(let dy=-r2;dy<=r2;dy++)for(let dx=-r2;dx<=r2;dx++){let r=dx*dx+dy*dy;if(r>=r1*r1&&r<=r2*r2)v.push(g.data[(y+dy)*w+x+dx])}return v;}
  function ringScore(g,pos){return percentile(pos.flatMap(row=>row.map(([x,y])=>(avg(patch(g,x,y,14,15))-avg(patch(g,x,y,10,13)))/255)),.5)}
  function register(cv,img,n,c){
    const corners=locate(cv,img),pos=positions(n,c);let best=null;const dst=cv.matFromArray(4,1,cv.CV_32FC2,anchors.flat());
    try{for(let k=0;k<4;k++){let src=cv.matFromArray(4,1,cv.CV_32FC2,corners.slice(k).concat(corners.slice(0,k)).flat()),M=cv.getPerspectiveTransform(src,dst),warp=new cv.Mat();try{cv.warpPerspective(img,warp,M,new cv.Size(W,H),cv.INTER_LINEAR,cv.BORDER_CONSTANT,new cv.Scalar(255,255,255,255));let g=grayOf(cv,warp);let bs=Array.from({length:11},(_,j)=>{let v=[];for(let y=117;y<124;y++)for(let x=687+j*17;x<694+j*17;x++)v.push(g.data[y*W+x]);return Number(percentile(v,.5)<128)});if(bs.join("")===bits(n,c).join("")){let score=ringScore(g,pos);if(!best||score>best.score){if(best){best.warp.delete();best.g.delete()}best={score,warp:warp.clone(),g:g.clone()}}}g.delete()}finally{src.delete();M.delete();warp.delete()}}}finally{dst.delete()}
    if(!best||best.score<.075){if(best){best.warp.delete();best.g.delete()}throw Error("Sheet layout does not match. Confirm question count/options, and use the generated template.")}return {...best,corners};
  }
  function imageCanvas(cv,mat){const a=canvas(mat.cols,mat.rows);cv.imshow(a,mat);return a}
  async function evaluate(data){
    if(window.EXAMVISION_PYTHON){const response=await fetch("/api/grade",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const result=await response.json();if(!response.ok)throw Error(result.error||"Grading failed.");return result;}
    const {image,key,choices:c=4,points=1,penalty=0,threshold:th=.44,pass_percentage:passPercentage=DEFAULT_PASS_PERCENTAGE}=data,n=key?.length;validate(n,c);if(key.some(k=>!L.slice(0,c).includes(k))||!(points>0&&points<=100&&penalty>=0&&penalty<=points&&th>=.2&&th<=.8&&passPercentage>=0&&passPercentage<=100))throw Error("Invalid grading settings.");
    const cv=await loadCV(),original=await decode(image),im=cv.imread(original);let reg=null,bin=null;
    try{reg=register(cv,im,n,c);const {g,warp,corners,score:alignment}=reg,aligned=imageCanvas(cv,warp),overlay=imageCanvas(cv,warp),ctx=overlay.getContext("2d"),marker=canvas(original.width,original.height),mc=marker.getContext("2d");mc.drawImage(original,0,0);mc.strokeStyle="#28b428";mc.lineWidth=4;mc.beginPath();corners.forEach(([x,y],i)=>i?mc.lineTo(x,y):mc.moveTo(x,y));mc.closePath();mc.stroke();corners.forEach(([x,y])=>circle(mc,x,y,9,"#ffaa00",0,true));
      let rows=positions(n,c).map((pos,i)=>{let ds=pos.map(([x,y])=>{let paper=Math.max(30,percentile(patch(g,x,y,14,17),.8));return Math.min(1,Math.max(0,(paper-avg(patch(g,x,y,0,8)))/paper))}),strong=[],border=[];ds.forEach((d,j)=>{if(d>=th)strong.push(j);else if(d>=th-.12)border.push(j)});let status,answer;
        if(strong.length>1){status="multiple";answer=strong.map(j=>L[j]).join("")}else if(strong.length===1&&!border.length){answer=L[strong[0]];status=answer===key[i]?"correct":"incorrect"}else if(strong.length||border.length){status="review";answer=strong.concat(border).map(j=>L[j]).join("")}else{status="blank";answer=""}
        pos.forEach(([x,y],j)=>{if(L[j]===key[i])circle(ctx,x,y,17,"#289b28",2);if(strong.concat(border).includes(j))circle(ctx,x,y,15,status==="correct"?"#289b28":status==="incorrect"?"#dc2d1e":"#f59b00",3)});
        return {question:i+1,answer,key:key[i],status,densities:ds.map(d=>round(d))}});
      let counts={correct:0,incorrect:0,blank:0,multiple:0,review:0};rows.forEach(r=>counts[r.status]++);let score=round(counts.correct*points-counts.incorrect*penalty);bin=threshold(cv,g);return{rows,counts,score,maximum:n*points,...resultSummary(score,n*points,passPercentage),alignment:round(alignment),version:VERSION,images:{markers:marker.toDataURL("image/jpeg",.85),aligned:aligned.toDataURL("image/jpeg",.85),threshold:imageCanvas(cv,bin).toDataURL("image/jpeg",.85),graded:overlay.toDataURL("image/jpeg",.85)}};
    }finally{im.delete();if(reg){reg.g.delete();reg.warp.delete()}if(bin)bin.delete()}
  }
  function download(n,c,title,fmt){let a=sheet(n,c,title);if(fmt==="pdf"){const {jsPDF}=window.jspdf;let doc=new jsPDF({orientation:"portrait",unit:"mm",format:"a4"});doc.addImage(a.toDataURL("image/png"),"PNG",5,5,200,280);doc.save("ExamVision_Answer_Sheet.pdf")}else{let link=document.createElement("a");link.href=a.toDataURL("image/png");link.download="ExamVision_Answer_Sheet.png";link.click()}}
  return {sheet,demo,evaluate,download,loadCV,gradeFor,resultSummary,version:VERSION,defaultPassPercentage:DEFAULT_PASS_PERCENTAGE,gradeBands:GRADE_BANDS};
})();
