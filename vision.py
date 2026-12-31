"""ExamVision v4.0: board-grade optical mark recognition using classical OpenCV."""
import base64, itertools, io
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W,H=1000,1400
ANCHORS=np.float32([[65,65],[935,65],[935,1335],[65,1335]])
LETTERS="ABCDE"
VERSION="4.0.0"
# Board-style defaults: BISE-style pass mark is 33% unless the board configures otherwise.
DEFAULT_PASS_PERCENTAGE=33.0
# (minimum percentage, letter grade), highest first. E aligns with the 33% pass mark.
GRADE_BANDS=((90,"A+"),(80,"A"),(70,"B"),(60,"C"),(50,"D"),(33,"E"),(0,"F"))

def grade_for_percentage(percentage):
    """Return the board letter grade for a percentage (negative marking can go below 0)."""
    for minimum,grade in GRADE_BANDS:
        if percentage>=minimum:return grade
    return "F"

def result_summary(score,maximum,pass_percentage=DEFAULT_PASS_PERCENTAGE):
    """Percentage, letter grade and Pass/Fail status for a raw score."""
    if not maximum>0:raise ValueError("Maximum marks must be positive.")
    if not 0<=pass_percentage<=100:raise ValueError("Pass percentage must be between 0 and 100.")
    percentage=round(100*score/maximum,2)
    passed=percentage>=pass_percentage
    return dict(percentage=percentage,grade=grade_for_percentage(percentage),
                passed=passed,status="Pass" if passed else "Fail",
                pass_percentage=float(pass_percentage))

def validate(n, choices):
    if not isinstance(n,int) or not 5<=n<=50 or choices not in (4,5):
        raise ValueError("Choose 5–50 questions and 4 or 5 options.")

