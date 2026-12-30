"""Build small membership index and season-on-demand schedule files from user upload.
Source: Century of College Football Dataset, Jacob Hume / JacobH140, MIT.
Only factual matchup/date/conference fields are used. No scores or players exist.
"""
import argparse,csv,datetime as dt,hashlib,io,json,zipfile
from pathlib import Path
from collections import defaultdict

def build(zip_path,output):
    raw=zip_path.read_bytes()
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        filename="century-of-college-football-main/all_cfb_games_1924_2024.csv"
        info=z.getinfo(filename)
        if info.file_size>12_000_000:raise ValueError("Unexpected CSV size")
        license_text=z.read("century-of-college-football-main/LICENSE").decode("utf-8")
        if "MIT License" not in license_text or "JacobH140" not in license_text:raise ValueError("Missing expected source license")
        rows=list(csv.DictReader(io.TextIOWrapper(z.open(info),encoding="utf-8-sig")))
    games=defaultdict(list);members=defaultdict(dict);seen=set()
    for r in rows:
        if set(r)!={"timestamp","Team1","Team2","Conf1","Conf2"}:raise ValueError("Unexpected CSV columns")
        when=dt.datetime.fromtimestamp(int(r["timestamp"]),dt.timezone.utc)
        year=when.year-(when.month<=2)
        if not 1924<=year<=2024:raise ValueError("Unexpected season")
        home,away=r["Team1"].strip(),r["Team2"].strip()
        hc,ac=r["Conf1"].strip(),r["Conf2"].strip()
        if not home or not away or home==away or any(len(s)>100 for s in (home,away,hc,ac)):raise ValueError("Invalid team or conference")
        key=(r["timestamp"],home,away,hc,ac)
        if key in seen:continue
        seen.add(key)
        games[year].append([when.date().isoformat(),away,home,ac,hc])
        for team,conf in [(home,hc),(away,ac)]:
            if not conf or conf=="Unknown":continue
            previous=members[year].setdefault(team,conf)
            if previous!=conf:raise ValueError("Conflicting conference observations: "+str((year,team)))
    output.mkdir(parents=True,exist_ok=True)
    out=output/"cfb-century";out.mkdir(exist_ok=True)
    index={"version":1,"source":"century-of-college-football-main.zip","attribution":"Jacob Hume (JacobH140); CollegeFootballData factual game data","license":"MIT","sourceSha256":hashlib.sha256(raw).hexdigest(),"rawRows":len(rows),"uniqueGames":sum(map(len,games.values())),"seasons":{}}
    for year in sorted(games):
        grouped=defaultdict(list)
        for team,conf in sorted(members[year].items()):grouped[conf].append(team)
        index["seasons"][year]={"games":len(games[year]),"conferences":dict(sorted(grouped.items()))}
        (out/f"{year}.json").write_text(json.dumps({"year":year,"games":games[year]},ensure_ascii=True,separators=(",",":")),encoding="utf-8")
    (output/"expansion-cfb-century-index.js").write_text("window.RBUCFBCenturyIndex="+json.dumps(index,ensure_ascii=True,separators=(",",":"))+";\n",encoding="utf-8")
    (out/"LICENSE.txt").write_text(license_text,encoding="utf-8")
    return index

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--zip",required=True,type=Path);p.add_argument("--output",required=True,type=Path);a=p.parse_args()
    data=build(a.zip,a.output)
    print("CFB century archive:",data["rawRows"],"rows;",data["uniqueGames"],"unique matchups;",len(data["seasons"]),"seasons")
