import sys,threading,unittest,json,urllib.request
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from server import Handler,ThreadingHTTPServer

class HTTPTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
        cls.thread=threading.Thread(target=cls.server.serve_forever,daemon=True);cls.thread.start()
        cls.url=f"http://127.0.0.1:{cls.server.server_port}"
    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown();cls.server.server_close()
    def get(self,path):return urllib.request.urlopen(self.url+path)
    def test_dashboard(self):
        self.assertIn(b"Grade answer sheets",self.get("/").read())
        self.assertIn(b"function renderResult",self.get("/app.js").read())
    def test_demo_api(self):
        d=json.load(self.get("/api/demo"))
        req=urllib.request.Request(self.url+"/api/grade",data=json.dumps({"image":d["image"],"key":d["key"],"choices":4}).encode(),headers={"Content-Type":"application/json"})
        result=json.load(urllib.request.urlopen(req))
        self.assertEqual(result["score"],16)
        self.assertEqual(len(result["rows"]),20)
        self.assertTrue(result["images"]["graded"].startswith("data:image/jpeg"))
    def test_template(self):
        self.assertTrue(self.get("/api/template?n=20&choices=4&format=pdf").read().startswith(b"%PDF"))
        self.assertTrue(self.get("/api/template?n=50&choices=5&format=png").read().startswith(b"\x89PNG"))
    def test_updated_ui_and_runtime(self):
        html=self.get("/").read()
        self.assertIn(b"Upload the correct answer key",html)
        self.assertIn(b"100 student sheets",html)
        self.assertIn(b"EXAMVISION_PYTHON=true",self.get("/runtime.js").read())
        self.assertTrue(self.get("/samples/sample-answer-key.png").read().startswith(b"\x89PNG"))
    def test_uploaded_key(self):
        import base64
        img=self.get("/samples/sample-answer-key.png").read()
        data={"image":"data:image/png;base64,"+base64.b64encode(img).decode(),"key":["A"]*20,"choices":4}
        request=urllib.request.Request(self.url+"/api/grade",data=json.dumps(data).encode(),headers={"Content-Type":"application/json"})
        r=json.load(urllib.request.urlopen(request))
        self.assertEqual([row["answer"] for row in r["rows"]],list("ABCD"*5))
        self.assertEqual(r["counts"]["blank"]+r["counts"]["review"]+r["counts"]["multiple"],0)
    def test_meta_endpoint(self):
        meta=json.load(self.get("/api/meta"))
        self.assertEqual(meta["version"],"4.3.0")
        self.assertEqual(meta["default_pass_percentage"],33.0)
        self.assertEqual(meta["grade_bands"][0],{"minimum":90,"grade":"A+"})
        self.assertEqual(meta["max_batch"],100)
    def test_grade_board_fields(self):
        d=json.load(self.get("/api/demo"))
        req=urllib.request.Request(self.url+"/api/grade",data=json.dumps({"image":d["image"],"key":d["key"],"choices":4}).encode(),headers={"Content-Type":"application/json"})
        result=json.load(urllib.request.urlopen(req))
        self.assertEqual((result["percentage"],result["grade"],result["status"],result["passed"]),(80.0,"A","Pass",True))
        req=urllib.request.Request(self.url+"/api/grade",data=json.dumps({"image":d["image"],"key":d["key"],"choices":4,"pass_percentage":85}).encode(),headers={"Content-Type":"application/json"})
        strict=json.load(urllib.request.urlopen(req))
        self.assertEqual((strict["status"],strict["pass_percentage"]),("Fail",85.0))
    def test_board_ui_present(self):
        html=self.get("/").read()
        for marker in [b"Board / Institution name",b"Exam centre code",b"Pass percentage",
                       b"Gazette / Merit list",b"Grade distribution",b"v4.3",
                       b"Dashboard",b"Student roster",b"Exam profile",b"Create key manually",
                       b"Position holders",b"Settings",b"manifest.webmanifest",b"app-v3.js"]:
            self.assertIn(marker,html)
    def test_v3_assets(self):
        self.assertIn(b"ExamVisionV3",self.get("/app-v3.js").read())
        self.assertIn(b"examvision-v4",self.get("/sw.js").read())
        self.assertIn(b'"short_name": "ExamVision"',self.get("/manifest.webmanifest").read())
        self.assertIn(b"<svg",self.get("/favicon.svg").read())
    def test_v4_ui_and_assets(self):
        html=self.get("/").read()
        for marker in [b"Scan with camera",b"DMC (All subjects)",b"Detailed Marks Certificate",
                       b"langToggle",b"templateQr",b"Per-student QR sheets",b"app-v4.js",
                       b"templateRollBoxes",b"Handwritten roll number boxes",b"identityNote",
                       b"Notifications",b"notifList",b"notifBell",b"Mark all read",
                       b"Browser notifications",b"settingNotifications",
                       "اردو".encode()]:
            self.assertIn(marker,html)
        self.assertNotIn(b"Review queue",html)
        v3=self.get("/app-v3.js").read()
        for marker in [b"renderNotifications",b"examvision-notifications-v43",b"requestPermission"]:
            self.assertIn(marker,v3)
        v4=self.get("/app-v4.js").read()
        for marker in [b"getUserMedia",b"locateMarkers",b"dmcAggregate",b"applyLanguage"]:
            self.assertIn(marker,v4)
        self.assertIn(b"qr code generator",self.get("/vendor/qrcode.js").read()[:200].lower())
    def test_identity_endpoint_and_qr_template(self):
        import base64,vision
        png=vision.sheet_bytes(20,4,"Physics","PNG",name="Ali Raza",student_id="1042",qr=True)
        data={"image":"data:image/png;base64,"+base64.b64encode(png).decode()}
        req=urllib.request.Request(self.url+"/api/identity",data=json.dumps(data).encode(),
            headers={"Content-Type":"application/json"})
        identity=json.load(urllib.request.urlopen(req))["identity"]
        self.assertEqual((identity["student_id"],identity["name"]),("1042","Ali Raza"))
        self.assertTrue(self.get("/api/template?n=20&choices=4&format=png&qr=1&name=Ali&student_id=1042").read().startswith(b"\x89PNG"))
    def test_invalid(self):
        req=urllib.request.Request(self.url+"/api/grade",data=b'{"image":"broken","key":["A"]}',headers={"Content-Type":"application/json"})
        with self.assertRaises(urllib.error.HTTPError) as context:urllib.request.urlopen(req)
        self.assertEqual(context.exception.code,400)

if __name__=="__main__":unittest.main()
