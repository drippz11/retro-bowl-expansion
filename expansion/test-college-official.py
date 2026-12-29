"""Regression checks for the official school roster archive importer. No network."""
import importlib.util
from pathlib import Path

path = Path(__file__).with_name("import-college-official.py")
spec = importlib.util.spec_from_file_location("official", path)
M = importlib.util.module_from_spec(spec)
spec.loader.exec_module(M)

PAGE = '''<title>2015 Football Roster - Example</title>
<li class="sidearm-roster-player" data-player-id="1">
 <div class="sidearm-roster-player-position"><span class="text-bold"> DB </span>
 <span class="sidearm-roster-player-weight">190 lbs</span></div>
 <div class="sidearm-roster-player-name"><span class="sidearm-roster-player-jersey-number"> 7 </span>
 <p><h3><a href="/x">Jordan Example</a></h3></p></div>
 <div class="sidearm-roster-player-class-hometown">
 <span class="sidearm-roster-player-academic-year hide-on-large">R-Jr.</span>
 <span class="sidearm-roster-player-hometown">Example, Mich.</span></div>
</li>'''
rows = M.parse_page(PAGE, 2015, "Example", "https://example.org/roster/2015")
assert len(rows["players"]) == 1
first, last, pos, cls, jersey = rows["players"][0][:5]
assert (first, last, pos, cls, jersey) == ("Jordan", "Example", "DB", "R-Jr.", "7")
try:
    M.parse_page(PAGE, 2016, "Example", "https://example.org/roster/2016")
    raise AssertionError("Wrong-season page must be rejected")
except ValueError:
    pass

cache = Path(__file__).with_name("official-college-rosters.json")
import json
data = json.loads(cache.read_text(encoding="utf-8"))
assert len(data["sources"]) >= 23 and any(s["division"] == "D2" for s in data["sources"])
assert all(any(s["team"] == name for s in data["sources"]) for name in [
    "Colorado Mines", "Slippery Rock", "Shepherd", "Minnesota State",
    "Lenoir-Rhyne", "Ouachita Baptist", "Harding", "West Florida",
    "CSU Pueblo", "Minnesota Duluth", "Augustana", "Emporia State",
    "Washburn", "Central Washington", "Ashland", "Wayne State",
    "Missouri Western", "Nebraska-Kearney"])
assert len(data["seasons"]) >= 330
assert all(season["source"].startswith("https://") for season in data["seasons"])
assert all(len(season["players"]) > 0 for season in data["seasons"])
assert all(len(p) >= 4 and p[0] and p[1] and p[2] for season in data["seasons"] for p in season["players"])
print("Official school roster archive checks passed:", len(data["seasons"]), "school-seasons")
