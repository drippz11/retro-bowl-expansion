"""Import NFL historical data from the JenZiMiBruh/nfl-history-fbgm reference.

Selectively extracts per-season rosters (24 Retro Bowl slots per club) with
ratings derived from the fbgm career ratings, plus team looks (colors/logos)
for seasons 2002-2026. Also generates a season-by-season player archive from
1967 onward, separately from the 24-slot playable lineups.

Standard library only. The fbgm checkout is expected at FbgmRoot (default
/tmp/nfl-history-fbgm); override with --fbgm.
"""
import argparse, json, pathlib
from urllib.parse import urlsplit

RETRO_CLUBS = "BUF MIA NE NYJ DEN KC LAC LV BAL CIN CLE PIT HOU IND JAX TEN DAL NYG PHI WAS ARI LA SF SEA CHI DET GB MIN ATL CAR NO TB".split()
# fbgm uses current abbreviations; map to Retro Bowl club index.
ABBREV_TO_CLUB = {c: i for i, c in enumerate(RETRO_CLUBS)}
# fbgm abbreviations that differ from Retro Bowl
ABBREV_ALIASES = {"LAR": "LA", "OAK": "LV", "SD": "LAC", "STL": "LA", "JAC": "JAX", "WSH": "WAS", "ARZ": "ARI"}
SLOTS = "QB RB WR WR WR TE OL OL OL OL OL DL DL DL DL OLB OLB MLB DB DB S S K P".split()
# fbgm position -> candidate Retro Bowl positions
FBGM_TO_RETRO = {
    "QB": ["QB"],
    "RB": ["RB"],
    "WR": ["WR"],
    "TE": ["TE"],
    "OL": ["OL"],
    "DL": ["DL"],
    "LB": ["OLB", "MLB"],
    "CB": ["DB"],
    "S": ["S"],
    "K": ["K"],
    "P": ["P"],
}
# slot demand counts
SLOT_DEMAND = {}
for s in SLOTS:
    SLOT_DEMAND[s] = SLOT_DEMAND.get(s, 0) + 1


def clean(x):
    if x is None:
        return None
    x = str(x).strip()
    return None if x in ("", "NA", "NaN", "nan") else x


def fbgm_root(p):
    p = pathlib.Path(p)
    if not (p / "site" / "data" / "players.json").is_file():
        raise SystemExit("fbgm players.json not found under " + str(p))
    return p


def load_fbgm(root):
    data = json.loads((root / "site" / "data" / "players.json").read_text(encoding="utf-8"))
    teams = data["teams"]  # list of abbrevs
    # map fbgm team index -> abbrev
    team_index_to_abbrev = {i: a for i, a in enumerate(teams)}
    # team info files
    team_files = {}
    for tf in (root / "site" / "data").glob("team-*.json"):
        tj = json.loads(tf.read_text(encoding="utf-8"))
        team_files[tj["abbrev"]] = tj
    return data, team_index_to_abbrev, team_files


def retro_club_index(abbrev):
    a = ABBREV_ALIASES.get(abbrev, abbrev)
    return ABBREV_TO_CLUB.get(a)


def derive_age(first_season, selected_season):
    # estimate age from career start
    age = 22 + max(0, selected_season - first_season)
    return max(21, min(38, age))


def derive_bars(pos, overall):
    # map fbgm overall (27..88) to 1..10
    base = 1 + round((overall - 27) / (88 - 27) * 9)
    base = max(1, min(10, base))
    # position-specific distribution
    if pos == "QB":
        return [base, max(1, base - 1), base, base]
    if pos in ("RB", "WR"):
        return [base, max(1, base - 2), base, base]
    if pos == "TE":
        return [max(1, base - 1), base, max(1, base - 1), base]
    if pos == "OL":
        return [max(1, base - 3), base, max(1, base - 2), base]
    if pos == "DL":
        return [max(1, base - 2), base, max(1, base - 1), base]
    if pos in ("OLB", "MLB", "DB", "S"):
        return [base, max(1, base - 1), base, base]
    if pos in ("K", "P"):
        return [max(1, base - 4), max(1, base - 2), base, max(1, base - 1)]
    return [base, base, base, base]


