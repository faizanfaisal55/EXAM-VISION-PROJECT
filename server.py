"""ExamVision v4.1 local server. Run: python server.py. No cloud API or database required."""
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
import json, urllib.parse, webbrowser, threading, argparse, mimetypes
import vision
import cv2
import numpy as np

ROOT=Path(__file__).resolve().parent
DEMO_KEY=list("ABCDABCDABCDABCDABCD")
DEMO_ANS=list(DEMO_KEY)
DEMO_ANS[2]="D"; DEMO_ANS[6]=""; DEMO_ANS[10]="AC"; DEMO_ANS[15]="A"

class Handler(BaseHTTPRequestHandler):
    def send_data(self,body,mime,status=200,extra=None):
        self.send_response(status); self.send_header("Content-Type",mime);self.send_header("Content-Length",str(len(body)));self.send_header("X-Content-Type-Options","nosniff")
        if extra:
            for k,v in extra.items():self.send_header(k,v)
        self.end_headers();self.wfile.write(body)
    def json(self,obj,status=200):self.send_data(json.dumps(obj).encode(),"application/json",status)
    def do_GET(self):
        url=urllib.parse.urlparse(self.path); q=urllib.parse.parse_qs(url.query)
        try:
            if url.path=="/api/template":
                n=int(q.get("n",[20])[0]); choices=int(q.get("choices",[4])[0]);title=q.get("title",["Computer Vision Exam"])[0];fmt=q.get("format",["pdf"])[0].lower()
                if fmt not in ("png","pdf"):raise ValueError("Unsupported format.")
                self.send_data(vision.sheet_bytes(n,choices,title,fmt.upper(),name=q.get("name",[""])[0][:60],student_id=q.get("student_id",[""])[0][:30],qr=q.get("qr",["0"])[0] in ("1","true","yes"),roll_boxes=int(q.get("roll_boxes",[vision.ROLL_BOXES_DEFAULT])[0])),"application/pdf" if fmt=="pdf" else "image/png",extra={"Content-Disposition":f'attachment; filename="ExamVision_Answer_Sheet.{fmt}"'})
            elif url.path=="/api/meta":
                self.json({"name":"ExamVision","version":vision.VERSION,
                           "default_pass_percentage":vision.DEFAULT_PASS_PERCENTAGE,
                           "grade_bands":[{"minimum":m,"grade":g} for m,g in vision.GRADE_BANDS],
                           "max_batch":100,"questions":[5,50],"choices":[4,5],
                           "features":["camera-scan","qr-identity","handwritten-roll-ocr","urdu-ui","multi-subject-dmc","gazette","analytics"]})
            elif url.path=="/api/demo":
                im=vision.sheet(20,4,"Computer Vision • Sample Exam",DEMO_ANS,"Demo Student","BAI-001")
                self.json({"image":vision.encode(cv2.cvtColor(np.asarray(im),cv2.COLOR_RGB2BGR)),"key":DEMO_KEY,"name":"Demo Student","student_id":"BAI-001"})
            elif url.path=="/runtime.js":
                self.send_data(b"window.EXAMVISION_PYTHON=true;", "application/javascript")
            else:
                requested = urllib.parse.unquote(url.path).lstrip("/") or "index.html"
                web_root = (ROOT/"web").resolve()
                asset = (web_root/requested).resolve()
                if not asset.is_relative_to(web_root) or not asset.is_file():
                    self.json({"error":"Not found"},404)
                else:
                    content_type = mimetypes.guess_type(asset.name)[0] or "application/octet-stream"
                    if asset.suffix==".js":content_type="application/javascript"
                    self.send_data(asset.read_bytes(),content_type)
        except (ValueError,TypeError) as e:self.json({"error":str(e)},400)
    def do_POST(self):
        try:
            if self.path not in ("/api/grade","/api/identity"):self.json({"error":"Not found"},404);return
            size=int(self.headers.get("Content-Length",0))
            if not 0<size<=28_000_000:raise ValueError("Request too large or empty.")
            data=json.loads(self.rfile.read(size))
            if self.path=="/api/identity":
                self.json({"identity":vision.decode_qr(vision.decode(data["image"]))});return
            result=vision.evaluate(vision.decode(data["image"]),data["key"],int(data.get("choices",4)),float(data.get("points",1)),float(data.get("penalty",0)),float(data.get("threshold",.44)),float(data.get("pass_percentage",vision.DEFAULT_PASS_PERCENTAGE)))
            self.json(result)
        except (ValueError,KeyError,TypeError,cv2.error) as e:self.json({"error":str(e)},400)
        except Exception:
            self.json({"error":"Grading failed unexpectedly. Check image and settings."},500)

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--port",type=int,default=8000);p.add_argument("--no-browser",action="store_true");args=p.parse_args()
    server=ThreadingHTTPServer(("127.0.0.1",args.port),Handler)
    url=f"http://127.0.0.1:{args.port}";print(f"ExamVision running: {url}",flush=True)
    if not args.no_browser:threading.Timer(.8,lambda:webbrowser.open(url)).start()
    try:server.serve_forever()
    except KeyboardInterrupt:server.server_close()
