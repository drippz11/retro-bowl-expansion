"""Build the permanent Retro Bowl Expansion master team registry.

Sources (all local build artifacts or the native game data):
- Native Teams_CO.txt / d2/Teams_CO.txt / Conferences_CO.txt / lookup.csv
- Historical conference membership archive (sportsdataverse / CFBD, 1998-2026)
- nflverse historical opening roster index for NFL club season coverage
No establishment dates, championships or names are invented. Unknown fields stay null.
"""
import argparse,csv,importlib.util,json,re,sys
from collections import defaultdict
from pathlib import Path

ROOT=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("hist_exhibition",ROOT/"import-historical-exhibition.py")
H=importlib.util.module_from_spec(spec);spec.loader.exec_module(H)
TIER={"1":"FBS","2":"FCS","3":"D2","4":"D3","FBS":"FBS","FCS":"FCS","D2":"D2","D3":"D3"}
SUBDIV={"cfb:fbs":"FBS","cfb:fcs":"FCS","cfb:d2":"D2","cfb:d3":"D3"}
NFL_CLUBS=[
 ("ARI","Arizona Cardinals","Arizona","Cardinals",["ARZ"]),("ATL","Atlanta Falcons","Atlanta","Falcons",[]),
 ("BAL","Baltimore Ravens","Baltimore","Ravens",["BLT"]),("BUF","Buffalo Bills","Buffalo","Bills",[]),
 ("CAR","Carolina Panthers","Carolina","Panthers",[]),("CHI","Chicago Bears","Chicago","Bears",[]),
 ("CIN","Cincinnati Bengals","Cincinnati","Bengals",[]),("CLE","Cleveland Browns","Cleveland","Browns",["CLV"]),
 ("DAL","Dallas Cowboys","Dallas","Cowboys",[]),("DEN","Denver Broncos","Denver","Broncos",[]),
 ("DET","Detroit Lions","Detroit","Lions",[]),("GB","Green Bay Packers","Green Bay","Packers",[]),
 ("HOU","Houston Texans","Houston","Texans",["HST"]),("IND","Indianapolis Colts","Indianapolis","Colts",[]),
 ("JAX","Jacksonville Jaguars","Jacksonville","Jaguars",["JAC"]),("KC","Kansas City Chiefs","Kansas City","Chiefs",[]),
 ("LA","Los Angeles Rams","Los Angeles","Rams",["LAR","RAM","SL","STL"]),("LAC","Los Angeles Chargers","Los Angeles","Chargers",["SD"]),
 ("LV","Las Vegas Raiders","Las Vegas","Raiders",["OAK"]),("MIA","Miami Dolphins","Miami","Dolphins",[]),
 ("MIN","Minnesota Vikings","Minnesota","Vikings",[]),("NE","New England Patriots","New England","Patriots",[]),
 ("NO","New Orleans Saints","New Orleans","Saints",[]),("NYG","New York Giants","New York","Giants",[]),
 ("NYJ","New York Jets","New York","Jets",[]),("PHI","Philadelphia Eagles","Philadelphia","Eagles",[]),
 ("PIT","Pittsburgh Steelers","Pittsburgh","Steelers",[]),("SEA","Seattle Seahawks","Seattle","Seahawks",[]),
 ("SF","San Francisco 49ers","San Francisco","49ers",[]),("TB","Tampa Bay Buccaneers","Tampa Bay","Buccaneers",[]),
 ("TEN","Tennessee Titans","Tennessee","Titans",[]),("WAS","Washington Commanders","Washington","Commanders",["WSH"])
]

def rows_tsv(path):
    with Path(path).open(encoding="utf-8-sig",newline="") as f:
        return list(csv.DictReader(f,delimiter="\t"))

def load_native(game):
    teams={}
    for rel in ("html5game/v2/Teams_CO.txt","html5game/v2/d2/Teams_CO.txt"):
        p=game/rel
        if not p.exists():continue
        for r in rows_tsv(p):
            uid=r.get("uid","").strip()
            if not uid.isdigit():continue
            uid=int(uid)
            if uid in teams and teams[uid]["name"]!=r.get("name"):
                raise ValueError(f"Native team UID conflict: {uid}")
            teams[uid]=r
    confs={}
    p=game/"html5game/v2/Conferences_CO.txt"
    if p.exists():
        for r in rows_tsv(p):
            if r.get("uid","").isdigit():confs[int(r["uid"])]=r
    return teams,confs