def build_season(data, team_index_to_abbrev, year):
    # collect candidates per retro club
    candidates = {i: [] for i in range(32)}  # club index -> list of (player, fbgm pos, overall, first_season)
    for p in data["players"]:
        pid = p[0]
        name = p[1]
        fpos = p[2]
        apps = p[3]
        retro_positions = FBGM_TO_RETRO.get(fpos, [])
        if not retro_positions:
            continue
        for app in apps:
            ayear = app[0]
            team_idx = app[1]
            overall = app[2]
            if ayear != year:
                continue
            abbrev = team_index_to_abbrev.get(team_idx)
            club_idx = retro_club_index(abbrev)
            if club_idx is None:
                continue
            first_season = min(a[0] for a in apps)
            candidates[club_idx].append({
                "id": "fbgm:" + str(pid),
                "name": name,
                "fpos": fpos,
                "retro": retro_positions,
                "overall": overall,
                "first": first_season,
            })
    # select 24 per club
    teams_out = {}
    for club_idx in range(32):
        club_abbrev = RETRO_CLUBS[club_idx]
        cands = candidates[club_idx]
        # group by retro position
        by_pos = {pos: [] for pos in set(SLOTS)}
        for c in cands:
            for rp in c["retro"]:
                by_pos.setdefault(rp, []).append(c)
        # fill slots
        chosen_ids = set()
        roster_slots = []  # list of player objects in slot order
        # We'll assign by iterating slots and picking best available candidate for that position not used
        used = set()
        for slot_pos in SLOTS:
            pool = [c for c in by_pos.get(slot_pos, []) if c["id"] not in used]
            # also allow any candidate whose retro includes slot_pos
            if not pool:
                pool = [c for c in cands if slot_pos in c["retro"] and c["id"] not in used]
            if not pool:
                # fallback: any unused candidate
                pool = [c for c in cands if c["id"] not in used]
            if not pool:
                break
            pool.sort(key=lambda c: c["overall"], reverse=True)
            pick = pool[0]
            used.add(pick["id"])
            name = pick["name"]
            parts = name.split(" ", 1)
            first = parts[0]
            last = parts[1] if len(parts) > 1 else ""
            age = derive_age(pick["first"], year)
            bars = derive_bars(slot_pos, pick["overall"])
            player = {
                "id": pick["id"],
                "pos": slot_pos,
                "first": first,
                "last": last,
                "age": age,
                "origin": "historical",
                "source": "https://github.com/JenZiMiBruh/nfl-history-fbgm",
                "ratings": {"speed": bars[0], "strength": bars[1], "skill": bars[2], "stamina": bars[3]},
                "fbgmOverall": pick["overall"],
            }
            roster_slots.append(player)
        # pad to 24 if needed
        while len(roster_slots) < 24:
            roster_slots.append(None)
        teams_out[club_abbrev] = roster_slots[:24]
    return teams_out


def build_team_looks(team_files):
    out = {}
    for abbrev, tj in team_files.items():
        looks = []
        for look in tj.get("looks", []):
            looks.append({
                "from": look.get("from"),
                "to": look.get("to"),
                "region": look.get("region"),
                "name": look.get("name"),
                "abbrev": look.get("abbrev"),
                "colors": look.get("colors"),
                "logo": look.get("logo"),
                "jersey": look.get("jersey"),
            })
        out[abbrev] = looks
    return out


def nfl_headshot(url):
    if not isinstance(url, str):
        return None
    try:
        parsed = urlsplit(url)
    except ValueError:
        return None
    if parsed.scheme == "https" and (
        parsed.netloc == "static.www.nfl.com"
        or (parsed.netloc == "commons.wikimedia.org" and parsed.path.startswith("/wiki/Special:FilePath/"))
    ):
        return url
    return None


