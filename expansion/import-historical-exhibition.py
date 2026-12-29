"""Import real, season-specific college exhibition lineups; no generated names.
These are playable selections, not verified depth charts. Ages/ratings are estimates.
"""
import argparse,csv,io,json,re,unicodedata,urllib.request,time,gzip
from collections import defaultdict,Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

CFBD_REV="46a492118e895fa9bd9540cb6233bf85cdfac41f"
NCAA_REV="00548eb1acc3e7d0d459830b05a1e67d8a2c04c4"
CFBD="https://raw.githubusercontent.com/sportsdataverse/cfbfastR-data/"+CFBD_REV+"/rosters/csv/cfb_rosters_"
NCAA="https://raw.githubusercontent.com/Dharit13/NCAA_2025-26-Season-Dataset/"+NCAA_REV+"/by_sport/football/"
NCAA_HISTORY="https://github.com/sportsdataverse/sportsdataverse-data/releases/download/"
SLOTS=["QB","RB","WR","WR","WR","TE","OL","OL","OL","OL","OL","DL","DL","DL","DL","OLB","OLB","MLB","DB","DB","S","S","K","P"]
ALIASES={"QB":["QB"],"RB":["RB","HB","FB","TB"],"WR":["WR"],"TE":["TE"],"OL":["OL","OT","OG","C","G","T","LT","RT","LG","RG","OC"],"DL":["DL","DE","DT","NT","EDGE"],"OLB":["OLB","LB","ILB","MLB"],"MLB":["MLB","ILB","LB","OLB"],"DB":["CB","DB","S","FS","SS"],"S":["S","FS","SS","DB","CB"],"K":["K","PK","K/P"],"P":["P","P/K","K/P"]}
POSITIONS={v for a in ALIASES.values() for v in a}
SCHOOL_ALIASES={"miamifl":"miami","miamiflorida":"miami","brighamyoung":"byu","connecticut":"uconn","massachusetts":"umass","louisianalafayette":"louisiana","louisianamonroe":"ulmonroe","texassanantonio":"utsa","texaselpaso":"utep","floridainternational":"fiu","centralflorida":"ucf","southernmethodist":"smu","texaschristian":"tcu","nevadalasvegas":"unlv","mississippi":"olemiss","southernmississippi":"southernmiss","hawaiiatmanoa":"hawaii","appalachianstate":"appstate","samhoustonstate":"samhouston",
 "alcorn":"alcornstate","arkpinebluff":"arkansaspinebluff","armywestpoint":"army","centralark":"centralarkansas","centralconnst":"centralconnecticut","centralconnstate":"centralconnecticut","charlestonso":"charlestonsouthern","easternill":"easternillinois","easternky":"easternkentucky","easternmich":"easternmichigan","easternwash":"easternwashington","etsu":"easttennesseestate","flaatlantic":"floridaatlantic","gasouthern":"georgiasouthern","lamaruniversity":"lamar","middletenn":"middletennessee","mississippival":"mississippivalleystate","ncat":"northcarolinaat","niu":"northernillinois","northala":"northalabama","northernariz":"northernarizona","northerncolo":"northerncolorado","pittsburgh":"pitt","prairieview":"prairieviewam","sfa":"stephenfaustin","southeasternla":"southeasternlouisiana","southeastmost":"southeastmissouristate","southeastmostate":"southeastmissouristate","southerncalifornia":"usc","southernill":"southernillinois","southernu":"southern","southfla":"southflorida","stthomasmn":"stthomas","ualbany":"albany","uiw":"incarnateword","ulm":"ulmonroe","uni":"northerniowa","westerncaro":"westerncarolina","westernill":"westernillinois","westernky":"westernkentucky","westernmich":"westernmichigan","westga":"westgeorgia","centralmich":"centralmichigan"}
def norm(s):
    # NCAA and ESPN abbreviate a trailing "State" as "St"/"St." (e.g. Arizona St).
    raw=re.sub(r"(?i)\bst\.?\s*$","State",str(s or "").strip())
    return re.sub(r"[^a-z0-9]","",unicodedata.normalize("NFKD",raw).lower())
def school_key(s):
    n=norm(s)
    return SCHOOL_ALIASES.get(n,n)
def fetch(url):
    for i in range(3):
        try:
            req=urllib.request.Request(url,headers={"User-Agent":"RetroBowlExpansion/1.0"})
            with urllib.request.urlopen(req,timeout=120) as r:
                return list(csv.DictReader(io.TextIOWrapper(gzip.GzipFile(fileobj=r) if url.endswith(".gz") else r,encoding="utf-8-sig")))
        except Exception:
            if i==2:raise
            time.sleep(i+1)
