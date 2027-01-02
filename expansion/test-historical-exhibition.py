"""Regression checks for historical college school-name matching. No network."""
import importlib.util
from pathlib import Path

path = Path(__file__).with_name("import-historical-exhibition.py")
spec = importlib.util.spec_from_file_location("import_historical_exhibition", path)
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

# Source (NCAA / CFBD) names and the native school name each must resolve to.
PAIRS = [
    ("Arizona St", "Arizona State"),
    ("Michigan St", "Michigan State"),
    ("Michigan State", "Michigan St"),
    ("Pittsburgh", "Pitt"),
    ("Southern California", "USC"),
    ("Miami FL", "Miami"),
    ("Miami (OH)", "Miami (OH)"),
    ("Alcorn", "Alcorn State"),
    ("Central Conn. St.", "Central Connecticut"),
    ("Central Connecticut", "Central Conn. St"),
    ("East Tennessee St", "ETSU"),
    ("Southeast Mo. St.", "Southeast Missouri State"),
    ("North Carolina A&T", "NC A&T"),
    ("Prairie View", "Prairie View A&M"),
    ("UIW", "Incarnate Word"),
    ("SFA", "Stephen F. Austin"),
    ("UNI", "Northern Iowa"),
    ("ULM", "UL Monroe"),
    ("NIU", "Northern Illinois"),
    ("Fla. Atlantic", "Florida Atlantic"),
    ("St. Thomas MN", "St. Thomas"),
    ("West Ga.", "West Georgia"),
    ("Fresno St", "Fresno State"),
]
DISTINCT = [
    ("Miami", "Miami (OH)"),
    ("Missouri State", "Missouri S&T"),
    ("Albany", "Albany State"),
    ("Delaware", "Delaware St"),
    ("Post", "Pitt"),
    ("Central Michigan", "Central Connecticut"),
]

for source, native in PAIRS:
    assert m.school_key(source) == m.school_key(native), (source, native, m.school_key(source), m.school_key(native))
for a, b in DISTINCT:
    assert m.school_key(a) != m.school_key(b), (a, b, m.school_key(a))
for key, value in m.SCHOOL_ALIASES.items():
    assert m.school_key(key) == m.school_key(value), (key, value, m.school_key(key), m.school_key(value))

# Early official roster positions and class years feed historical draft classes.
assert m.pos("LC") == "DB" and m.pos("PNT") == "P"
assert m.PRO_POS[m.pos("SS")] == "S" and m.PRO_POS[m.pos("OT")] == "OL" and m.PRO_POS[m.pos("NT")] == "DL"
assert m.age("Jr.") == 20 and m.age("R-Sr.") == 21 and m.age("5th") == 22

# Draft-class collector: upperclassmen only, valid pro positions, source priority.
pool = {
    "p1": ["p1", "Rex", "Grossman", "QB", 20],
    "p2": ["p2", "Too", "Young", "QB", 19],
    "p3": ["p3", "Bad", "Position", "XX", 21],
    "p4": ["p4", "Old", "Senior", "OT", 21],
}
draft = {}
m.add_draft_class(draft, 1, 2002, "https://school.example/2002", pool, 2)
row = draft[(1, 2002)]
assert set(row["players"]) == {"p1", "p4"}
assert row["players"]["p4"][3] == "OL" and row["players"]["p4"][4] == 21
m.add_draft_class(draft, 1, 2002, "https://cfbd.example/2002", {"n1": ["n1", "Lower", "Priority", "QB", 22], "n2": ["n2", "Also", "Lower", "WR", 21]}, 3)
assert set(draft[(1, 2002)]["players"]) == {"p1", "p4"}, "a lower-priority source must not replace"
m.add_draft_class(draft, 1, 2002, "https://ncaa.example/2002", {"c1": ["c1", "Higher", "Priority", "QB", 21]}, 1)
assert set(draft[(1, 2002)]["players"]) == {"c1"}, "a higher-priority source replaces"
m.add_draft_class(draft, 1, 2002, "https://ncaa.example/2002", {"c1": ["c1", "Higher", "Priority", "QB", 21], "c2": ["c2", "Second", "Player", "WR", 22]}, 1)
assert set(draft[(1, 2002)]["players"]) == {"c1", "c2"}, "same priority keeps the source with more eligible players"
m.add_draft_class(draft, 2, 2002, "http://insecure.example/2002", pool, 2)
assert (2, 2002) not in draft, "sources must be HTTPS archives"

# CFBD rows without a class label infer class from first fetched appearance.
rosters = {
    2009: {"x": {"a": ["cfbd:a", "Old", "Player", "QB", 20]}},
    2012: {"x": {
        "a": ["cfbd:a", "Old", "Player", "QB", 20],
        "b": ["cfbd:b", "Frosh", "Guy", "WR", 20],
        "c": ["cfbd:c", "Explicit", "Guy", "RB", 20],
    }},
}
classes = {2009: {"cfbd:a": None}, 2012: {"cfbd:a": None, "cfbd:b": None, "cfbd:c": 21}}
inferred = dict(m.cfbd_draft_pools(rosters, classes, {"x": (1, "Example")})[2012])[1]
assert inferred["cfbd:a"][4] == 21, "fourth-year player is a senior"
assert inferred["cfbd:b"][4] == 18, "first-year player is a freshman"
assert inferred["cfbd:c"][4] == 21, "explicit class label wins"

import json
import tempfile
with tempfile.TemporaryDirectory() as tmp:
    index = m.write_draft_classes(Path(tmp), draft, {1: "Florida"}, {1: "FBS"})
    assert index == {"2002": {"schools": 1, "players": 2}}
    data = json.loads((Path(tmp) / "historical-draft-cfb" / "cfb-class-2002.json").read_text(encoding="utf-8"))
    school = data["schools"][0]
    assert data["year"] == 2002 and school["uid"] == 1 and school["name"] == "Florida"
    assert school["level"] == "p4" and school["source"] == "https://ncaa.example/2002"
    assert school["players"] == [["Higher", "Priority", "QB", 21], ["Second", "Player", "WR", 22]]
    assert json.loads((Path(tmp) / "historical-draft-cfb" / "index.json").read_text(encoding="utf-8"))["years"] == index

# The official cache preserves early FBS seasons that feed 1998-2008 classes.
cache = Path(__file__).with_name("official-college-rosters.json")
data = json.loads(cache.read_text(encoding="utf-8"))
fbs_years = {}
for season in data["seasons"]:
    if season["division"] == "FBS":
        fbs_years[season["year"]] = fbs_years.get(season["year"], 0) + 1
for year in range(1998, 2009):
    assert fbs_years.get(year, 0) >= 20, (year, fbs_years.get(year, 0))
for team in ["Air Force", "Florida", "Michigan"]:
    src = next(s for s in data["sources"] if s["division"] == "FBS" and s["team"] == team)
    assert 1998 in src["seasons"] and 2008 in src["seasons"], team

print("Historical exhibition school matching checks passed:", len(PAIRS) + len(DISTINCT) + len(m.SCHOOL_ALIASES))