def write_roster_archive(team_files, output, first, last, team_ids, players):
    archive = {year: [] for year in range(first, last + 1)}
    appearances = {}
    photos = {}
    first_seasons = {}
    for team in team_files.values():
        for record in team["players"]:
            photo = nfl_headshot(record.get("img"))
            if photo:
                photos[record["id"]] = photo
    for pid, name, pos, history, *_ in players:
        if pid is None or not clean(name) or not history:
            continue
        first_seasons[pid] = min(row[0] for row in history)
        for year, tid, overall, *_ in history:
            if year not in archive or tid not in team_ids:
                continue
            group = appearances.setdefault((team_ids[tid], year), {})
            group[pid] = [pid, name, pos, overall, photos.get(pid)]
    all_time = {}
    for abbrev, team in sorted(team_files.items()):
        seasons = {record["y"]: record for record in team["seasons"]}
        players_by_year = {year: {} for year in archive if year in seasons}
        for record in team["players"]:
            pid, name = record.get("id"), clean(record.get("n"))
            if pid is None or not name:
                continue
            photo = nfl_headshot(record.get("img"))
            for season, overall, pos, *_ in record.get("s", []):
                if season not in players_by_year:
                    continue
                players_by_year[season].setdefault(pid, [pid, name, pos or record.get("pos"), overall, photo])
        for year, player_map in players_by_year.items():
            merged = {**appearances.get((abbrev, year), {}), **player_map}
            if not merged:
                continue
            roster = sorted(merged.values(), key=lambda p: (p[1].casefold(), str(p[0])))
            look = next((look for look in team["looks"]
                         if look["from"] <= year <= look.get("to", last)), {})
            archive[year].append({
                "id": abbrev,
                "name": seasons[year].get("n") or f'{look.get("region", team["region"])} {look.get("name", team["name"])}',
                "players": roster,
            })
            club_index = retro_club_index(abbrev)
            if year >= 2002 or club_index is None:
                continue
            pool = all_time.setdefault(900000 + club_index, [])
            for pid, name, pos, _, _ in roster:
                first_name, _, last_name = name.partition(" ")
                roles = FBGM_TO_RETRO.get(pos)
                if not last_name or not roles:
                    continue
                age = derive_age(first_seasons.get(pid, year), year)
                pool.append(["fbgm:" + str(pid), first_name, last_name, age, roles, year,
                             "https://github.com/JenZiMiBruh/nfl-history-fbgm"])
    index = {}
    for year, teams in archive.items():
        if not teams:
            continue
        teams.sort(key=lambda team: team["name"])
        index[year] = len(teams)
        (output / f"nfl-roster-archive-{year}.json").write_text(
            json.dumps({"season": year, "teams": teams}, ensure_ascii=True, separators=(",", ":")),
            encoding="utf-8",
        )
    if not index or min(index) != first:
        raise SystemExit(f"No NFL team archive available for {first}")
    (output / "nfl-roster-archive-index.json").write_text(
        json.dumps(index, separators=(",", ":")), encoding="utf-8",
    )
    pool_dir = output / "nfl-archive-pools"
    pool_dir.mkdir(exist_ok=True)
    for uid, pool in all_time.items():
        (pool_dir / f"{uid}.json").write_text(
            json.dumps({"version": 1, "teamUid": uid, "players": pool},
                       ensure_ascii=True, separators=(",", ":")),
            encoding="utf-8",
        )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fbgm", default="/tmp/nfl-history-fbgm")
    ap.add_argument("--output", required=True, type=pathlib.Path)
    ap.add_argument("--start", type=int, default=2026)
    ap.add_argument("--end", type=int, default=2002)
    args = ap.parse_args()
    if not (2002 <= args.end <= args.start <= 2026):
        ap.error("Supported seasons: 2002-2026")
    root = fbgm_root(args.fbgm)
    data, team_index_to_abbrev, team_files = load_fbgm(root)
    out = args.output
    out.mkdir(parents=True, exist_ok=True)
    write_roster_archive(team_files, out, 1967, args.start, team_index_to_abbrev, data["players"])
    # team looks
    looks = build_team_looks(team_files)
    (out / "nfl-fbgm-team-looks.json").write_text(
        json.dumps({"source": "JenZiMiBruh/nfl-history-fbgm", "teams": looks}, ensure_ascii=True, separators=(",", ":")),
        encoding="utf-8",
    )
    # per-season files + combined index
    combined = {}  # uid -> list of [year, name, 'fbgm', players]
    for year in range(args.end, args.start + 1):
        teams_out = build_season(data, team_index_to_abbrev, year)
        # per-season JSON
        (out / ("nfl-fbgm-rosters-" + str(year) + ".json")).write_text(
            json.dumps({"season": year, "source": "JenZiMiBruh/nfl-history-fbgm", "teams": teams_out},
                       ensure_ascii=True, separators=(",", ":")),
            encoding="utf-8",
        )
        # per-season JS
        (out / ("nfl-fbgm-rosters-" + str(year) + ".js")).write_text(
            "window.RBUNFLFBGMSeason" + str(year) + "=" + json.dumps(
                {"season": year, "teams": teams_out}, ensure_ascii=True, separators=(",", ":")) + ";\n",
            encoding="utf-8",
        )
        # accumulate combined index in RBUImportedRosterIndex style
        for club_idx, abbrev in enumerate(RETRO_CLUBS):
            uid = 900000 + club_idx
            players = teams_out[abbrev]
            # convert player objects to the compact [id,first,last,age]?? 
            # Keep full objects for ratings; RBUImportedRosterIndex players can be objects.
            combined.setdefault(uid, []).append([year, abbrev, "fbgm", players])
    # combined index JS
    (out / "expansion-nfl-fbgm-roster-index.js").write_text(
        "window.RBUNFLFBGMRosterIndex=" + json.dumps(combined, ensure_ascii=True, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    print("Wrote seasons", args.end, "-", args.start, "to", out)


if __name__ == "__main__":
    main()
