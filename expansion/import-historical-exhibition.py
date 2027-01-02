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
def official_college_rows(path=None):
    path=Path(path) if path else Path(__file__).with_name("official-college-rosters.json")
    if not path.exists():return []
    try:data=json.loads(path.read_text(encoding="utf-8"))
    except (ValueError,OSError):return []
    return data.get("seasons",[]) if isinstance(data,dict) else []

def official_pool(season):
    out={};missing=0;raw=0
    for row in season.get("players",[]):
        if not isinstance(row,list) or len(row)<4:continue
        raw+=1
        first,last,rawpos,cls=[str(x or "").strip() for x in row[:4]]
        p=pos(rawpos)
        if not first or not last or not p or len(first)>40 or len(last)>40 or not rawpos or rawpos.upper()=="NA":missing+=1;continue
        pid="official:"+slug(first+last)+":"+str(season.get("year"))
        out.setdefault(pid,[pid,first,last,p,age(cls),0,0])
    return out,raw,missing

def slug(s):
    return re.sub(r"[^a-z0-9]+","",unicodedata.normalize("NFKD",str(s or "")).lower())

FULL_POSITIONS=[("OUTSIDE LINEBACKER","OLB"),("INSIDE LINEBACKER","ILB"),("MIDDLE LINEBACKER","MLB"),("DEFENSIVE TACKLE","DL"),("DEFENSIVE END","DL"),("DEFENSIVE LINEMAN","DL"),("DEFENSIVE LINE","DL"),("NOSE TACKLE","DL"),("RUSH END","DL"),("ROVER","S"),("OFFENSIVE TACKLE","OL"),("OFFENSIVE GUARD","OL"),("OFFENSIVE LINEMAN","OL"),("OFFENSIVE LINE","OL"),("RUNNING BACK","RB"),("SPLIT END","WR"),("FLANKER","WR"),("WIDE RECEIVER","WR"),("TIGHT END","TE"),("QUARTERBACK","QB"),("FULLBACK","RB"),("HALFBACK","RB"),("I BACK","RB"),("WINGBACK","RB"),("TAILBACK","RB"),("CORNERBACK","DB"),("DEFENSIVE BACK","DB"),("FREE SAFETY","S"),("STRONG SAFETY","S"),("SAFETY","S"),("LINEBACKER","OLB"),("PLACEKICKER","K"),("PUNTER","P"),("KICKER","K"),("CENTER","OL"),("GUARD","OL"),("TACKLE","OL")]
RAW_POS_ALIASES={"PNT":"P","PUNT":"P","P/TE":"P","OL/DL":"DL","OL/LS":"OL","LE":"DL","RE":"DL","NG":"DL","NT":"DL","LC":"DB","RC":"DB","FC":"DB","LF":"OLB","RF":"OLB","SLB":"OLB","WLB":"OLB","SAM":"OLB","WILL":"OLB","MIKE":"MLB","TED":"MLB","JACK":"OLB","BUCK":"OLB","PK":"K","P/PK":"P/K","K/P":"K/P"}
PRO_POS={"QB":"QB","RB":"RB","HB":"RB","FB":"RB","TB":"RB","WR":"WR","TE":"TE","OL":"OL","OT":"OL","OG":"OL","C":"OL","G":"OL","T":"OL","LT":"OL","RT":"OL","LG":"OL","RG":"OL","OC":"OL","DL":"DL","DE":"DL","DT":"DL","NT":"DL","EDGE":"DL","OLB":"OLB","LB":"OLB","ILB":"MLB","MLB":"MLB","DB":"DB","CB":"DB","S":"S","FS":"S","SS":"S","K":"K","PK":"K","P":"P"}
def pos(raw,group=""):
    raw=str(raw or "").upper().strip()
    if raw in RAW_POS_ALIASES:return RAW_POS_ALIASES[raw]
    raw={"PK/P":"K/P","P/PK":"P/K","K/P":"K/P","P/K":"P/K"}.get(raw,raw)
    if raw in POSITIONS:return raw
    for name,code in FULL_POSITIONS:
        if name in raw:return code
    for t in reversed(re.findall(r"[A-Z]+(?:/[A-Z]+)?",raw)):
        if t in POSITIONS:return t
        if t in RAW_POS_ALIASES:return RAW_POS_ALIASES[t]
    return group if group in POSITIONS else ""
