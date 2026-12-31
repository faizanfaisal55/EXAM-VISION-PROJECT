"""ExamVision v2.0: board-grade optical mark recognition using classical OpenCV."""
import base64, itertools, io
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W,H=1000,1400
ANCHORS=np.float32([[65,65],[935,65],[935,1335],[65,1335]])
LETTERS="ABCDE"
VERSION="2.0.0"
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

def font(size,bold=False):
    try: return ImageFont.truetype("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf",size)
    except OSError: return ImageFont.load_default(size=size)

def sheet(n=20, choices=4, title="Computer Vision • Sample Exam", answers=None, name="", student_id=""):
    validate(n,choices)
    im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    for x,y in ANCHORS.astype(int): d.rectangle((x-22,y-22,x+22,y+22),fill="black")
    d.text((110,100),"EXAMVISION",font=font(42,True),fill="#10263b")
    for j,bit in enumerate(layout_bits(n,choices)):
        x=690+j*17
        d.rectangle((x-5,115,x+5,125),fill="black" if bit else "white",outline="black")
    d.text((110,160),title[:65],font=font(24),fill="#142d43")
    d.text((110,206),f"Name: {name or '________________________'}",font=font(22),fill="black")
    d.text((550,206),f"ID: {student_id or '____________'}",font=font(22),fill="black")
    d.text((110,252),f"{n} questions  |  {choices} choices  |  Fill one circle completely per question.",font=font(20),fill="black")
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

def sheet_bytes(n,choices,title,fmt="PNG"):
    buf=io.BytesIO(); sheet(n,choices,title).save(buf,format=fmt,resolution=120.0); return buf.getvalue()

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
    return dict(rows=rows,counts=counts,score=round(score,3),maximum=n*points,alignment=round(alignment,3),version=VERSION,images=dict(markers=encode(marked),aligned=encode(warped),threshold=encode(thresholded),graded=encode(overlay)),**summary)
