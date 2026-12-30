#!/usr/bin/env python3
"""Build a minimal, attributed NFL schedule/draft snapshot from nflverse CSVs.
No odds, media, images or executable third-party content are imported.
Usage: python3 expansion/import-nfl-era-data.py --games games.csv.gz --draft draft_picks.csv.gz --output expansion/data
"""
import argparse, collections, csv, datetime, gzip, hashlib, json, pathlib

URLS = {
    'schedules': 'https://github.com/nflverse/nflverse-data/releases/download/schedules/games.csv.gz',
    'drafts': 'https://github.com/nflverse/nflverse-data/releases/download/draft_picks/draft_picks.csv.gz',
}
TEAMS = set('ARI ATL BAL BUF CAR CHI CIN CLE DAL DEN DET GB HOU IND JAX KC LA LAC LV MIA MIN NE NO NYG NYJ OAK PHI PIT SD SEA SF STL TB TEN WAS'.split())
DRAFT_ALIASES = {'GNB':'GB','KAN':'KC','LAR':'LA','LVR':'LV','NOR':'NO','NWE':'NE','SDG':'SD','SFO':'SF','TAM':'TB'}
TYPES = {'REG','WC','DIV','CON','SB'}

def rows(path):
    with gzip.open(path, 'rt', encoding='utf-8-sig', newline='') as f:
        yield from csv.DictReader(f)

def integer(value):
    return None if value in (None, '', 'NA') else int(value)

def schedule(path):
    seasons = collections.defaultdict(list)
    seen = set()
    occupied = set()
    for r in rows(path):
        y = int(r['season'])
        if not 2002 <= y <= 2026:
            continue
        week, kind, away, home = int(r['week']), r['game_type'], r['away_team'], r['home_team']
        if kind not in TYPES or away not in TEAMS or home not in TEAMS or away == home or not 1 <= week <= 23:
            raise ValueError(f'Invalid schedule record: {r["game_id"]}')
        ident = (y, kind, week, away, home)
        if ident in seen:
            raise ValueError(f'Duplicate schedule record: {ident}')
        seen.add(ident)
        if kind == 'REG':
            for team in (away, home):
                key = (y, week, team)
                if key in occupied:
                    raise ValueError(f'Duplicate weekly appearance: {key}')
                occupied.add(key)
        date = datetime.date.fromisoformat(r['gameday']).isoformat()
        a, h = integer(r['away_score']), integer(r['home_score'])
        if (a is None) != (h is None) or any(x is not None and x < 0 for x in (a,h)):
            raise ValueError(f'Invalid result: {ident}')
        seasons[y].append([week,kind,date,away,home,a,h,int(r['location']=='Neutral'),r.get('stadium') or None])
    return {str(y): sorted(lst, key=lambda r:(r[0],r[2],r[3],r[4])) for y,lst in sorted(seasons.items())}

def drafts(path):
    seasons = collections.defaultdict(list)
    seen = set()
    for r in rows(path):
        y = int(r['season'])
        if not 2002 <= y <= 2026:
            continue
        rnd,pick=int(r['round']),int(r['pick'])
        team=DRAFT_ALIASES.get(r['team'],r['team'])
        name=r['pfr_player_name'].strip()
        if not (1<=rnd<=7 and pick>0 and name and team in TEAMS and r['position'] and (y,pick) not in seen):
            raise ValueError(f'Invalid draft row: {y}, {pick}')
        seen.add((y,pick))
        college=r.get('college')
        if college in ('NA',''): college=None
        seasons[y].append([rnd,pick,team,name,r['position'],college,integer(r.get('age')),r.get('pfr_player_id') or None])
    return {str(y): sorted(lst,key=lambda r:r[1]) for y,lst in sorted(seasons.items())}

def write(path, data, kind, source_path):
    if set(data) != {str(y) for y in range(2002,2027)}:
        raise ValueError(f'Incomplete {kind} year coverage')
    result={'version':1,'source':URLS[kind],'license':'CC-BY-4.0','attribution':'nflverse / Lee Sharpe' if kind=='schedules' else 'nflverse / Pro Football Reference (draft facts)','sourceSha256':hashlib.sha256(source_path.read_bytes()).hexdigest(),'seasons':data}
    path.write_text(json.dumps(result,ensure_ascii=True,separators=(',',':'))+'\n',encoding='utf-8')
    print(path, len(data), sum(map(len,data.values())), path.stat().st_size)

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--games',required=True,type=pathlib.Path);p.add_argument('--draft',required=True,type=pathlib.Path);p.add_argument('--output',required=True,type=pathlib.Path);a=p.parse_args()
    a.output.mkdir(parents=True,exist_ok=True)
    write(a.output/'nfl-era-schedules.json',schedule(a.games),'schedules',a.games)
    write(a.output/'nfl-era-drafts.json',drafts(a.draft),'drafts',a.draft)