def age(cl):
    raw=str(cl or "").strip()
    if raw.isdigit():n=int(raw)
    else:
        m=re.match(r"^(\d)",raw)
        if m:n=int(m.group(1))
        else:
            key=re.sub(r"[^A-Z]","",raw.upper())
            if key.startswith("REDSHIRT"):key=key[8:]
            key={"FRESHMAN":"FR","SOPHOMORE":"SO","JUNIOR":"JR","SENIOR":"SR","GRADUATE":"GR","GRADUATESTUDENT":"GR","FIFTHYEAR":"GR","FIFTH":"GR","SIXTHYEAR":"GR","SIXTH":"GR"}.get(key,key)
            key=re.sub(r"^R(FR|SO|JR|SR|GR)$",r"\1",key)
            n={"FR":1,"SO":2,"JR":3,"SR":4,"GR":5}.get(key,3)
    return 17+max(1,min(7,n)) if 1<=n<=8 else 20
def extract(rows,year,kind,classes=None):
    out=defaultdict(dict)
    for r in rows:
        if str(r.get("season",""))!=str(year):continue
        school=r.get("team") if kind=="cfbd" else r.get("school")
        ident=r.get("athlete_id","").strip()
        first=r.get("first_name","").strip();last=r.get("last_name","").strip()
        p=pos(r.get("position") if kind=="cfbd" else r.get("position_raw"),r.get("position_group",""))
        if not school or not ident or ident=="NA" or not first or not last or first=="NA" or last=="NA" or len(first)>40 or len(last)>40 or not p:continue
        raw_cls=str(r.get("year") if kind=="cfbd" else r.get("class_standing") or "").strip()
        # CFBD's early roster files often put the season year in "year" instead
        # of a class (1-8). Keep display age=20 there, but record whether a real
        # class label exists so draft classes do not treat freshmen as juniors.
        explicit=raw_cls.isdigit() and 1<=int(raw_cls)<=8
        if classes is not None and kind=="cfbd":classes[kind+":"+ident]=age(raw_cls) if explicit else None
        cl=age(raw_cls)
        out[school_key(school)].setdefault(ident,[kind+":"+ident,first,last,p,cl])
    return out
def lineup(pool, preferred=(), preferred_slots=None):
    # Maximum bipartite assignment prevents scarce-position collisions.
    # Prefer actual recorded starts/appearances when available, not invented stats.
    priority={slug(name):i for i,name in enumerate(preferred)}
    candidates={}
    for i,slot in enumerate(SLOTS):
        eligible=[r for r in pool.values() if r[3] in ALIASES[slot]]
        eligible.sort(key=lambda r:(priority.get(slug(r[1]+r[2]),len(priority)),-int(r[5] if len(r)>5 else 0),-int(r[6] if len(r)>6 else 0),ALIASES[slot].index(r[3]),-r[4],r[2].casefold(),r[1].casefold(),r[0]))
        candidates[i]=eligible
    owner={};chosen={};locked=set()
    for pos,name in (preferred_slots or {}).items():
        i=SLOTS.index(pos)
        row=next((r for r in candidates[i] if slug(r[1]+r[2])==slug(name)),None)
        if row is None or row[0] in owner:return None
        owner[row[0]]=i;chosen[i]=row;locked.add(i)
    def assign(i,seen):
        for r in candidates[i]:
            pid=r[0]
            if pid in seen:continue
            seen.add(pid)
            if pid not in owner or (owner[pid] not in locked and assign(owner[pid],seen)):
                owner[pid]=i;chosen[i]=r;return True
        return False
    for i in sorted(range(len(SLOTS)),key=lambda i:(len(candidates[i]),i)):
        if i not in locked and not assign(i,set()):return None
    return [[chosen[i][0],chosen[i][1],chosen[i][2],chosen[i][4]] for i in range(len(SLOTS))]
def add_alltime_pool(target,uid,year,source,pool):
    # Keep all source-backed players, not just the 24 chosen for season play.
    # One candidate can qualify at several closely related native positions.
    if not isinstance(source,str) or not source.startswith("https://"):return
    bucket=target[uid]
    for row in pool.values():
        if len(row)<5:continue
        pid,first,last,position,age_value=row[:5]
        roles=[slot for slot in dict.fromkeys(SLOTS) if position in ALIASES[slot]]
        if not roles or not pid or not first or not last or not isinstance(age_value,int) or not 17<=age_value<=50:continue
        if any(str(x).strip().lower() in ("","na","nan","unknown","none","null") for x in (pid,first,last)):continue
        key=(year,pid,position)
        bucket.setdefault(key,[pid,first,last,age_value,roles,year,source])

