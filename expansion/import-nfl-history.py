"""NFL historical opening roster selections, using nflverse weekly data.

Published season rosters are not necessarily opening-day rosters. For each
club, use the earliest regular-season week that yields a complete 24-slot
lineup. The chosen week is recorded per club. Ratings/portraits are game
estimates; names, positions and clubs come from the source rows.
"""
import argparse,csv,datetime,gzip,io,json,urllib.request,time,re
from collections import Counter,defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import importlib.util
S=importlib.util.spec_from_file_location("cfb",Path(__file__).with_name("import-historical-exhibition.py"))
H=importlib.util.module_from_spec(S);S.loader.exec_module(H)
BASE="https://github.com/nflverse/nflverse-data/releases/download/weekly_rosters/roster_weekly_"
CLUBS="BUF MIA NE NYJ DEN KC LAC LV BAL CIN CLE PIT HOU IND JAX TEN DAL NYG PHI WAS ARI LA SF SEA CHI DET GB MIN ATL CAR NO TB".split()
# nflverse uses relocation and pre-relocation club codes in older seasons.
ALIASES={"SD":"LAC","OAK":"LV","STL":"LA","LAR":"LA","RAM":"LA","SL":"LA","JAC":"JAX","WSH":"WAS","ARZ":"ARI","BLT":"BAL","CLV":"CLE","HST":"HOU"}
# Keep the native role vocabulary; normalize the actual football positions.
POSITIONS={"FB":"RB","HB":"RB","LT":"OL","RT":"OL","LG":"OL","RG":"OL","C":"OL","G":"OL","T":"OL","OT":"OL","OG":"OL","NT":"DL","DT":"DL","DE":"DL","EDGE":"DL","LB":"OLB","ILB":"MLB","CB":"DB","FS":"S","SS":"S","SAF":"S","PK":"K"}
def clean(x):
    x=str(x or "").strip()
    return None if x in ("","NA","NaN","nan") else x
def age_on(row,year):
    try:
        birthday=datetime.date.fromisoformat(row["birth_date"])
        return year-birthday.year-(datetime.date(year,9,1)<datetime.date(year,birthday.month,min(birthday.day,28 if birthday.month==2 else birthday.day)))
    except (ValueError,TypeError,KeyError):return None
def download(year):
    url=BASE+str(year)+".csv.gz"
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"RetroBowlExpansion/1.0"}),timeout=60) as r:
                return list(csv.DictReader(io.TextIOWrapper(gzip.GzipFile(fileobj=r),encoding="utf-8-sig")))
        except Exception:
            if i==2:raise
            time.sleep(i+1)
# Prefer moment participants only when present in the actual weekly club pool.
MOMENT_PLAYERS={
    (2007,"NYG"):{"Eli Manning","Plaxico Burress","David Tyree","Amani Toomer","Brandon Jacobs"},
    (2007,"NE"):{"Tom Brady","Randy Moss","Wes Welker"},
    (2017,"MIN"):{"Case Keenum","Stefon Diggs","Adam Thielen"},
    (2017,"NO"):{"Drew Brees","Michael Thomas","Alvin Kamara"},
    (2016,"NE"):{"Tom Brady","Julian Edelman","Danny Amendola","James White"},
    (2016,"ATL"):{"Matt Ryan","Julio Jones"},
    (2014,"SEA"):{"Russell Wilson","Marshawn Lynch","Jermaine Kearse"},
    (2014,"GB"):{"Aaron Rodgers","Jordy Nelson"},
}
def convert(rows,year):
    # Weekly roster rows for this season only. No season-long roster mixing.
    by_week=defaultdict(lambda: defaultdict(dict))
    week_identity_clubs=defaultdict(lambda: defaultdict(set))
    archive=defaultdict(dict)
    for row in rows:
        if str(row.get("season"))!=str(year) or row.get("game_type")!="REG":continue
        club=ALIASES.get(row.get("team"),row.get("team"))
        if club not in CLUBS:continue
        week=clean(row.get("week"))
        if not week:continue
        try:week=int(float(week))
        except ValueError:continue
        status=clean(row.get("status"))
        ident=clean(row.get("gsis_id")) or clean(row.get("pfr_id"))
        name=clean(row.get("full_name"))
        if not ident or not name or len(name.split())<2:continue
        week_identity_clubs[week][ident].add(club)
        # Reserve/injured listings remain roster members and are ranked below active players.
        if status in ("UFA","FA","CUT","RET","SUS"):continue
        first=clean(row.get("first_name")) or name.split(" ",1)[0];last=clean(row.get("last_name")) or name.split(" ",1)[1]
        raw=clean(row.get("depth_chart_position")) or clean(row.get("position")) or ""
        pos=POSITIONS.get(raw,raw)
        if pos not in H.POSITIONS:
            raw=clean(row.get("position")) or "";pos=POSITIONS.get(raw,raw)
        player={"id":ident,"name":name,"first":first,"last":last,"position":raw,"role":pos,"age":age_on(row,year),"jersey":clean(row.get("jersey_number")),"height":clean(row.get("height")),"weight":clean(row.get("weight")),"college":clean(row.get("college")),"status":status,"week":week}
        by_week[week][club].setdefault(ident,player)
        archive[club].setdefault(ident,player)
    output={club:list(values.values()) for club,values in archive.items()}
    for club in CLUBS:output.setdefault(club,[])
    # A player listed on two clubs in the same week is not used for that week.
    # Leftover archive records stay available for research and review.
    # First pass: each club takes its earliest complete week independently.
    # Conflicted players (listed on two clubs in different weeks) stay with one club;
    # the other club must choose a week that does not need that player.
    first_week=defaultdict(dict)
    for week in sorted(by_week):
        for club,records in by_week[week].items():
            for ident in records:first_week[ident].setdefault(club,week)
    banned={club:set() for club in CLUBS}
    def pick(club):
        for week in sorted(by_week):
            records=by_week[week].get(club,{})
            if not records:continue
            pool={}
            for ident,p in records.items():
                if ident in banned[club] or len(week_identity_clubs[week][ident])!=1 or p["role"] not in H.POSITIONS:continue
                # Prefer active players in that week's roster listing.
                active=int(p["status"]=="ACT")
                pool[ident]=[ident,p["first"],p["last"],p["role"],p["age"] or 25,active+2*int(p["name"] in MOMENT_PLAYERS.get((year,club),())),0]
            chosen=H.lineup(pool)
            if chosen is not None:return week,chosen
        return None,None
    selected={club:pick(club) for club in CLUBS}
    for _ in range(12):
        owners=defaultdict(list)
        for club,(week,chosen) in selected.items():
            if chosen:
                for row in chosen:owners[row[0]].append(club)
        conflicts={ident:clubs for ident,clubs in owners.items() if len(clubs)>1}
        if not conflicts:break
        changed=False
        for ident,clubs in sorted(conflicts.items()):
            # Keep the player on the club whose selected week is closest to his first listing.
            ranked=sorted(clubs,key=lambda c:(abs((selected[c][0] or 99)-min(first_week[ident].values())),CLUBS.index(c)))
            for keep in ranked:
                changed=False
                for club in clubs:
                    if club==keep:continue
                    old=selected[club]
                    banned[club].add(ident)
                    trial=pick(club)
                    if trial[0] is None:
                        banned[club].discard(ident);selected[club]=old
                    else:
                        selected[club]=trial;changed=True
                if changed:break
            if not changed:break
        if not changed:break
    opening=[];weeks={};used=set()
    for club in CLUBS:
        chosen_week,chosen=selected[club]
        if chosen is None:opening.append(None);continue
        if any(row[0] in used for row in chosen):
            opening.append(None);continue
        weeks[club]=chosen_week
        used.update(row[0] for row in chosen)
        rows=by_week[chosen_week][club]
        opening.append([[id,rows[id]["name"],rows[id]["last"],age] for id,first,last,age in chosen])
    return output,opening,weeks
