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

print("Historical exhibition school matching checks passed:", len(PAIRS) + len(DISTINCT) + len(m.SCHOOL_ALIASES))
