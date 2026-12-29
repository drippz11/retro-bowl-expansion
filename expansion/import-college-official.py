"""Fetch and normalize official school football roster archives.

Sidearm roster pages are the only open source found with full Division II
rosters (names, positions, class, jersey, hometown) for past seasons. Only
pages whose title matches the requested season are accepted; sites otherwise
serve the current roster for missing years. Output is a compact cache that the
main historical importer merges at build time, so builds do not depend on
school websites.

Usage: python3 expansion/import-college-official.py --fetch --output expansion/official-college-rosters.json
"""
import argparse, html, json, re, time, unicodedata, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

# Verified public roster archives (school -> URL template, seasons checked).
SOURCES = {
    "Hillsdale": ("https://hillsdalechargers.com/sports/football/roster/%d",
        [2008, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Grand Valley State": ("https://gvsulakers.com/sports/football/roster/%d",
        [2006, 2007, 2009, 2010, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Northwest Missouri State": ("https://bearcatsports.com/sports/football/roster/%d",
        [2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Valdosta State": ("https://vstateblazers.com/sports/football/roster/%d",
        [2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Pittsburg State": ("https://pittstategorillas.com/sports/football/roster/%d",
        [2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Colorado Mines": ("https://minesathletics.com/sports/football/roster/%d",
        [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Slippery Rock": ("https://rockathletics.com/sports/football/roster/%d",
        [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Shepherd": ("https://shepherdrams.com/sports/football/roster/%d",
        [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Minnesota State": ("https://msumavericks.com/sports/football/roster/%d",
        [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Lenoir-Rhyne": ("https://lrbears.com/sports/football/roster/%d",
        [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Ouachita Baptist": ("https://obutigers.com/sports/football/roster/%d",
        [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Harding": ("https://hardingsports.com/sports/football/roster/%d",
        [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "West Florida": ("https://goargos.com/sports/football/roster/%d",
        [2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "CSU Pueblo": ("https://gothunderwolves.com/sports/football/roster/%d",
        [2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Minnesota Duluth": ("https://umdbulldogs.com/sports/football/roster/%d",
        [2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Augustana": ("https://goaugie.com/sports/football/roster/%d",
        [2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Emporia State": ("https://esuhornets.com/sports/football/roster/%d",
        [2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Washburn": ("https://wusports.com/sports/football/roster/%d",
        [2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Central Washington": ("https://wildcatsports.com/sports/football/roster/%d",
        [2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Ashland": ("https://goashlandeagles.com/sports/football/roster/%d",
        [2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Wayne State": ("https://wsuathletics.com/sports/football/roster/%d",
        [2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Missouri Western": ("https://gogriffons.com/sports/football/roster/%d",
        [2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
    "Nebraska-Kearney": ("https://lopers.com/sports/football/roster/%d",
        [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]),
}
DIVISION = "D2"

def clean(s):
    s = html.unescape(re.sub(r"<[^>]+>", " ", s or ""))
    return re.sub(r"\s+", " ", s).strip()

def slug(s):
    return re.sub(r"[^a-z0-9]+", "", unicodedata.normalize("NFKD", s).lower())

def parse_page(page, year, team, url):
    if not re.search(r"\b%d\s+Football\s+Roster\b" % year, page, re.I):
        raise ValueError("page season does not match %d" % year)
    players = []
    for block in re.findall(r'<li class="sidearm-roster-player".*?</li>', page, re.S):
        pos_m = re.search(r'sidearm-roster-player-position[^>]*>\s*<span class="text-bold">(.*?)</span>', block, re.S)
        name_m = re.search(r'sidearm-roster-player-name.*?<a[^>]*>(.*?)</a>', block, re.S)
        jersey_m = re.search(r'sidearm-roster-player-jersey-number">(.*?)</span>', block, re.S)
        class_m = re.search(r'sidearm-roster-player-academic-year[^>]*>(.*?)</span>', block, re.S)
        ht_m = re.search(r'sidearm-roster-player-height">(.*?)</span>', block, re.S)
        wt_m = re.search(r'sidearm-roster-player-weight">(.*?)</span>', block, re.S)
        home_m = re.search(r'sidearm-roster-player-hometown">(.*?)</span>', block, re.S)
        pos = clean(pos_m.group(1)) if pos_m else ""
        name = clean(name_m.group(1)) if name_m else ""
        if not pos or not name or len(name) > 70:
            continue
        parts = name.split()
        if len(parts) < 2:
            continue
        first, last = parts[0], " ".join(parts[1:])
        if len(first) > 40 or len(last) > 40:
            continue
        players.append([first, last, pos,
            clean(class_m.group(1)) if class_m else "",
            clean(jersey_m.group(1)) if jersey_m else "",
            clean(ht_m.group(1)) if ht_m else "",
            clean(wt_m.group(1)) if wt_m else "",
            clean(home_m.group(1)) if home_m else ""])
    if not players:
        raise ValueError("no roster players parsed")
    return {"year": year, "team": team, "division": DIVISION, "source": url, "players": players}

def fetch_one(job):
    team, template, year = job
    url = template % year
    for attempt in range(2):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "RetroBowlExpansion/1.0 (historical roster archive import)"})
            with urllib.request.urlopen(req, timeout=45) as r:
                page = r.read().decode("utf-8", "replace")
            return parse_page(page, year, team, url), None
        except Exception as exc:
            if attempt == 1:
                return None, {"team": team, "year": year, "source": url, "error": str(exc)[:200]}
            time.sleep(1)

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--fetch", action="store_true")
    p.add_argument("--output", type=Path, required=True)
    a = p.parse_args()
    if not a.fetch:
        p.error("Use --fetch to refresh the official roster cache")
    jobs = [(team, template, year) for team, (template, years) in SOURCES.items() for year in years]
    seasons, errors = [], []
    with ThreadPoolExecutor(max_workers=6) as ex:
        for data, error in ex.map(fetch_one, jobs):
            if data: seasons.append(data)
            if error: errors.append(error)
    seasons.sort(key=lambda s: (s["year"], s["team"]))
    manifest = {
        "description": "Official school athletic roster archives parsed from Sidearm pages. Cache for build-time import; refresh with --fetch.",
        "sources": [{"team": team, "division": DIVISION, "template": template, "seasons": years} for team, (template, years) in SOURCES.items()],
        "errors": errors,
        "seasons": seasons,
    }
    a.output.write_text(json.dumps(manifest, ensure_ascii=True, separators=(",", ":")), encoding="utf-8")
    print("Official school roster cache:", len(seasons), "school-seasons,", sum(len(s["players"]) for s in seasons), "players; errors:", len(errors), errors[:3])

if __name__ == "__main__":
    main()
