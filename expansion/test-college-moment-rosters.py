"""Offline test and fixture for official college Historic Moments lineups."""
import importlib.util,json,sys,unittest
from pathlib import Path
from collections import defaultdict
p=Path(__file__).with_name("import-historical-exhibition.py")
spec=importlib.util.spec_from_file_location("import_history",p)
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
EXPECTED={(2005,64):"Vince Young",(2005,134):"Matt Leinart",(2005,99):"Brady Quinn",(2006,115):"Jared Zabransky",(2006,61):"Paul Thompson",(2007,152):"Armanti Edwards",(2007,71):"Chad Henne",(2013,138):"AJ McCarron",(2013,140):"Nick Marshall",(2017,142):"Jake Fromm",(2017,61):"Baker Mayfield",(2017,138):"Jalen Hurts"}
def fixture():
    index=defaultdict(list);variants={}
    for s in mod.moment_college_rows():
        pool,raw,missing=mod.official_pool(s)
        players=mod.lineup(pool,s.get("preferred",[]),s.get("preferredSlots"))
        assert players and len(players)==24, s["team"]
        index[s["teamUid"]].append([s["year"],s["team"],"official-moment",players,s["source"]])
        if s["teamUid"]==138 and s["year"]==2017:
            variant=mod.lineup(pool,s["preferred"],{**s.get("preferredSlots",{}),"QB":"Tua Tagovailoa"})
            variants["college-2018-cfp-national-championship"]=[138,2017,s["team"],s["source"],variant]
    return {"index":index,"variants":variants}
class MomentRosters(unittest.TestCase):
    def test_all_twelve(self):
        data=fixture()
        seen=set()
        for uid,rows in data["index"].items():
            for year,name,kind,players,source in rows:
                seen.add((year,uid))
                self.assertTrue(source.startswith("https://"))
                self.assertEqual(len(set(p[0] for p in players)),24)
                self.assertEqual(mod.slug(players[0][1]+players[0][2]),mod.slug(EXPECTED[(year,uid)]))
                if year==2013 and uid==138:self.assertNotIn("blakebarnett",[mod.slug(p[1]+p[2]) for p in players])
                if year==2007 and uid==152:self.assertEqual("Julian Rauch"," ".join(players[22][1:3]))
        self.assertEqual(seen,set(EXPECTED))
        self.assertEqual("Tua Tagovailoa"," ".join(data["variants"]["college-2018-cfp-national-championship"][4][0][1:3]))
    def test_source_priority(self):
        from collections import Counter
        index=defaultdict(list,{138:[[2013,"Alabama","cfbd",[]]]});counts=Counter({2013:1})
        rec=fixture()["index"][138][0]
        self.assertEqual(rec[0],2013)
        mod.put_lineup(index,counts,138,rec)
        self.assertEqual(index[138],[rec]);self.assertEqual(counts[2013],1)
if __name__=="__main__":
    if "--fixture" in sys.argv: print(json.dumps(fixture()))
    else:unittest.main()
