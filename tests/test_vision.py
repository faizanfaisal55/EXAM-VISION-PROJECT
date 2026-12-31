import unittest,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import vision,server,cv2,numpy as np

def get_sheet(n=20,c=4,answers=None):
    return cv2.cvtColor(np.asarray(vision.sheet(n,c,answers=answers)),cv2.COLOR_RGB2BGR)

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
    def test_invalid_key(self):
        with self.assertRaises(ValueError):vision.evaluate(get_sheet(),['Z']*20)

if __name__=='__main__':unittest.main()
