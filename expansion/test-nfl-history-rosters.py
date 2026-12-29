"""Regression checks for NFL historical weekly roster selection."""
import importlib.util
from pathlib import Path
S=importlib.util.spec_from_file_location("nfl",Path(__file__).with_name("import-nfl-history.py"))
N=importlib.util.module_from_spec(S);S.loader.exec_module(N)
SLOTS="QB RB WR WR WR TE OL OL OL OL OL DL DL DL DL OLB OLB MLB DB DB S S K P".split()
RAW={"QB":"QB","RB":"RB","WR":"WR","TE":"TE","OL":"G","DL":"DE","OLB":"OLB","MLB":"MLB","DB":"CB","S":"FS","K":"K","P":"P"}
def row(team,week,pos,i,status="ACT"):
    return {"season":"2017","game_type":"REG","week":str(week),"team":team,"position":RAW[pos],"depth_chart_position":RAW[pos],
            "gsis_id":f"{team}-{week}-{pos}-{i}","full_name":f"Player {team}{pos}{i}","first_name":"Player","last_name":f"{team}{pos}{i}",
            "birth_date":"1990-05-01","status":status,"jersey_number":str(i),"height":"72","weight":"210","college":"Test"}
def lineup_rows(team,week,skip=()):
    rows=[];counts={}
    for pos in SLOTS:
        counts[pos]=counts.get(pos,0)+1
        if pos in skip:continue
        rows.append(row(team,week,pos,counts[pos]))
    return rows
def check_alias():
    rows=lineup_rows("BLT",1)+lineup_rows("SL",1)
    out,opening,weeks=N.convert(rows,2017)
    assert "BAL" in out and "LA" in out and "BLT" not in out and "SL" not in out
    assert weeks.get("BAL")==1 and weeks.get("LA")==1
    idx=N.CLUBS.index("BAL");assert opening[idx] is not None and len(opening[idx])==24
def check_week_fallback():
    rows=lineup_rows("TB",1,skip=("P",))+lineup_rows("TB",2)
    out,opening,weeks=N.convert(rows,2017)
    assert weeks["TB"]==2, weeks
    assert len(opening[N.CLUBS.index("TB")])==24
def check_conflict():
    rows=lineup_rows("MIA",1)
    extra=dict(rows[0]);extra["team"]="NE"
    rows.append(extra)
    out,opening,weeks=N.convert(rows,2017)
    assert "MIA" not in weeks, "conflicted player must not be used"
    assert opening[N.CLUBS.index("MIA")] is None
def check_inactive_ignored():
    rows=lineup_rows("KC",1)
    for r in rows:r["status"]="CUT"
    out,opening,weeks=N.convert(rows,2017)
    assert "KC" not in weeks
def check_age_and_roles():
    rows=lineup_rows("GB",1)
    rows[0]["depth_chart_position"]="LT"
    out,opening,weeks=N.convert(rows,2017)
    assert out["GB"][0]["role"] in N.H.POSITIONS
    assert all(p["age"]==27 for p in out["GB"])
def check_cross_week_unique():
    kc=lineup_rows("KC",1);buf2=lineup_rows("BUF",2);buf3=lineup_rows("BUF",3)
    shared=kc[0]["gsis_id"];buf2[0]["gsis_id"]=shared;buf2[0]["last_name"]="Shared"
    out,opening,weeks=N.convert(kc+buf2+buf3,2017)
    assert weeks["KC"]==1
    assert weeks["BUF"]==3, weeks
    ids=[row[0] for team in opening if team for row in team]
    assert len(ids)==len(set(ids)), "selected player IDs must be unique across clubs"
for name,fn in [("relocated club codes map to native clubs",check_alias),("cross-week listed player stays with one club",check_cross_week_unique),("earliest complete week is selected",check_week_fallback),("same-week dual listings are excluded",check_conflict),("inactive statuses are excluded",check_inactive_ignored),("positions and ages stay source-based",check_age_and_roles)]:
    fn();print("ok -",name)
print("All NFL historical roster importer tests passed.")