def native_teams(game):
    teams=defaultdict(set)
    for path in [game/"html5game/v2/lookup.csv",game/"html5game/v2/d2/lookup.csv"]:
        if not path.exists():continue
        with path.open(encoding="utf-8-sig",newline="") as f:
            for row in csv.DictReader(f,delimiter="\t"):
                uid=row.get("uid","")
                if uid.isdigit() and row.get("name"):teams[school_key(row["name"])].add((int(uid),row["name"]))
    return {k:next(iter(v)) for k,v in teams.items() if len(v)==1}
def native_divisions(game):
    base=game/"html5game/v2";confs={};out={}
    with (base/"Conferences_CO.txt").open(encoding="utf-8-sig",newline="") as f:
        for r in csv.DictReader(f,delimiter="\t"):
            confs[r["uid"]]={"1":"FBS","2":"FCS","3":"D2","4":"D3"}.get(r.get("tier"),"Other")
    for path in [base/"Teams_CO.txt",base/"d2/Teams_CO.txt"]:
        if not path.exists():continue
        with path.open(encoding="utf-8-sig",newline="") as f:
            for r in csv.DictReader(f,delimiter="\t"):
                if r.get("uid","").isdigit():out[int(r["uid"])]=confs.get(r.get("conference"),"D2" if path.parent.name=="d2" else "Other")
    return out
def historical_ncaa(year):
    def url(kind):return NCAA_HISTORY+"ncaa_mfb_"+kind+"/ncaa_mfb_"+kind+"_"+str(year)+".csv.gz"
    schools={r.get("team_id"):r.get("team_name") for r in fetch(url("teams")) if r.get("team_id") and r.get("team_name")}
    out=defaultdict(dict)
    for r in fetch(url("rosters")):
        if str(r.get("season",""))!=str(year):continue
        school=schools.get(r.get("team_id"))
        ident=str(r.get("player_id","")).strip()
        full=str(r.get("player_name","")).strip()
        if not school or not ident or ident in ("NA","nan") or not full:continue
        if "," in full:
            last,first=(x.strip() for x in full.split(",",1))
        else:
            parts=full.split()
            if len(parts)<2:continue
            first,last=parts[0]," ".join(parts[1:])
        position=pos(r.get("position"))
        if not position or not first or not last or len(first)>40 or len(last)>40:continue
        def integer(v):
            try:return max(0,int(float(v)))
            except (ValueError,TypeError,OverflowError):return 0
        # NCAA identifiers can change each year. Do not imply cross-year identity.
        pid="ncaa-history:"+str(year)+":"+ident
        starts=integer(r.get("games_started"));games=integer(r.get("games_played"))
        out[school_key(school)].setdefault(pid,[pid,first,last,position,age(r.get("player_class")),starts,games])
    return out
def pos(raw,group=""):
    raw=str(raw or "").upper().strip()
    if raw in POSITIONS:return raw
    for t in reversed(re.findall(r"[A-Z]+(?:/[A-Z]+)?",raw)):
        if t in POSITIONS:return t
    if "PUNTER" in raw:return "P"
    if "KICKER" in raw:return "K"
    return group if group in POSITIONS else ""
def age(cl):
    try:n=int(cl)
    except (ValueError,TypeError):
        n={"FR":1,"SO":2,"JR":3,"SR":4,"GR":5}.get(re.sub(r"[^A-Z]","",str(cl).upper()),3)
    return 17+max(1,min(7,n)) if 1<=n<=8 else 20
def extract(rows,year,kind):
    out=defaultdict(dict)
    for r in rows:
        if str(r.get("season",""))!=str(year):continue
        school=r.get("team") if kind=="cfbd" else r.get("school")
        ident=r.get("athlete_id","").strip()
        first=r.get("first_name","").strip();last=r.get("last_name","").strip()
        p=pos(r.get("position") if kind=="cfbd" else r.get("position_raw"),r.get("position_group",""))
        if not school or not ident or ident=="NA" or not first or not last or first=="NA" or last=="NA" or len(first)>40 or len(last)>40 or not p:continue
        cl=age(r.get("year") if kind=="cfbd" else r.get("class_standing"))
        out[school_key(school)].setdefault(ident,[kind+":"+ident,first,last,p,cl])
    return out
