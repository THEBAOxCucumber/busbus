"""
ตัวอย่างดึงข้อมูลขนส่งสาธารณะ (ไทย) จากแหล่งฟรี
  1) OpenStreetMap Overpass API  -> ป้ายรถเมล์ / สถานีรถไฟฟ้า รอบพิกัด
  2) GTFS (เช่น feed "นำทาง" ของ สนข.) -> ป้ายใกล้เคียง + สายที่ผ่านป้าย

ต้องใช้: pip install requests
ใช้งาน:
  python transit_demo.py osm  13.7650 100.5383 500
  python transit_demo.py gtfs path/to/namtang_gtfs.zip 13.7650 100.5383 300
"""
import csv
import io
import math
import sys
import zipfile
from collections import defaultdict

import requests

OVERPASS_URL = "https://overpass-api.de/api/interpreter"


# ---------------------------------------------------------------- helpers
def haversine_m(lat1, lon1, lat2, lon2):
    r = 6371000
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


# ---------------------------------------------------------------- 1) OSM
def osm_nearby(lat, lon, radius=500):
    """ป้ายรถเมล์ + สถานีรถไฟ/รถไฟฟ้า ในรัศมี radius เมตร"""
    query = f"""
    [out:json][timeout:25];
    (
      node["highway"="bus_stop"](around:{radius},{lat},{lon});
      node["public_transport"="station"](around:{radius},{lat},{lon});
      node["railway"="station"](around:{radius},{lat},{lon});
    );
    out body;
    """
    resp = requests.post(OVERPASS_URL, data={"data": query},
                         headers={"User-Agent": "transit-demo/1.0"}, timeout=60)
    resp.raise_for_status()
    results = []
    for el in resp.json()["elements"]:
        t = el.get("tags", {})
        kind = "bus_stop" if t.get("highway") == "bus_stop" else "station"
        results.append({
            "type": kind,
            "name_th": t.get("name") or t.get("name:th") or "(ไม่มีชื่อ)",
            "name_en": t.get("name:en", ""),
            "network": t.get("network", ""),        # เช่น BTS, MRT
            "routes": t.get("route_ref", ""),        # สายรถเมล์ (ถ้ามีคนใส่ไว้)
            "lat": el["lat"], "lon": el["lon"],
            "dist_m": round(haversine_m(lat, lon, el["lat"], el["lon"])),
        })
    return sorted(results, key=lambda x: x["dist_m"])


# ---------------------------------------------------------------- 2) GTFS
def _read_csv(zf, name):
    with zf.open(name) as f:
        return list(csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig")))


def gtfs_nearby(zip_path, lat, lon, radius=300):
    """หา stop ใกล้พิกัด แล้วบอกว่ามีสายอะไรผ่านบ้าง (จาก stop_times -> trips -> routes)"""
    with zipfile.ZipFile(zip_path) as zf:
        stops = _read_csv(zf, "stops.txt")
        near = {}
        for s in stops:
            try:
                d = haversine_m(lat, lon, float(s["stop_lat"]), float(s["stop_lon"]))
            except (ValueError, KeyError):
                continue
            if d <= radius:
                near[s["stop_id"]] = (s.get("stop_name", ""), round(d))
        if not near:
            return []

        routes = {r["route_id"]: r for r in _read_csv(zf, "routes.txt")}
        trip_route = {t["trip_id"]: t["route_id"] for t in _read_csv(zf, "trips.txt")}

        # stop_times.txt อาจใหญ่มาก -> อ่านแบบ stream
        stop_routes = defaultdict(set)
        with zf.open("stop_times.txt") as f:
            for row in csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig")):
                sid = row["stop_id"]
                if sid in near:
                    rid = trip_route.get(row["trip_id"])
                    if rid:
                        stop_routes[sid].add(rid)

    out = []
    for sid, (name, dist) in sorted(near.items(), key=lambda kv: kv[1][1]):
        names = sorted({
            routes[r].get("route_short_name") or routes[r].get("route_long_name", r)
            for r in stop_routes[sid] if r in routes
        })
        out.append({"stop_id": sid, "name": name, "dist_m": dist, "routes": names})
    return out


# ---------------------------------------------------------------- main
if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)

    mode = sys.argv[1]
    if mode == "osm":
        lat, lon = float(sys.argv[2]), float(sys.argv[3])
        radius = int(sys.argv[4]) if len(sys.argv) > 4 else 500
        for r in osm_nearby(lat, lon, radius):
            print(f"{r['dist_m']:>5} m  [{r['type']:<8}] {r['name_th']}"
                  f"  {r['network']}  {r['routes']}")
    elif mode == "gtfs":
        path, lat, lon = sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
        radius = int(sys.argv[5]) if len(sys.argv) > 5 else 300
        for r in gtfs_nearby(path, lat, lon, radius):
            print(f"{r['dist_m']:>5} m  {r['name']}  ->  {', '.join(r['routes']) or '-'}")
    else:
        print(__doc__)