def main():
    partial={}
    p=argparse.ArgumentParser();p.add_argument("--output",type=Path,required=True);p.add_argument("--start",type=int,default=2025);p.add_argument("--end",type=int,default=2002);a=p.parse_args()
    if not 2002<=a.end<=a.start<=2026:p.error("Supported weekly roster seasons: 2002-2026")
    a.output.mkdir(parents=True,exist_ok=True);index={};coverage={};errors={};week_manifest={};alltime=defaultdict(dict)
    def load(y):
        try:return y,convert(download(y),y),None
        except Exception as e:return y,None,str(e)
    with ThreadPoolExecutor(max_workers=4) as ex:
        for y,data,error in ex.map(load,range(a.end,a.start+1)):
            if error:errors[str(y)]=error;continue
            all_players,opening,weeks=data
            for i,club in enumerate(CLUBS):
                pool={p["id"]:[p["id"],p["first"],p["last"],p["role"],p["age"]] for p in all_players.get(club,[]) if p.get("age") is not None}
                H.add_alltime_pool(alltime,900000+i,y,BASE+str(y)+".csv.gz",pool)
            covered=sum(x is not None for x in opening)
            coverage[str(y)]={"teamsWithPlayers":sum(bool(v) for v in all_players.values()),"playerRecords":sum(map(len,all_players.values())),"playableTeams":covered,"weeksUsed":sorted(set(weeks.values())) if weeks else []}
            week_manifest[str(y)]={club:(weeks.get(club) if opening[i] is not None else None) for i,club in enumerate(CLUBS)}
            (a.output/("nfl-rosters-"+str(y)+".json")).write_text(json.dumps({"season":y,"source":BASE+str(y)+".csv.gz","snapshot":"earliest complete regular-season week per club","rosterWeekByClub":week_manifest[str(y)],"clubs":all_players},ensure_ascii=True,separators=(",",":")),encoding="utf-8")
            if covered==len(CLUBS):index[str(y)]=opening
            elif covered:partial[str(y)]=opening
    if not coverage:raise SystemExit("No NFL roster source was accessible: "+json.dumps(errors)[:800])
    (a.output/"expansion-nfl-partial.js").write_text("window.RBENFLPartial="+json.dumps(partial,separators=(",",":"))+";\n",encoding="utf-8")
    (a.output/"expansion-nfl-roster-index.js").write_text("window.RBUNFLRosterIndex="+json.dumps(index,ensure_ascii=True,separators=(",",":"))+";\n",encoding="utf-8")
    (a.output/"nfl-historical-coverage.json").write_text(json.dumps({"source":"nflverse weekly rosters; earliest complete regular-season week per club","coverage":coverage,"rosterWeekByClub":week_manifest,"errors":errors,"selectableYears":sorted(index,key=int)},indent=2),encoding="utf-8")
    H.write_alltime_pools(a.output,alltime)
    print("NFL historical roster coverage:",json.dumps(coverage,sort_keys=True),"selectable years:",sorted(index,key=int),"errors:",errors)
if __name__=="__main__":main()
