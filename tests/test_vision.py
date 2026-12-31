import unittest,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools"))
import vision,server,cv2,numpy as np
from digit_synth import render_digit

def get_sheet(n=20,c=4,answers=None,**kw):
    return cv2.cvtColor(np.asarray(vision.sheet(n,c,answers=answers,**kw)),cv2.COLOR_RGB2BGR)

def write_roll(im,roll,seed=5,holdout=False):
    """Paste synthetic handwritten digits into the roll boxes of a sheet."""
    rng=np.random.default_rng(seed); out=im.copy()
    for i,ch in enumerate(roll):
        x,y,w,h=vision.roll_box_rect(i)
        digit=cv2.resize(render_digit(int(ch),rng,holdout=holdout),(w-10,h-10))
        patch=out[y+5:y+h-5,x+5:x+w-5]
        out[y+5:y+h-5,x+5:x+w-5]=np.minimum(patch,cv2.cvtColor(digit,cv2.COLOR_GRAY2BGR))
    return out

class VisionTests(unittest.TestCase):
    def test_demo(self):
        r=vision.evaluate(get_sheet(answers=server.DEMO_ANS),server.DEMO_KEY)
        self.assertEqual(r['counts'],dict(correct=16,incorrect=2,blank=1,multiple=1,review=0))
        self.assertEqual(r['score'],16)
    def test_rotation(self):
        im=cv2.rotate(get_sheet(answers=server.DEMO_ANS),cv2.ROTATE_90_CLOCKWISE)
        self.assertEqual(vision.evaluate(im,server.DEMO_KEY)['score'],16)
    def test_perspective(self):
        im=get_sheet(answers=server.DEMO_ANS)
        src=np.float32([[0,0],[999,0],[999,1399],[0,1399]])
        dst=np.float32([[110,80],[985,130],[1070,1480],[35,1390]])
        transform=cv2.getPerspectiveTransform(src,dst)
        im=cv2.warpPerspective(im,transform,(1120,1540),borderValue=(230,230,230))
        im=cv2.GaussianBlur(im,(5,5),.8)
        self.assertEqual(vision.evaluate(im,server.DEMO_KEY)['score'],16)
    def test_five_options_max(self):
        key=list('ABCDE'*10)
        result=vision.evaluate(get_sheet(50,5,key),key,5,2,.5)
        self.assertEqual(result['score'],100)
    def test_blank(self):
        self.assertEqual(vision.evaluate(get_sheet(),server.DEMO_KEY)['counts']['blank'],20)
    def test_negative_marking(self):
        r=vision.evaluate(get_sheet(answers=server.DEMO_ANS),server.DEMO_KEY,4,2,.5)
        self.assertEqual(r['score'],31)
    def test_wrong_layout(self):
        # Completely unrelated input must fail closed.
        with self.assertRaises(ValueError):vision.evaluate(np.full((1000,800,3),255,np.uint8),server.DEMO_KEY)
    def test_wrong_template_configuration(self):
        with self.assertRaises(ValueError):vision.evaluate(get_sheet(20,4),list("ABCD"*4),4)
    def test_grade_bands(self):
        cases={100:'A+',90:'A+',89.9:'A',80:'A',70:'B',60:'C',50:'D',33:'E',32.9:'F',0:'F',-5:'F'}
        for pct,grade in cases.items():self.assertEqual(vision.grade_for_percentage(pct),grade)
    def test_result_summary_pass_fail(self):
        demo=vision.result_summary(16,20)
        self.assertEqual(demo,dict(percentage=80.0,grade='A',passed=True,status='Pass',pass_percentage=33.0))
        self.assertEqual(vision.result_summary(6,20)['status'],'Fail')   # 30% < 33% default
        self.assertEqual(vision.result_summary(7,20)['status'],'Pass')   # 35% >= 33% default
        self.assertEqual(vision.result_summary(7,20,pass_percentage=40)['status'],'Fail')
        with self.assertRaises(ValueError):vision.result_summary(1,0)
        with self.assertRaises(ValueError):vision.result_summary(1,20,pass_percentage=101)
    def test_evaluate_board_fields(self):
        r=vision.evaluate(get_sheet(answers=server.DEMO_ANS),server.DEMO_KEY)
        self.assertEqual((r['percentage'],r['grade'],r['status'],r['passed'],r['pass_percentage']),
                         (80.0,'A','Pass',True,33.0))
        strict=vision.evaluate(get_sheet(answers=server.DEMO_ANS),server.DEMO_KEY,pass_percentage=85)
        self.assertEqual((strict['status'],strict['passed'],strict['grade']),('Fail',False,'A'))
        blank=vision.evaluate(get_sheet(),server.DEMO_KEY)
        self.assertEqual((blank['percentage'],blank['grade'],blank['status']),(0.0,'F','Fail'))
        with self.assertRaises(ValueError):
            vision.evaluate(get_sheet(),server.DEMO_KEY,pass_percentage=-1)
    def test_qr_identity_roundtrip(self):
        im=cv2.cvtColor(np.asarray(vision.sheet(20,4,"Physics",answers=server.DEMO_ANS,
            name="Ali Raza",student_id="1042",qr=True)),cv2.COLOR_RGB2BGR)
        identity=vision.decode_qr(im)
        self.assertEqual((identity["student_id"],identity["name"]),("1042","Ali Raza"))
        r=vision.evaluate(im,server.DEMO_KEY)
        self.assertEqual(r["score"],16)
        self.assertEqual(r["identity"]["student_id"],"1042")
    def test_no_qr_identity_is_none(self):
        r=vision.evaluate(get_sheet(answers=server.DEMO_ANS),server.DEMO_KEY)
        self.assertIsNone(r["identity"])
        self.assertEqual(r["score"],16)
    def test_qr_payload_parsing(self):
        self.assertIsNone(vision.parse_qr_payload("https://example.com"))
        self.assertIsNone(vision.parse_qr_payload(""))
        parsed=vision.parse_qr_payload(vision.qr_payload("7","A|B","Exam"))
        self.assertEqual((parsed["student_id"],parsed["name"]),("7","A/B"))
    def test_dmc_aggregate(self):
        def rec(roll,name,subject,score,date="2026-01-01"):
            return dict(student_id=roll,name=name,subject=subject,exam=subject,score=score,
                        maximum=20,percentage=score*5,grade=vision.grade_for_percentage(score*5),
                        passed=score*5>=33,status="Pass" if score*5>=33 else "Fail",date=date,
                        class_level="Class 10")
        rows=vision.dmc_aggregate([
            rec("1001","Ali","English",18),rec("1001","Ali","Math",6),
            rec("1002","Fatima","English",16),rec("1002","Fatima","Math",17),
            rec("1001","Ali","English",10,date="2025-01-01"),  # older, must be replaced
            rec("1003","Usman","English",19),                   # missing Math
        ])
        self.assertEqual([r["student_id"] for r in rows],["1003","1002","1001"])
        ali=rows[2]
        self.assertEqual((ali["obtained"],ali["total"],ali["percentage"]), (24,40,60.0))
        self.assertEqual(ali["grade"],"C")
        self.assertFalse(ali["all_subjects_passed"])  # Math 30% fails
        self.assertEqual(rows[0]["subject_count"],1)
        self.assertEqual(rows[0]["position"],1)
    def test_handwritten_roll_ocr(self):
        for roll,seed in [("104269",5),("778812",11),("305914",23)]:
            im=write_roll(get_sheet(answers=server.DEMO_ANS),roll,seed=seed)
            r=vision.evaluate(im,server.DEMO_KEY)
            self.assertEqual(r["score"],16)
            self.assertEqual(r["roll_ocr"]["roll"],roll)
            self.assertEqual(r["identity"]["student_id"],roll)
            self.assertEqual(r["identity"]["source"],"ocr")
            self.assertGreater(r["roll_ocr"]["confidence"],0.6)
            self.assertEqual(len(r["roll_ocr"]["digits"]),6)
            self.assertTrue(all(d["thumbnail"].startswith("data:image") for d in r["roll_ocr"]["digits"]))
    def test_roll_ocr_short_roll_and_blank_boxes(self):
        im=write_roll(get_sheet(answers=server.DEMO_ANS),"1042",seed=7)
        r=vision.evaluate(im,server.DEMO_KEY)
        self.assertEqual(r["roll_ocr"]["roll"],"1042")   # trailing blanks trimmed
        blank=vision.evaluate(get_sheet(answers=server.DEMO_ANS),server.DEMO_KEY)
        self.assertEqual(blank["roll_ocr"]["roll"],"")
        self.assertTrue(all(d["blank"] for d in blank["roll_ocr"]["digits"]))
        self.assertIsNone(blank["identity"])
        self.assertEqual(blank["score"],16)
    def test_old_sheet_without_roll_boxes_unaffected(self):
        r=vision.evaluate(get_sheet(answers=server.DEMO_ANS,roll_boxes=0),server.DEMO_KEY)
        self.assertIsNone(r["roll_ocr"])
        self.assertIsNone(r["identity"])
        self.assertEqual(r["score"],16)
    def test_qr_wins_over_handwritten_roll(self):
        im=get_sheet(answers=server.DEMO_ANS,name="Ali Raza",student_id="1042",qr=True)
        im=write_roll(im,"999999",seed=13)
        r=vision.evaluate(im,server.DEMO_KEY)
        self.assertEqual(r["identity"]["source"],"qr")
        self.assertEqual(r["identity"]["student_id"],"1042")
        self.assertEqual(r["roll_ocr"]["roll"],"999999")  # OCR still reported
    def test_roll_box_counts(self):
        for count in (4,8):
            im=write_roll(get_sheet(answers=server.DEMO_ANS,roll_boxes=count),
                          "12345678"[:count],seed=17)
            r=vision.evaluate(im,server.DEMO_KEY)
            self.assertEqual(r["roll_ocr"]["boxes"],count)
            self.assertEqual(r["roll_ocr"]["roll"],"12345678"[:count])
        with self.assertRaises(ValueError):vision.sheet(roll_boxes=3)
    def test_invalid_key(self):
        with self.assertRaises(ValueError):vision.evaluate(get_sheet(),['Z']*20)

if __name__=='__main__':unittest.main()
