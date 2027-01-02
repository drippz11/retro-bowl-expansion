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

# Verified FBS school archives for early seasons. These Sidearm pages preserve
# full historical rosters for 1998-2008, before and around the bulk provider coverage.
FBS_SOURCES = {
    'Air Force': ('https://goairforcefalcons.com/sports/football/roster/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Arizona': ('https://arizonawildcats.com/sports/football/roster/%d',
        [2000, 2001, 2002, 2003]),
    'Auburn': ('https://auburntigers.com/sports/football/roster/season/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'BYU': ('https://byucougars.com/sports/football/roster/season/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Boise State': ('https://broncosports.com/sports/football/roster/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Boston College': ('https://bceagles.com/sports/football/roster/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Bowling Green': ('https://bgsufalcons.com/sports/football/roster/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Colorado': ('https://cubuffs.com/sports/football/roster/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Duke': ('https://goduke.com/sports/football/roster/%d',
        [1999, 2000, 2001, 2002, 2003]),
    'Eastern Michigan': ('https://emueagles.com/sports/football/roster/%d',
        [1999, 2000, 2001, 2002, 2003]),
    'Florida': ('https://floridagators.com/sports/football/roster/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Hawaii': ('https://hawaiiathletics.com/sports/football/roster/%d',
        [2001, 2002, 2003]),
    'Iowa State': ('https://cyclones.com/sports/football/roster/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Michigan': ('https://mgoblue.com/sports/football/roster/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Middle Tennessee': ('https://goblueraiders.com/sports/football/roster/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Minnesota': ('https://gophersports.com/sports/football/roster/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Missouri': ('https://mutigers.com/sports/football/roster/season/%d',
        [1998, 1999, 2000, 2002, 2003]),
    'Nebraska': ('https://huskers.com/sports/football/roster/season/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'North Carolina': ('https://goheels.com/sports/football/roster/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Northern Illinois': ('https://niuhuskies.com/sports/football/roster/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Penn State': ('https://gopsusports.com/sports/football/roster/season/%d',
        [1999, 2000, 2001, 2002, 2003]),
    'South Florida': ('https://gousfbulls.com/sports/football/roster/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'TCU': ('https://gofrogs.com/sports/football/roster/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Tennessee': ('https://utsports.com/sports/football/roster/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Texas A&M': ('https://12thman.com/sports/football/roster/season/%d',
        [1998, 1999, 2000, 2001, 2002, 2003]),
    'Tulane': ('https://tulanegreenwave.com/sports/football/roster/%d',
        [2001, 2002, 2003]),
    'UCF': ('https://ucfknights.com/sports/football/roster/season/%d',
        [2007, 2008]),
    'UConn': ('https://uconnhuskies.com/sports/football/roster/%d',
        [2002, 2003]),
    'Virginia Tech': ('https://hokiesports.com/sports/football/roster/season/%d',
        [2003]),
    'West Virginia': ('https://wvusports.com/sports/football/roster/%d',
        [2000, 2001, 2002, 2003]),
}

# Additional archived seasons verified for the same FBS schools (2004-2008).
for _team, _seasons in {
    'Air Force': [2004, 2005, 2006, 2007, 2008],
    'Arizona': [2004, 2005, 2006, 2007, 2008],
    'Auburn': [2004, 2005, 2006, 2007, 2008],
    'BYU': [2004, 2005, 2006, 2007, 2008],
    'Boise State': [2004, 2005, 2006, 2007, 2008],
    'Boston College': [2004, 2005, 2006, 2007, 2008],
    'Bowling Green': [2004, 2005, 2006, 2007, 2008],
    'Colorado': [2004, 2005, 2006, 2007, 2008],
    'Duke': [2005, 2006, 2007, 2008],
    'Eastern Michigan': [2004, 2005, 2006, 2007, 2008],
    'Florida': [2004, 2005, 2006, 2007, 2008],
    'Hawaii': [2004, 2005, 2006, 2007, 2008],
    'Iowa State': [2004, 2005, 2006, 2007, 2008],
    'Michigan': [2004, 2005, 2006, 2007, 2008],
    'Middle Tennessee': [2004, 2005, 2006, 2007, 2008],
    'Minnesota': [2004, 2005, 2006, 2007, 2008],
    'Missouri': [2004, 2005, 2006, 2007, 2008],
    'Nebraska': [2004, 2005, 2006, 2007, 2008],
    'North Carolina': [2004, 2005, 2006, 2007, 2008],
    'Northern Illinois': [2004, 2005, 2006, 2007, 2008],
    'Penn State': [2004, 2005, 2006, 2007, 2008],
    'South Florida': [2004, 2005, 2006, 2007, 2008],
    'TCU': [2004, 2005, 2006, 2007, 2008],
    'Tennessee': [2004, 2005, 2006, 2007, 2008],
    'Texas A&M': [2004, 2005, 2006, 2008],
    'Tulane': [2004, 2005, 2007, 2008],
    'UCF': [2007, 2008],
    'UConn': [2004, 2005, 2006],
    'Virginia Tech': [2004, 2005, 2006, 2007, 2008],
    'West Virginia': [2004, 2005, 2006, 2007, 2008],
}.items():
    _template, _known = FBS_SOURCES[_team]
    FBS_SOURCES[_team] = (_template, sorted(set(_known) | set(_seasons)))

def clean(s):
    s = html.unescape(re.sub(r"<[^>]+>", " ", s or ""))
    return re.sub(r"\s+", " ", s).strip()

def slug(s):
    return re.sub(r"[^a-z0-9]+", "", unicodedata.normalize("NFKD", s).lower())

def split_name(name):
    parts = str(name or "").split()
    if len(parts) < 2:
        return "", ""
    suffixes = {"jr.", "jr", "sr.", "sr", "ii", "iii", "iv"}
    if len(parts) > 2 and parts[-1].lower() in suffixes:
        return " ".join(parts[:-2]), " ".join(parts[-2:])
    return parts[0], " ".join(parts[1:])

def season_matches(page, year):
    title_m = re.search(r"<title[^>]*>(.*?)</title>", page, re.S | re.I)
    title = clean(title_m.group(1)) if title_m else ""
    title_years = re.findall(r"\b(?:19|20)\d{2}\b", title)
    if title_years and str(year) not in title_years:
        return False
    if str(year) in title_years and "football" in title.lower() and "@season" not in title.lower():
        return True
    head = page[:80000]
    return bool(re.search(r"\b%d\s+football(?:\s+roster)?\b" % year, head, re.I) or
                re.search(r"\bfootball\s+%d\b" % year, head, re.I))

def table_players(page):
    players = []
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", page, re.S):
        if "roster-table-cell--full-name" not in row:
            continue
        def cell(kind):
            m = re.search(r'class="[^"]*roster-table-cell--%s[^"]*"[^>]*>(.*?)</(?:td|th)>' % kind, row, re.S)
            return clean(m.group(1)) if m else ""
        first, last = split_name(cell("full-name"))
        players.append([first, last, cell("player-position-name"), cell("class-level-name"),
            cell("jersey-number-label"), cell("height-text"), cell("weight-text"), cell("hometown")])
    return players

def legacy_players(page):
    players = []
    for block in re.findall(r'<li class="sidearm-roster-player".*?</li>', page, re.S):
        pos_m = re.search(r'sidearm-roster-player-position[^>]*>\s*<span class="text-bold">(.*?)</span>', block, re.S)
        name_m = re.search(r'sidearm-roster-player-name.*?<a[^>]*>(.*?)</a>', block, re.S)
        jersey_m = re.search(r'sidearm-roster-player-jersey-number">(.*?)</span>', block, re.S)
        class_m = re.search(r'sidearm-roster-player-academic-year[^>]*>(.*?)</span>', block, re.S)
        ht_m = re.search(r'sidearm-roster-player-height">(.*?)</span>', block, re.S)
        wt_m = re.search(r'sidearm-roster-player-weight">(.*?)</span>', block, re.S)
        home_m = re.search(r'sidearm-roster-player-hometown">(.*?)</span>', block, re.S)
        first, last = split_name(clean(name_m.group(1)) if name_m else "")
        players.append([first, last, clean(pos_m.group(1)) if pos_m else "",
            clean(class_m.group(1)) if class_m else "",
            clean(jersey_m.group(1)) if jersey_m else "",
            clean(ht_m.group(1)) if ht_m else "",
            clean(wt_m.group(1)) if wt_m else "",
            clean(home_m.group(1)) if home_m else ""])
    return players

def card_players(page):
    players = []
    blocks = re.findall(r'<li[^>]*data-test-id="roster-view-type-list__list-item".*?</li>', page, re.S)
    if not blocks:
        blocks = re.findall(r'<div[^>]*data-test-id="s-person-card-(?:list|grid|standard)__root".*?(?=<div[^>]*data-test-id="s-person-card-(?:list|grid|standard)__root"|$)', page, re.S)
    for block in blocks:
        m = re.search(r'aria-label="([^"]+?) jersey number ([^"]*) full bio"', block)
        if not m:
            continue
        first, last = split_name(html.unescape(m.group(1)).strip())
        stripped = re.sub(r'<span[^>]*class="[^"]*sr-only[^"]*"[^>]*>.*?</span>', '', block, flags=re.S)
        def stat(kind, prefix):
            mm = re.search(r'data-test-id="s-person-details__bio-stats-person-%s"[^>]*>(.*?)</span>' % kind, stripped, re.S)
            if not mm:
                return ""
            return re.sub(r'^%s\s*' % re.escape(prefix), '', clean(mm.group(1)), flags=re.I).strip()
        text = clean(block)
        hm = re.search(r'Hometown\s+(.*?)\s+(?:Last School|Previous School|Full Bio|Expand for more info|Jersey Number|$)', text)
        players.append([first, last, stat('position-short', 'Position'), stat('title', 'Academic Year'),
            clean(m.group(2)), stat('season', 'Height'), stat('weight', 'Weight'), hm.group(1).strip() if hm else ""])
    return players

def parse_page(page, year, team, url, division=DIVISION):
    if not season_matches(page, year):
        raise ValueError("page season does not match %d" % year)
    rows = table_players(page) or card_players(page) or legacy_players(page)
    players, seen = [], set()
    for row in rows:
        if len(row) < 4:
            continue
        first, last, pos = [str(x or "").strip() for x in row[:3]]
        vals = [first, last, pos] + [str(x or "").strip() for x in row[3:8]]
        vals += [""] * (8 - len(vals))
        if not first or not last or not pos or len(first) > 40 or len(last) > 40:
            continue
        key = (first.lower(), last.lower(), vals[4].lower(), pos.lower())
        if key in seen:
            continue
        seen.add(key)
        players.append(vals)
    if not players:
        raise ValueError("no roster players parsed")
    return {"year": year, "team": team, "division": division, "source": url, "players": players}

def fetch_one(job):
    team, template, year, division = job
    url = template % year
    for attempt in range(2):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "RetroBowlExpansion/1.0 (historical roster archive import)"})
            with urllib.request.urlopen(req, timeout=45) as r:
                final = r.geturl()
                page = r.read().decode("utf-8", "replace")
            if "/sports/football/" not in final:
                raise ValueError("page left football: %s" % final[:100])
            return parse_page(page, year, team, final, division), None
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
    jobs = [(team, template, year, DIVISION) for team, (template, years) in SOURCES.items() for year in years]
    jobs += [(team, template, year, "FBS") for team, (template, years) in FBS_SOURCES.items() for year in years]
    seasons, errors = [], []
    with ThreadPoolExecutor(max_workers=6) as ex:
        for data, error in ex.map(fetch_one, jobs):
            if data: seasons.append(data)
            if error: errors.append(error)
    seasons.sort(key=lambda s: (s["year"], s["team"]))
    manifest = {
        "description": "Official school athletic roster archives parsed from Sidearm pages (FBS 1998-2008 and D2 2006-2025). Cache for build-time import; refresh with --fetch.",
        "sources": ([{"team": team, "division": DIVISION, "template": template, "seasons": years} for team, (template, years) in SOURCES.items()] +
                    [{"team": team, "division": "FBS", "template": template, "seasons": years} for team, (template, years) in FBS_SOURCES.items()]),
        "errors": errors,
        "seasons": seasons,
    }
    a.output.write_text(json.dumps(manifest, ensure_ascii=True, separators=(",", ":")), encoding="utf-8")
    print("Official school roster cache:", len(seasons), "school-seasons,", sum(len(s["players"]) for s in seasons), "players; errors:", len(errors), errors[:3])

if __name__ == "__main__":
    main()