def write_alltime_pools(output,pools):
    folder=output/"all-time-pools";folder.mkdir(parents=True,exist_ok=True)
    for uid,bucket in pools.items():
        rows=list(bucket.values())
        if rows:(folder/(str(uid)+".json")).write_text(json.dumps({"version":1,"teamUid":uid,"players":rows},ensure_ascii=True,separators=(",",":")),encoding="utf-8")
    print("All-time source candidate pools:",len(pools),"teams;",sum(len(b) for b in pools.values()),"player-season-position records")

def moment_college_rows(path=None):
    p=Path(path) if path else Path(__file__).with_name("data")/"college-moment-rosters.json"
    if not p.exists():return []
    data=json.loads(p.read_text(encoding="utf-8"))
    if data.get("version")!=1 or not isinstance(data.get("seasons"),list):raise ValueError("Invalid official moment roster snapshot")
    return data["seasons"]

def replace_pool(alltime,uid,year,source,pool):
    # Official/season-specific NCAA fields outrank the provider's prior-era
    # roster index, which can incorrectly contain players from later years.
    alltime[uid]={key:row for key,row in alltime[uid].items() if key[0]!=year}
    add_alltime_pool(alltime,uid,year,source,pool)

def put_lineup(index,counts,uid,record):
    year=record[0]
    if not any(r[0]==year for r in index[uid]):counts[year]+=1
    index[uid]=[r for r in index[uid] if r[0]!=year]+[record]

def draft_level(divisions,uid):
    return {"FBS":"p4","FCS":"fcs","D2":"d2","D3":"d2"}.get(divisions.get(int(uid),"Other"),"g5")

def add_draft_class(draft,uid,year,source,pool,rank):
    # Draft-class source priority: NCAA history (1, real class standing), official
    # school archive (2, real class labels), CFBD (3, explicit or appearance-inferred
    # class). A source with no eligible upperclassmen never replaces another.
    # Upperclassmen (age 20+) only; positions are normalized to pro-league slots.
    if not isinstance(source,str) or not source.startswith("https://"):return
    eligible={}
    for row in pool.values():
        if len(row)<5:continue
        pid,first,last,position,age_value=row[:5]
        pro=PRO_POS.get(position)
        if not pid or not first or not last or not pro:continue
        if not isinstance(age_value,int) or not 20<=age_value<=24:continue
        if any(str(x).strip().lower() in ("","na","nan","unknown","none","null") for x in (pid,first,last)):continue
        eligible[pid]=[pid,first,last,pro,age_value]
    if not eligible:return
    key=(uid,year);cur=draft.get(key)
    if cur is None or rank<cur["rank"] or (rank==cur["rank"] and len(eligible)>len(cur["players"])):
        draft[key]={"rank":rank,"source":source,"players":eligible}

def cfbd_draft_pools(rosters_by_year,classes_by_year,teams):
    # CFBD earlier seasons lack class labels on most rows. Infer class from the
    # athlete's first appearance in the fetched CFBD seasons (2004 onward): first
    # seen this year = freshman, 3rd year = junior (draft eligible), etc.
    first_seen={}
    for year in sorted(rosters_by_year):
        for pool in rosters_by_year[year].values():
            for pid in pool:first_seen.setdefault(pid,year)
    out=defaultdict(list)
    for year in sorted(rosters_by_year):
        classes=classes_by_year.get(year,{})
        for key,pool in rosters_by_year[year].items():
            if key not in teams:continue
            uid,name=teams[key];draft_pool={}
            for ident,row in pool.items():
                pid=row[0]
                explicit=classes.get(pid)
                if explicit is not None:age_value=explicit
                else:
                    cls=year-first_seen.get(ident,year)+1
                    if cls<1:continue
                    age_value=17+max(1,min(5,cls))
                draft_pool[pid]=[pid,row[1],row[2],row[3],age_value]
            if draft_pool:out[year].append((uid,draft_pool))
    return out