def positions(n, choices):
    validate(n,choices)
    rows=(n+1)//2
    return [[(int(151+(i//rows)*470+j*65),int(355+(i%rows)*36)) for j in range(choices)] for i in range(n)]

def layout_bits(n,choices):
    payload=[int(x) for x in f"{n:06b}"]+[int(choices==5)]
    return [1,0,1]+payload+[sum(payload)%2]

QR_PREFIX="EV1"
# QR block on the sheet (x, y, size) in sheet coordinates: clear of the corner
# markers (935,65), layout bits (y=115) and bubble grid (y>=355).
QR_BOX=(782,142,124)

def qr_payload(student_id="",name="",exam=""):
    clean=lambda v:str(v or "").replace("|","/").strip()[:60]
    return "|".join([QR_PREFIX,clean(student_id),clean(name),clean(exam)])

def parse_qr_payload(text):
    """Parse an ExamVision QR payload into student identity, or None."""
    if not text or not str(text).startswith(QR_PREFIX+"|"):return None
    parts=str(text).split("|")
    if len(parts)<3:return None
    return dict(student_id=parts[1].strip(),name=parts[2].strip(),
                exam=parts[3].strip() if len(parts)>3 else "",source="qr")

def qr_matrix(payload):
    """Boolean QR module matrix for a payload (OpenCV encoder, ECC level M)."""
    params=cv2.QRCodeEncoder_Params()
    params.correction_level=cv2.QRCODE_ENCODER_CORRECT_LEVEL_M
    img=cv2.QRCodeEncoder_create(params).encode(payload)
    return img<128

def decode_qr(image):
    """Decode an ExamVision student QR from a BGR/gray image, or None.

    Tries the raw image, an upscaled copy, and the known QR region of an
    aligned sheet so photographed sheets still identify the student.
    """
    if image is None:return None
    detector=cv2.QRCodeDetector()
    candidates=[image]
    h,w=image.shape[:2]
    if max(h,w)<1600:
        candidates.append(cv2.resize(image,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC))
    if (w,h)==(W,H):
        x,y,size=QR_BOX
        crop=image[max(0,y-16):y+size+16,max(0,x-16):x+size+16]
        candidates.append(cv2.resize(crop,None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC))
    for cand in candidates:
        try:
            text,points,_=detector.detectAndDecode(cand)
        except cv2.error:
            continue
        identity=parse_qr_payload(text)
        if identity:return identity
    return None

def dmc_aggregate(records,pass_percentage=DEFAULT_PASS_PERCENTAGE):
    """Aggregate saved results into per-student multi-subject DMC rows.

    Records are grouped by roll number (student_id, falling back to name);
    each subject keeps its latest result. Returns rows ranked by grand
    total percentage with competition positions, per-subject pass flags,
    grand total, overall percentage/grade/status.
    """
    students={}
    for r in records:
        roll=str(r.get("student_id") or "").strip()
        key=roll or ("name:"+str(r.get("name") or "Unnamed student").strip().lower())
        subject=str(r.get("subject") or r.get("exam") or "Subject").strip() or "Subject"
        entry=students.setdefault(key,dict(student_id=roll,name=r.get("name") or "Unnamed student",
                                           class_level=r.get("class_level") or "",subjects={}))
        if r.get("name"):entry["name"]=r["name"]
        if r.get("class_level"):entry["class_level"]=r["class_level"]
        prev=entry["subjects"].get(subject)
        if prev is None or str(r.get("date") or "")>=str(prev.get("date") or ""):
            entry["subjects"][subject]=r
    rows=[]
    for entry in students.values():
        subjects=[]
        for subject in sorted(entry["subjects"]):
            r=entry["subjects"][subject]
            pct=float(r.get("percentage") or 0)
            subjects.append(dict(subject=subject,exam=r.get("exam") or subject,
                score=float(r.get("score") or 0),maximum=float(r.get("maximum") or 0),
                percentage=round(pct,2),grade=r.get("grade") or grade_for_percentage(pct),
                passed=bool(r.get("passed",pct>=pass_percentage)),
                status=r.get("status") or ("Pass" if pct>=pass_percentage else "Fail")))
        obtained=sum(x["score"] for x in subjects);total=sum(x["maximum"] for x in subjects)
        summary=result_summary(obtained,total,pass_percentage) if total>0 else dict(
            percentage=0,grade="F",passed=False,status="Fail",pass_percentage=float(pass_percentage))
        rows.append(dict(student_id=entry["student_id"],name=entry["name"],
            class_level=entry["class_level"],subjects=subjects,subject_count=len(subjects),
            obtained=round(obtained,3),total=round(total,3),
            all_subjects_passed=all(x["passed"] for x in subjects),**summary))
    rows.sort(key=lambda r:(-r["percentage"],-r["obtained"],r["name"].lower()))
    position=0;previous=None
    for i,row in enumerate(rows):
        if previous is None or row["percentage"]!=previous:
            position=i+1;previous=row["percentage"]
        row["position"]=position
    return rows

def font(size,bold=False):
    try: return ImageFont.truetype("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf",size)
    except OSError: return ImageFont.load_default(size=size)

def sheet(n=20, choices=4, title="Computer Vision • Sample Exam", answers=None, name="", student_id="", qr=False, exam=""):
    validate(n,choices)
    im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    for x,y in ANCHORS.astype(int): d.rectangle((x-22,y-22,x+22,y+22),fill="black")
    d.text((110,100),"EXAMVISION",font=font(42,True),fill="#10263b")
    for j,bit in enumerate(layout_bits(n,choices)):
        x=690+j*17
        d.rectangle((x-5,115,x+5,125),fill="black" if bit else "white",outline="black")
    payload=qr_payload(student_id,name,exam or title) if qr else None
    d.text((110,160),title[:65],font=font(24),fill="#142d43")
    d.text((110,206),f"Name: {name or '________________________'}",font=font(22),fill="black")
    if not payload:
        d.text((550,206),f"ID: {student_id or '____________'}",font=font(22),fill="black")
    else:
        d.text((550,206),f"ID: {student_id or '____________'}",font=font(22),fill="black")
    d.text((110,252),f"{n} questions  |  {choices} choices  |  Fill one circle completely per question." if not payload else f"{n} questions  |  {choices} choices  |  Fill one circle per question.",font=font(20),fill="black")
    if payload:
        # White quiet-zone panel first so header text never touches the code.
        qx,qy,qsize=QR_BOX
        d.rectangle((qx-10,qy-10,qx+qsize+10,qy+qsize+10),fill="white",outline="#c9a227",width=2)
        matrix=qr_matrix(payload); modules=len(matrix); cell=qsize/modules
        for r in range(modules):
            for c in range(modules):
                if matrix[r,c]:
                    d.rectangle((qx+c*cell,qy+r*cell,qx+(c+1)*cell,qy+(r+1)*cell),fill="black")
        d.text((qx+qsize/2,qy+qsize+16),str(student_id or ""),anchor="ma",font=font(15,True),fill="#10263b")
    d.line((110,295,890,295),fill="#aab1b9",width=2)
    rows=(n+1)//2
    for col in range(2):
        for j,c in enumerate(LETTERS[:choices]): d.text((151+col*470+j*65,323),c,anchor="mm",font=font(19,True),fill="black")
    for i,pts in enumerate(positions(n,choices)):
        x,y=pts[0]; d.text((x-35,y),f"{i+1:02}",anchor="rm",font=font(19),fill="black")
        for j,(x,y) in enumerate(pts):
            filled=answers is not None and LETTERS[j] in str(answers[i] or "")
            d.ellipse((x-12,y-12,x+12,y+12),outline="black",width=2,fill="black" if filled else None)
    d.line((110,1290,890,1290),fill="#aab1b9",width=2)
    d.text((110,1300),"Keep all four black corner markers visible. Do not fold or crop.",font=font(16),fill="black")
    return im

def sheet_bytes(n,choices,title,fmt="PNG",name="",student_id="",qr=False):
    buf=io.BytesIO(); sheet(n,choices,title,name=name,student_id=student_id,qr=qr,exam=title).save(buf,format=fmt,resolution=120.0); return buf.getvalue()

def encode(im):
    ok,b=cv2.imencode(".jpg",im,[int(cv2.IMWRITE_JPEG_QUALITY),85])
    if not ok: raise ValueError("Image encoding failed.")
    return "data:image/jpeg;base64,"+base64.b64encode(b).decode()

def decode(data):
    if len(data)>27_000_000: raise ValueError("Image exceeds 20 MB.")
    try:
        raw=base64.b64decode(data.split(",")[-1],validate=True)
        # Honor camera EXIF orientation; cap image dimensions.
        from PIL import ImageOps
        im=ImageOps.exif_transpose(Image.open(io.BytesIO(raw)))
        if im.width*im.height>40_000_000: raise ValueError("Image too large.")
        im.thumbnail((2400,2400)); return cv2.cvtColor(np.asarray(im.convert("RGB")),cv2.COLOR_RGB2BGR)
    except Exception as e: raise ValueError("Invalid or unsupported image. Use JPG, PNG or WebP.") from e

def order_quad(p):
    p=np.asarray(p,dtype=np.float32)
    center=np.mean(p,axis=0)
    p=p[np.argsort(np.arctan2(p[:,1]-center[1],p[:,0]-center[0]))]
    return np.roll(p,-np.argmin(p.sum(axis=1)),axis=0)

def locate(image):
    gray=cv2.cvtColor(image,cv2.COLOR_BGR2GRAY)
    blur=cv2.GaussianBlur(gray,(5,5),0)
    binary=cv2.adaptiveThreshold(blur,255,cv2.ADAPTIVE_THRESH_GAUSSIAN_C,cv2.THRESH_BINARY_INV,41,9)
    # RETR_LIST, not RETR_EXTERNAL: when the whole sheet is photographed on a
    # darker desk, adaptive thresholding turns the sheet edge into a closed
    # foreground loop whose external contour encloses (and hides) every marker.
    contours,_=cv2.findContours(binary,cv2.RETR_LIST,cv2.CHAIN_APPROX_SIMPLE)
    candidates=[]
    h,w=gray.shape
    for c in contours:
        area=cv2.contourArea(c); x,y,bw,bh=cv2.boundingRect(c)
        if not (min(bw,bh)>=9 and .42<bw/bh<2.35 and area>=85 and area/(bw*bh)>.54 and area<h*w*.025): continue
        # Markers are filled black, unlike bubble outlines and text.
        patch=gray[y+bh//4:y+3*bh//4,x+bw//4:x+3*bw//4]
        if patch.size==0 or np.median(patch)>np.percentile(gray,65)*.60: continue
        m=cv2.moments(c)
        if m["m00"]: candidates.append((area,(m["m10"]/m["m00"],m["m01"]/m["m00"])))
    candidates=sorted(candidates,reverse=True)[:14]
    best=None
    for combo in itertools.combinations(candidates,4):
        p=order_quad([x[1] for x in combo])
        a=abs(cv2.contourArea(p))
        if a<h*w*.16 or not cv2.isContourConvex(p):continue
        areas=[x[0] for x in combo]
        if max(areas)/min(areas)>7:continue
        sc=a*(min(areas)/max(areas))**.16
        if best is None or sc>best[0]:best=(sc,p)
    if best is None: raise ValueError("Four registration markers not found. Use an ExamVision sheet with all corners visible.")
    return best[1],binary

def ring_score(gray,pts):
    yy,xx=np.ogrid[-15:16,-15:16]; rr=xx*xx+yy*yy
    rings=(rr>=10**2)&(rr<=13**2); outer=(rr>=14**2)&(rr<=15**2)
    vals=[]
    for row in pts:
        for x,y in row:
            patch=gray[y-15:y+16,x-15:x+16].astype(float)
            vals.append((patch[outer].mean()-patch[rings].mean())/255)
    return float(np.median(vals))

def register(image,n,choices):
    corners,binary=locate(image); pts=positions(n,choices); best=None
    for k in range(4):
        src=np.roll(corners,-k,axis=0).astype(np.float32)
        M=cv2.getPerspectiveTransform(src,ANCHORS)
        warped=cv2.warpPerspective(image,M,(W,H),borderValue=(255,255,255))
        gray=cv2.cvtColor(warped,cv2.COLOR_BGR2GRAY)
        bits=[int(np.median(gray[117:124,687+j*17:694+j*17])<128) for j in range(11)]
        if bits!=layout_bits(n,choices):continue
        score=ring_score(gray,pts)
        if best is None or score>best[0]:best=(score,warped,gray)
    if best is None or best[0]<.075: raise ValueError("Sheet layout does not match. Confirm question count/options, and use the generated template.")
    marked=image.copy(); cv2.polylines(marked,[corners.astype(np.int32)],True,(40,180,40),4)
    for x,y in corners.astype(int):cv2.circle(marked,(x,y),9,(0,170,255),-1)
    return best[1],best[2],marked,binary,best[0]

def evaluate(image,key,choices=4,points=1.0,penalty=0.0,threshold=.44,pass_percentage=DEFAULT_PASS_PERCENTAGE):
    n=len(key); validate(n,choices)
    if any(k not in LETTERS[:choices] for k in key):raise ValueError("All answer key values must be valid options.")
    if not 0<points<=100 or not 0<=penalty<=points or not .2<=threshold<=.8 or not 0<=pass_percentage<=100:raise ValueError("Invalid grading parameters.")
    warped,gray,marked,bin_img,alignment=register(image,n,choices)
    # Local contrast normalization: sample interior disk relative to nearby clean paper.
    yy,xx=np.ogrid[-17:18,-17:18]; rr=xx*xx+yy*yy
    inner=rr<=8**2; outer=(rr>=14**2)&(rr<=17**2)
    rows=[]; overlay=warped.copy()
    for i,pts in enumerate(positions(n,choices)):
        densities=[]
        for x,y in pts:
            patch=gray[y-17:y+18,x-17:x+18].astype(float)
            paper=max(30,float(np.percentile(patch[outer],80)))
            density=float(np.clip((paper-patch[inner]).mean()/paper,0,1)); densities.append(density)
        strong=[j for j,v in enumerate(densities) if v>=threshold]
        borderline=[j for j,v in enumerate(densities) if threshold-.12<=v<threshold]
        if len(strong)>1: state="multiple"; answer="".join(LETTERS[j] for j in strong)
        elif len(strong)==1 and not borderline: answer=LETTERS[strong[0]]; state="correct" if answer==key[i] else "incorrect"
        elif len(strong)==1 or borderline: state="review"; answer="".join(LETTERS[j] for j in strong+borderline)
        else: state="blank"; answer=""
        for j,(x,y) in enumerate(pts):
            if LETTERS[j]==key[i]: cv2.circle(overlay,(x,y),17,(40,155,40),2)
            if j in strong+borderline:
                color=(40,155,40) if state=="correct" else (30,45,220) if state=="incorrect" else (0,155,245)
                cv2.circle(overlay,(x,y),15,color,3)
        rows.append(dict(question=i+1,answer=answer,key=key[i],status=state,densities=[round(v,3) for v in densities]))
    counts={s:sum(r["status"]==s for r in rows) for s in ["correct","incorrect","blank","multiple","review"]}
    score=counts["correct"]*points-counts["incorrect"]*penalty
    thresholded=cv2.adaptiveThreshold(cv2.GaussianBlur(gray,(5,5),0),255,cv2.ADAPTIVE_THRESH_GAUSSIAN_C,cv2.THRESH_BINARY_INV,41,9)
    summary=result_summary(score,n*points,pass_percentage)
    identity=decode_qr(image) or decode_qr(warped)
    return dict(identity=identity,rows=rows,counts=counts,score=round(score,3),maximum=n*points,alignment=round(alignment,3),version=VERSION,images=dict(markers=encode(marked),aligned=encode(warped),threshold=encode(thresholded),graded=encode(overlay)),**summary)