def load_history(path):
    if not path or not Path(path).exists():return [],{},{}
    doc=json.loads(Path(path).read_text(encoding="utf-8"))
    data=doc.get("data",{})
    groups={r["group_id"]:r for r in data.get("cfb_group_seasons.csv",[]) if r.get("group_id")}
    rows=[r for r in data.get("cfb_team_group_seasons.csv",[]) if str(r.get("season","")).isdigit()]
    sources=doc.get("sources",{})
    return rows,groups,sources

def load_nfl_years(path):
    if not path or not Path(path).exists():return []
    text=Path(path).read_text(encoding="utf-8")
    m=re.search(r"window\.RBUNFLRosterIndex=(\{.*\})\s*;",text,re.S)
    if not m:return []
    try:
        data=json.loads(m.group(1))
        return sorted(int(y) for y in data if data[y] and len(data[y])==32)
    except Exception:return []

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--game",type=Path,required=True)
    ap.add_argument("--conferences",type=Path)
    ap.add_argument("--nfl",type=Path)
    ap.add_argument("--output",type=Path,required=True)
    a=ap.parse_args()
    native,confs=load_native(a.game)
    hist_rows,groups,hist_sources=load_history(a.conferences)
    nfl_years=load_nfl_years(a.nfl)

    native_key=defaultdict(list)
    for uid,r in native.items():native_key[H.school_key(r.get("name",""))].append(uid)
    def native_for(name):
        k=H.school_key(name)
        ids=native_key.get(k,[])
        return ids[0] if len(ids)==1 else None
    native_meta={}
    for uid,r in native.items():
        c=confs.get(int(r["conference"])) if r.get("conference","").isdigit() else None
        league=TIER.get(c.get("tier","") if c else "") or TIER.get(c.get("real_life_tier_name","") if c else "") or "Unknown"
        native_meta[uid]={"uid":uid,"name":r["name"],"tla":r.get("tla") or "", "conference":int(r["conference"]) if r.get("conference","").isdigit() else None,
            "conferenceName":c.get("name") if c else None,"league":league,"state":r.get("state") or None,
            "colors":{"helmet":r.get("colhelmet"),"shirt":r.get("colshirt"),"pants":r.get("colpants"),"tertiary":r.get("coltertiary")},
            "rivalNativeUid":int(r["rival"]) if r.get("rival","").lstrip("-").isdigit() and int(r["rival"])>=0 else None}

    by_hist=defaultdict(list)
    for r in hist_rows:
        by_hist[str(r["team_id"])].append(r)
    merged={} # native uid -> dict
    hist_only=[]
    for tid,rs in by_hist.items():
        rs=sorted(rs,key=lambda r:int(r["season"]))
        names=[]
        for r in rs:
            if r["team_name"] and r["team_name"] not in names:names.append(r["team_name"])
        candidate_ids=[native_for(n) for n in names]
        candidate_ids=[x for x in candidate_ids if x is not None]
        uid=candidate_ids[0] if candidate_ids and len(set(candidate_ids))==1 else None
        if uid is None:
            # Try all names against alias normalization; never attach an ambiguous identity.
            matched={native_for(H.school_key(n)) for n in names}
            matched.discard(None)
            if len(matched)==1:uid=next(iter(matched))
        season_conf={};season_div={}
        for r in rs:
            y=r["season"]; g=groups.get(r.get("conference_id",""),{})
            season_conf[y]=g.get("name") or r.get("conference_id") or None
            season_div[y]=SUBDIV.get(r.get("subdivision_id",""),"Unknown")
        rec={"names":names,"seasons":sorted({str(r["season"]) for r in rs}),"conferenceByYear":season_conf,"divisionByYear":season_div,
             "abbreviations":sorted({g.get("abbreviation","") for g in [groups.get(r.get("conference_id",""),{}) for r in rs] if g.get("abbreviation")}),
             "espnTeamId":tid if any(r.get("team_id_source")=="espn" for r in rs) else None,"source":"cfb_team_group_seasons"}
        if uid is not None:
            m=merged.setdefault(uid,{"nativeUid":uid,"history":[],"conferenceByYear":{},"divisionByYear":{},"names":set(),"abbreviations":set()})
            m["history"].append({"sourceTeamId":tid,"names":names,"seasons":rec["seasons"]})
            m["conferenceByYear"].update(season_conf);m["divisionByYear"].update(season_div)
            m["names"].update(names);m["abbreviations"].update(rec["abbreviations"])
        else:
            hist_only.append((tid,rec))

    teams=[]
    for uid,meta in sorted(native_meta.items()):
        m=merged.get(uid);hist=meta
        years=set(m["conferenceByYear"]) if m else set()
        conf_by=dict(m["conferenceByYear"]) if m else {}
        div_by=dict(m["divisionByYear"]) if m else {}
        names=set(m["names"]) if m else set();names.add(meta["name"])
        abbr=set(m["abbreviations"]) if m else set()
        if meta["tla"]:abbr.add(meta["tla"])
        latest_div=meta["league"]
        if latest_div=="Unknown" and div_by:
            latest_div=div_by[sorted(div_by)[-1]]
        teams.append({"id":f"cfb:{uid}","sport":"college","league":latest_div,"nativeUid":uid,"nativePlayable":True,
            "nativePresence":True,"name":meta["name"],"names":sorted(names),"abbreviations":sorted(abbr),
            "nativeConference":meta["conferenceName"],"conferenceByYear":conf_by,"divisionByYear":div_by,
            "activeSeasons":sorted(years),"nativeState":meta["state"],"colors":meta["colors"],"rivalNativeUid":meta["rivalNativeUid"],
            "establishmentDate":None,"championshipHistory":None,"stadium":None,"historicalUniforms":None,"location":meta["state"],
            "espnTeamId":(m["history"][0]["sourceTeamId"] if m and m["history"] else None),
            "allTimeRoster":False,"sources":["native_teams"]+(["cfb_team_group_seasons"] if m else [])})
    for tid,rec in sorted(hist_only,key=lambda x:int(x[0]) if x[0].isdigit() else 999999):
        latest=rec["seasons"][-1]
        teams.append({"id":f"cfb-hist:{tid}","sport":"college","league":rec["divisionByYear"].get(latest,"Unknown"),"nativeUid":None,
            "nativePlayable":False,"nativePresence":False,"name":rec["names"][-1],"names":rec["names"],"abbreviations":rec["abbreviations"],
            "nativeConference":None,"conferenceByYear":rec["conferenceByYear"],"divisionByYear":rec["divisionByYear"],
            "activeSeasons":rec["seasons"],"nativeState":None,"colors":None,"rivalNativeUid":None,"espnTeamId":rec["espnTeamId"],
            "establishmentDate":None,"championshipHistory":None,"stadium":None,"historicalUniforms":None,"location":None,
            "allTimeRoster":False,"sources":["cfb_team_group_seasons"]})
    for code,name,city,nickname,aliases in NFL_CLUBS:
        teams.append({"id":f"nfl:{code}","sport":"nfl","league":"NFL","nativeUid":None,"nativePlayable":True,"nativePresence":True,
            "name":name,"names":[name],"abbreviations":[code]+aliases,"historicalCodes":aliases,"city":city,"nickname":nickname,
            "nativeConference":None,"conferenceByYear":{},"divisionByYear":{},"activeSeasons":[str(y) for y in nfl_years] if nfl_years else [],
            "nativeState":None,"colors":None,"rivalNativeUid":None,"espnTeamId":None,"establishmentDate":None,"championshipHistory":None,"stadium":None,"historicalUniforms":None,"location":city,"allTimeRoster":False,
            "sources":["nflverse_weekly_rosters"] if nfl_years else ["nfl_franchise_list"]})
    by_league=defaultdict(int)
    for t in teams:by_league[t["league"]]+=1
    doc={"version":1,"generatedFrom":{"nativeTeams":"Teams_CO.txt + d2/Teams_CO.txt","historicalConferenceArchive":hist_sources,
         "nflCoverageYears":nfl_years},"summary":{"total":len(teams),"byLeague":dict(sorted(by_league.items())),
         "nativePlayable":sum(t["nativePlayable"] for t in teams),"historicalOnly":sum(not t["nativePresence"] for t in teams)},
         "notes":"Observed seasons come from loaded sources. Null means unknown; no establishment date or championship is invented. allTimeRoster is updated by the dashboard build.",
         "teams":teams}
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text(json.dumps(doc,separators=(",",":"),ensure_ascii=True),encoding="utf-8")
    print("Master team registry:",json.dumps(doc["summary"],sort_keys=True))

if __name__=="__main__":main()