def write_draft_classes(output,draft,team_names,divisions):
    folder=output/"historical-draft-cfb";folder.mkdir(parents=True,exist_ok=True)
    for old in folder.glob("cfb-class-*.json"):old.unlink()
    by_year=defaultdict(dict)
    for (uid,year),cur in draft.items():
        if cur["players"]:by_year[year][uid]=cur
    years={}
    for year in sorted(by_year):
        schools=[];total=0
        for uid,cur in sorted(by_year[year].items()):
            players=sorted(cur["players"].values(),key=lambda r:(r[3],r[2].casefold(),r[1].casefold(),r[4],r[0]))
            if not players:continue
            schools.append({"uid":uid,"name":team_names.get(uid,"Team "+str(uid)),"level":draft_level(divisions,uid),
                "source":cur["source"],"players":[[p[1],p[2],p[3],p[4]] for p in players]})
            total+=len(players)
        if not schools:continue
        years[str(year)]={"schools":len(schools),"players":total}
        (folder/("cfb-class-%d.json"%year)).write_text(json.dumps({"version":1,"year":year,"schools":schools},
            ensure_ascii=True,separators=(",",":")),encoding="utf-8")
    (folder/"index.json").write_text(json.dumps({"version":1,"years":years},ensure_ascii=True,separators=(",",":")),encoding="utf-8")
    return years

