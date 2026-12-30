import importlib.util,tempfile,unittest,json
from pathlib import Path
p=Path(__file__).with_name("import-cfb-century.py");spec=importlib.util.spec_from_file_location("century",p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class Century(unittest.TestCase):
    def test_archive(self):
        with tempfile.TemporaryDirectory() as d:
            out=Path(d);index=m.build(p.parent.parent/"century-of-college-football-main.zip",out)
            self.assertEqual(index["rawRows"],68313);self.assertEqual(index["uniqueGames"],68312)
            self.assertEqual(len(index["seasons"]),101)
            conferences=index["seasons"][2009]["conferences"]
            sec=next(v for k,v in conferences.items() if k.lower().startswith("sec") or k.lower().startswith("southeastern"))
            self.assertEqual(len(sec),12)
            self.assertNotIn("Texas",sec);self.assertNotIn("Oklahoma",sec)
            self.assertEqual(len(json.loads((out/"cfb-century/2009.json").read_text())["games"]),index["seasons"][2009]["games"])
            self.assertIn("MIT License",(out/"cfb-century/LICENSE.txt").read_text())
if __name__=="__main__":unittest.main()