def lineup(pool):
    # Maximum bipartite assignment prevents scarce-position collisions.
    # Prefer actual recorded starts/appearances when available, not invented stats.
    candidates={}
    for i,slot in enumerate(SLOTS):
        eligible=[r for r in pool.values() if r[3] in ALIASES[slot]]
        eligible.sort(key=lambda r:(-int(r[5] if len(r)>5 else 0),-int(r[6] if len(r)>6 else 0),ALIASES[slot].index(r[3]),-r[4],r[2].casefold(),r[1].casefold(),r[0]))
        candidates[i]=eligible
    owner={};chosen={}
    def assign(i,seen):
        for r in candidates[i]:
            pid=r[0]
            if pid in seen:continue
            seen.add(pid)
            if pid not in owner or assign(owner[pid],seen):
                owner[pid]=i;chosen[i]=r;return True
        return False
    for i in sorted(range(len(SLOTS)),key=lambda i:(len(candidates[i]),i)):
        if not assign(i,set()):return None
    return [[chosen[i][0],chosen[i][1],chosen[i][2],chosen[i][4]] for i in range(len(SLOTS))]
def main():
    p=argparse.ArgumentParser();p.add_argument("--game",required=True,type=Path);p.add_argument("--output",required=True,type=Path);p.add_argument("--start",type=int,default=2025);p.add_argument("--end",type=int,default=2004);a=p.parse_args()
    if not 2004<=a.end<=a.start<=2025:p.error("Supported source years: 2004–2025")
    teams=native_teams(a.game);divisions=native_divisions(a.game);index=defaultdict(list);counts=Counter();errors=[]
    years=list(range(a.end,a.start+1))
    def load(y):return y,extract(fetch(CFBD+str(y)+".csv"),y,"cfbd")
    with ThreadPoolExecutor(max_workers=4) as executor:
        for year,rosters in executor.map(load,years):
            for key,pool in rosters.items():
                if key not in teams:continue
                uid,name=teams[key];players=lineup(pool)
                if players:index[uid].append([year,name,"cfbd",players]);counts[year]+=1
    # Supplement years for which the NCAA published its roster archives.
    # Keep the pinned CFBD source usable even if a supplemental asset is absent.
    def load_history(y):
        try:return y,historical_ncaa(y),None
        except Exception as exc:return y,{},str(exc)
    with ThreadPoolExecutor(max_workers=4) as executor:
        for year,rosters,error in executor.map(load_history,[y for y in years if y>=2013]):
            if error:
                errors.append({"year":year,"source":"ncaa-history","error":error});continue
            for key,pool in rosters.items():
                if key not in teams:continue
                uid,name=teams[key]
                if any(r[0]==year for r in index[uid]):continue
                players=lineup(pool)
                if players:index[uid].append([year,name,"ncaa-history",players]);counts[year]+=1
    if 2025 in years:
        for key,pool in extract(fetch(NCAA+"all.csv"),2025,"ncaa").items():
            if key not in teams:continue
            uid,name=teams[key]
            if any(r[0]==2025 for r in index[uid]):continue
            players=lineup(pool)
            if players:index[uid].append([2025,name,"ncaa",players]);counts[2025]+=1
    index={str(uid):sorted(rows,key=lambda r:-r[0]) for uid,rows in index.items() if rows}
    if not index or any(counts[y]==0 for y in years if y>=2020):raise SystemExit("Regression: recent season has no complete lineups")
    coverage={str(y):dict(Counter(divisions.get(int(uid),"Other") for uid,rows in index.items() if any(r[0]==y for r in rows))) for y in years}
    # This is the division assigned by the current native game, not historical alignment.
    manifest={"requestedYears":years,"nativeDivisionCounts":coverage,"nativeTeams":dict(Counter(divisions.values())),"supplementErrors":errors}
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.with_name("historical-roster-coverage.json").write_text(json.dumps(manifest,indent=2),encoding="utf-8")
    print("Historical roster division coverage (native alignment):",json.dumps(coverage,sort_keys=True))
    if errors:print("Supplement download issues:",json.dumps(errors))
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text("window.RBUImportedRosterIndex="+json.dumps(index,ensure_ascii=True,separators=(",",":"))+";\n",encoding="utf-8")
    print("Historical exhibition import:",sum(counts.values()),"lineups across",len(index),"native teams;",dict(sorted(counts.items())))
if __name__=="__main__":main()