def main():
    p=argparse.ArgumentParser();p.add_argument("--game",required=True,type=Path);p.add_argument("--output",required=True,type=Path);p.add_argument("--start",type=int,default=2025);p.add_argument("--end",type=int,default=1998);a=p.parse_args()
    if not 1998<=a.end<=a.start<=2025:p.error("Supported source years: 1998–2025")
    teams=native_teams(a.game);divisions=native_divisions(a.game);index=defaultdict(list);counts=Counter();errors=[];alltime=defaultdict(dict);draft={}
    uid_names={uid:name for uid,name in teams.values()}
    years=list(range(a.end,a.start+1))
    def load(y):
        classes={}
        return y,extract(fetch(CFBD+str(y)+".csv"),y,"cfbd",classes),classes
    cfbd_rosters={};cfbd_classes={}
    with ThreadPoolExecutor(max_workers=4) as executor:
        for year,rosters,classes in executor.map(load,[y for y in years if y>=2004]):
            cfbd_rosters[year]=rosters;cfbd_classes[year]=classes
            for key,pool in rosters.items():
                if key not in teams:continue
                uid,name=teams[key];source=CFBD+str(year)+".csv"
                add_alltime_pool(alltime,uid,year,source,pool);players=lineup(pool)
                if players:index[uid].append([year,name,"cfbd",players]);counts[year]+=1
    for year,rows in cfbd_draft_pools(cfbd_rosters,cfbd_classes,teams).items():
        for uid,draft_pool in rows:add_draft_class(draft,uid,year,CFBD+str(year)+".csv",draft_pool,3)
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
                source=NCAA_HISTORY+"ncaa_mfb_rosters/ncaa_mfb_rosters_"+str(year)+".csv.gz"
                add_draft_class(draft,uid,year,source,pool,1)
                players=lineup(pool)
                if players:
                    replace_pool(alltime,uid,year,source,pool)
                    put_lineup(index,counts,uid,[year,name,"ncaa-history",players,source])
                else:
                    add_alltime_pool(alltime,uid,year,source,pool)
    # Official school athletic roster archives (FBS 1998-2003 and Division II
    # and lower). The compact cache is refreshed separately by import-college-official.py.
    official_details=[]
    for season in official_college_rows():
        year=season.get("year");team=season.get("team");source=season.get("source")
        if year not in years or not team:continue
        key=school_key(team)
        entry={"year":year,"team":team,"division":season.get("division","D2"),"source":source,"complete":False,"players":0,"validPositions":0,"missingPositions":0,"missingSlots":[],"note":""}
        official_details.append(entry)
        if key not in teams:
            entry["note"]="No matching native school";continue
        uid,name=teams[key]
        pool,raw,missing=official_pool(season)
        add_alltime_pool(alltime,uid,year,source,pool)
        add_draft_class(draft,uid,year,source,pool,2)
        entry["players"]=raw;entry["validPositions"]=len(pool);entry["missingPositions"]=missing
        existing=next((r for r in index[uid] if r[0]==year),None)
        players=lineup(pool)
        if players and (not existing or existing[2]=="cfbd"):
            replace_pool(alltime,uid,year,source,pool)
            put_lineup(index,counts,uid,[year,name,"official-school",players,source])
            entry["complete"]=True;entry["note"]="Imported complete 24-slot lineup"
        elif existing:
            entry["complete"]=True;entry["note"]="Season already covered by higher-priority NCAA source"
        else:
            for slot in SLOTS:
                if not any(r[3] in ALIASES[slot] for r in pool.values()):entry["missingSlots"].append(slot)
            if not entry["missingSlots"]:entry["missingSlots"]=["position conflict (scarce overlapping positions)"]
            entry["note"]="Incomplete: needs 24-slot lineup"
    if 2025 in years:
        for key,pool in extract(fetch(NCAA+"all.csv"),2025,"ncaa").items():
            if key not in teams:continue
            uid,name=teams[key]
            add_alltime_pool(alltime,uid,2025,NCAA+"all.csv",pool)
            add_draft_class(draft,uid,2025,NCAA+"all.csv",pool,1)
            if any(r[0]==2025 for r in index[uid]):continue
            players=lineup(pool)
            if players:index[uid].append([2025,name,"ncaa",players]);counts[2025]+=1
    moment_coverage=[];moment_variants={}
    for season in moment_college_rows():
        year=season["year"];team=season["team"];source=season["source"];key=school_key(team)
        if year not in years:continue
        if key not in teams or int(teams[key][0])!=season["teamUid"]:raise ValueError("Historic native team mapping changed: "+team)
        uid,name=teams[key];pool,raw,missing=official_pool(season)
        players=lineup(pool,season.get("preferred",[]),season.get("preferredSlots"))
        if not players:raise ValueError("Incomplete official moment roster: "+team+" "+str(year))
        put_lineup(index,counts,uid,[year,name,"official-moment",players,source])
        replace_pool(alltime,uid,year,source,pool)
        moment_coverage.append({"year":year,"team":name,"uid":uid,"source":source,"eligiblePlayers":len(pool),"rawPlayers":raw,"positionUnmapped":missing})
        if uid==138 and year==2017:
            variant=lineup(pool,season.get("preferred",[]),{**season.get("preferredSlots",{}),"QB":"Tua Tagovailoa"})
            if not variant or slug(variant[0][1]+variant[0][2])!="tuatagovailoa":raise ValueError("Missing official Tua QB variant")
            moment_variants["college-2018-cfp-national-championship"]=[uid,year,name,source,variant]
    index={str(uid):sorted(rows,key=lambda r:-r[0]) for uid,rows in index.items() if rows}
    if not index or any(counts[y]==0 for y in years if y>=2020):raise SystemExit("Regression: recent season has no complete lineups")
    coverage={str(y):dict(Counter(divisions.get(int(uid),"Other") for uid,rows in index.items() if any(r[0]==y for r in rows))) for y in years}
    # This is the division assigned by the current native game, not historical alignment.
    official_summary={}
    for entry in official_details:
        row=official_summary.setdefault(str(entry["year"]),{"seasons":0,"complete":0,"incomplete":0,"missingPositions":0})
        row["seasons"]+=1;row["complete" if entry["complete"] else "incomplete"]+=1;row["missingPositions"]+=entry["missingPositions"]
    draft_index=write_draft_classes(a.output.parent,draft,uid_names,divisions)
    manifest={"requestedYears":years,"nativeDivisionCounts":coverage,"nativeTeams":dict(Counter(divisions.values())),"supplementErrors":errors,
        "collegeDraftClasses":draft_index,
        "officialMomentRosters":moment_coverage,"officialCollegeSources":{"description":"Official school athletic roster archives (Sidearm pages, FBS 1998-2003 and D2 2006-2025) with verified season titles. Complete means a full 24-slot native lineup was imported or the season was already covered.","summary":official_summary,"seasons":official_details}}
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.with_name("historical-roster-coverage.json").write_text(json.dumps(manifest,indent=2),encoding="utf-8")
    print("Historical roster division coverage (native alignment):",json.dumps(coverage,sort_keys=True))
    if errors:print("Supplement download issues:",json.dumps(errors))
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text("window.RBUImportedRosterIndex="+json.dumps(index,ensure_ascii=True,separators=(",",":"))+";\n",encoding="utf-8")
    a.output.with_name("expansion-college-moment-variants.js").write_text("window.RBUCollegeMomentVariants="+json.dumps(moment_variants,ensure_ascii=True,separators=(",",":"))+";\n",encoding="utf-8")
    write_alltime_pools(a.output.parent,alltime)
    print("Historical exhibition import:",sum(counts.values()),"lineups across",len(index),"native teams;",dict(sorted(counts.items())))
    print("Historical college draft classes:",len(draft_index),"years;",sum(v["players"] for v in draft_index.values()),"upperclassmen")
if __name__=="__main__":main()
