import json,subprocess,sys,tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def tsv(path,header,rows):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text("\t".join(header)+"\n"+"\n".join("\t".join(str(c) for c in r) for r in rows)+"\n",encoding="utf-8")
with tempfile.TemporaryDirectory() as td:
    game=Path(td)/"game"
    tsv(game/"html5game/v2/Teams_CO.txt",["uid","name","tla","conference","division","active","starting","colhelmet","colshirt","colpants","coltertiary","rival","state"],
        [[1,"Alpha State","ALP",10,1,1,1,"#111111","#222222","#333333","#444444",2,"TX"],[2,"Beta College","BET",20,2,1,1,"#aaaaaa","#bbbbbb","#cccccc","#dddddd",-1,"OH"]])
    tsv(game/"html5game/v2/Conferences_CO.txt",["uid","name","tla","tier","real_life_tier_name"],
        [[10,"Premier Conference","PRM",1,"FBS"],[20,"Coastal Conference","CST",2,"FCS"]])
    archive={"sources":{"fixture":"unit test"},"data":{
        "cfb_group_seasons.csv":[{"group_id":"g1","name":"Old Conference","abbreviation":"OLD"},{"group_id":"g2","name":"New Conference","abbreviation":"NEW"}],
        "cfb_team_group_seasons.csv":[
            {"season":2009,"team_id":"101","team_id_source":"espn","team_name":"Alpha State","subdivision_id":"cfb:fbs","conference_id":"g1"},
            {"season":2010,"team_id":"101","team_id_source":"espn","team_name":"Alpha State","subdivision_id":"cfb:fbs","conference_id":"g2"},
            {"season":2009,"team_id":"202","team_id_source":"espn","team_name":"Gamma Normal","subdivision_id":"cfb:fcs","conference_id":"g1"}]}}
    conf=Path(td)/"conferences.json";conf.write_text(json.dumps(archive),encoding="utf-8")
    out=Path(td)/"master.json"
    subprocess.run([sys.executable,str(ROOT/"import-master-teams.py"),"--game",str(game),"--conferences",str(conf),"--output",str(out)],check=True)
    d=json.loads(out.read_text())
    assert d["summary"]["byLeague"]["NFL"]==32, d["summary"]
    ids=[t["id"] for t in d["teams"]];assert len(ids)==len(set(ids))
    byid={t["id"]:t for t in d["teams"]}
    a=byid["cfb:1"];assert a["nativeUid"]==1 and a["nativePlayable"] is True
    assert a["conferenceByYear"]=={"2009":"Old Conference","2010":"New Conference"}
    assert a["divisionByYear"]=={"2009":"FBS","2010":"FBS"}
    assert a["establishmentDate"] is None and a["championshipHistory"] is None and a["stadium"] is None
    g=byid["cfb-hist:202"];assert g["nativeUid"] is None and g["nativePlayable"] is False and g["activeSeasons"]==["2009"]
    assert g["name"]=="Gamma Normal" and "cfb-hist:202"==g["id"]
    nfl=[t for t in d["teams"] if t["sport"]=="nfl"];assert len(nfl)==32
    la=byid["nfl:LA"];assert "STL" in la["abbreviations"] and "OAK" in byid["nfl:LV"]["abbreviations"]
    print("master team registry tests passed")
