"""
สร้าง docs/data/stops.json จาก 2 แหล่ง:

  1. GTFS "นำทาง" ของ สนข. (CC-BY-4.0) — แหล่งหลัก: ป้าย + สายที่ผ่านแต่ละป้าย
  2. OpenStreetMap (Geofabrik Thailand extract, ODbL) — เติมป้าย/สถานี/ท่าเรือที่ GTFS ไม่มี

    pip install osmium
    python scripts/build_stops.py             # ดาวน์โหลดไฟล์ไป .cache/ ถ้ายังไม่มี
    python scripts/build_stops.py --refresh   # บังคับโหลดใหม่ทั้งสองแหล่ง

ผลลัพธ์:
  routes: [[short_name, long_name, route_type, color], ...]
  stops:  [[lat, lon, kind, name, name_en, network, osm_route_ref, [route_index, ...]], ...]
  kind: b = ป้ายรถเมล์/สถานีขนส่ง, r = สถานีรถไฟ/รถไฟฟ้า, f = ท่าเรือ, v = จุดขึ้นรถตู้ (ไม่มีป้าย)
"""
import argparse
import csv
import datetime as dt
import io
import json
import math
import shutil
import sys
import urllib.request
import zipfile
from collections import defaultdict
from pathlib import Path

import osmium

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / ".cache"
PBF_URL = "https://download.geofabrik.de/asia/thailand-latest.osm.pbf"
GTFS_URL = "https://namtang-api.otp.go.th/download/namtang-gtfs.zip"
DEFAULT_PBF = CACHE / "thailand-latest.osm.pbf"
DEFAULT_GTFS = CACHE / "namtang-gtfs.zip"
DEFAULT_OUT = ROOT / "docs" / "data" / "stops.json"

# กทม. + นนทบุรี ปทุมธานี สมุทรปราการ นครปฐม สมุทรสาคร (min_lat, min_lon, max_lat, max_lon)
DEFAULT_BBOX = (13.45, 99.95, 14.25, 100.95)

# จุดจาก OSM ที่อยู่ใกล้ป้าย GTFS ชนิดเดียวกันภายในระยะนี้ ถือว่าซ้ำ (เมตร)
DEDUP_M = {"b": 40, "r": 200, "f": 120}

RAIL_ROUTE_TYPES = {"0", "1", "2", "5", "7", "11", "12"}
FERRY_ROUTE_TYPES = {"4"}
OSM_RAIL_MODES = ("train", "subway", "light_rail", "monorail", "tram")
VAN_POINT_NAME = "จุดขึ้นลง"  # ชื่อใน GTFS นำทางของจุดขึ้นรถตู้ที่ไม่มีป้าย ("จุดขึ้นลง;visual stop")


# ---------------------------------------------------------------- helpers
def haversine_m(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = (math.sin((p2 - p1) / 2) ** 2
         + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lon2 - lon1) / 2) ** 2)
    return 2 * 6371000 * math.asin(math.sqrt(a))


def in_bbox(lat, lon, bbox):
    return bbox[0] <= lat <= bbox[2] and bbox[1] <= lon <= bbox[3]


def split_th_en(text):
    """'ไทย;English' -> ('ไทย', 'English')"""
    th, _, en = (text or "").partition(";")
    th, en = th.strip(), en.strip()
    return th, ("" if en == th else en)


def download(url, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    print(f"downloading {url} -> {dest}", file=sys.stderr)
    req = urllib.request.Request(url, headers={"User-Agent": "bus-stops-builder/1.0"})
    with urllib.request.urlopen(req, timeout=120) as resp, open(tmp, "wb") as f:
        shutil.copyfileobj(resp, f, length=1 << 20)
    tmp.replace(dest)


# ---------------------------------------------------------------- GTFS
def _csv(zf, name):
    with zf.open(name) as f:
        yield from csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig"))


def load_gtfs(path, bbox):
    """คืน (routes_table, stops) — stops มี index ของ routes ที่ผ่าน"""
    with zipfile.ZipFile(path) as zf:
        stops = {}
        for s in _csv(zf, "stops.txt"):
            try:
                lat, lon = float(s["stop_lat"]), float(s["stop_lon"])
            except ValueError:
                continue
            if in_bbox(lat, lon, bbox):
                stops[s["stop_id"]] = (lat, lon, s.get("stop_name", ""))

        # รวม route ที่ชื่อสั้น+ชื่อยาวเหมือนกัน (เช่นแยก route_id ตามทิศทาง) ให้เป็นสายเดียว
        routes_table, route_key_idx, route_idx = [], {}, {}
        for r in _csv(zf, "routes.txt"):
            short = r.get("route_short_name", "").strip()
            long_th, long_en = split_th_en(r.get("route_long_name", ""))
            key = (short, long_th)
            if key not in route_key_idx:
                route_key_idx[key] = len(routes_table)
                color = r.get("route_color", "").strip()
                routes_table.append([short or long_th, long_th if short else long_en,
                                     int(r.get("route_type") or 3), color])
            route_idx[r["route_id"]] = route_key_idx[key]

        trip_route = {t["trip_id"]: route_idx.get(t["route_id"]) for t in _csv(zf, "trips.txt")}

        stop_routes = defaultdict(set)
        for row in _csv(zf, "stop_times.txt"):
            sid = row["stop_id"]
            if sid in stops:
                ri = trip_route.get(row["trip_id"])
                if ri is not None:
                    stop_routes[sid].add(ri)

    # ตัด route ที่ไม่มีป้ายในพื้นที่ทิ้ง แล้วจัด index ใหม่
    used = sorted({ri for rs in stop_routes.values() for ri in rs})
    remap = {old: new for new, old in enumerate(used)}
    routes_out = [routes_table[i] for i in used]

    out = []
    for sid, (lat, lon, raw_name) in stops.items():
        # สายเดียวกันคนละทิศอาจมีชื่อยาวต่างกัน -> ในป้ายเดียวเก็บชื่อสั้นซ้ำแค่ครั้งเดียว
        ris, seen = [], set()
        for i in sorted(remap[ri] for ri in stop_routes.get(sid, ())):
            if routes_out[i][0] not in seen:
                seen.add(routes_out[i][0])
                ris.append(i)
        types = {str(routes_out[i][2]) for i in ris}
        name, name_en = split_th_en(raw_name)
        if name == VAN_POINT_NAME:  # จุดจอดรถตู้ (ต.xx) ไม่มีป้ายจริง
            kind, name, name_en = "v", "", ""
        else:
            kind = "r" if types & RAIL_ROUTE_TYPES else "f" if types & FERRY_ROUTE_TYPES else "b"
        out.append([round(lat, 5), round(lon, 5), kind, name, name_en, "", "", ris])
    return routes_out, out


# ---------------------------------------------------------------- OSM
def osm_kind(tags):
    if tags.get("construction") or tags.get("proposed") or tags.get("disused") == "yes":
        return None
    if tags.get("highway") == "bus_stop":
        return "b"
    if tags.get("amenity") == "ferry_terminal":
        return "f"
    if tags.get("railway") in ("station", "halt"):
        return "r"
    if tags.get("public_transport") == "station":
        if any(tags.get(m) == "yes" for m in OSM_RAIL_MODES):
            return "r"
        if tags.get("ferry") == "yes":
            return "f"
        return "b"  # สถานีขนส่ง / อู่รถเมล์
    return None


def load_osm(pbf, bbox):
    out = []
    fp = (osmium.FileProcessor(str(pbf), osmium.osm.NODE)
          .with_filter(osmium.filter.KeyFilter("highway", "railway", "public_transport", "amenity")))
    for n in fp:
        if not n.location.valid():
            continue
        lat, lon = n.location.lat, n.location.lon
        if not in_bbox(lat, lon, bbox):
            continue
        tags = {t.k: t.v for t in n.tags}
        kind = osm_kind(tags)
        if not kind:
            continue
        name = tags.get("name") or tags.get("name:th") or ""
        name_en = tags.get("name:en", "")
        out.append([round(lat, 5), round(lon, 5), kind, name,
                    "" if name_en == name else name_en,
                    tags.get("network") or tags.get("operator") or "",
                    tags.get("route_ref", ""), []])
    return out


# ---------------------------------------------------------------- merge
def merge(gtfs_stops, osm_stops):
    """เอา GTFS ทั้งหมด + OSM เฉพาะจุดที่ไม่มีป้าย GTFS ชนิดเดียวกันอยู่ใกล้"""
    cell = 0.002  # ~220 ม.
    grid = defaultdict(list)
    for s in gtfs_stops:
        grid[(int(s[0] / cell), int(s[1] / cell))].append(s)

    def has_twin(o):
        limit = DEDUP_M[o[2]]
        cx, cy = int(o[0] / cell), int(o[1] / cell)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for g in grid.get((cx + dx, cy + dy), ()):
                    if g[2] == o[2] and haversine_m(o[0], o[1], g[0], g[1]) <= limit:
                        return g
        return None

    added = 0
    merged = list(gtfs_stops)
    for o in osm_stops:
        twin = has_twin(o)
        if twin is None:
            merged.append(o)
            added += 1
        else:
            # ป้าย GTFS ไม่มีชื่ออังกฤษ/ผู้ให้บริการ -> ยืมจาก OSM
            if not twin[4] and o[4]:
                twin[4] = o[4]
            if not twin[5] and o[5]:
                twin[5] = o[5]
    merged.sort(key=lambda s: (s[0], s[1]))  # ลำดับคงที่ -> diff ใน git อ่านง่าย
    return merged, added


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--pbf", type=Path, default=DEFAULT_PBF)
    ap.add_argument("--gtfs", type=Path, default=DEFAULT_GTFS)
    ap.add_argument("--out", type=Path, default=DEFAULT_OUT)
    ap.add_argument("--refresh", action="store_true", help="ดาวน์โหลดใหม่แม้มีไฟล์อยู่แล้ว")
    args = ap.parse_args()

    if args.refresh or not args.gtfs.exists():
        download(GTFS_URL, args.gtfs)
    if args.refresh or not args.pbf.exists():
        download(PBF_URL, args.pbf)

    routes, gtfs_stops = load_gtfs(args.gtfs, DEFAULT_BBOX)
    osm_stops = load_osm(args.pbf, DEFAULT_BBOX)
    stops, osm_added = merge(gtfs_stops, osm_stops)

    data = {
        "generated": dt.date.today().isoformat(),
        "sources": [
            "GTFS นำทาง — Office of Transport and Traffic Policy and Planning, Thailand (CC-BY-4.0)",
            "© OpenStreetMap contributors (ODbL), via Geofabrik",
        ],
        "bbox": DEFAULT_BBOX,
        "route_fields": ["short_name", "long_name", "route_type", "color"],
        "routes": routes,
        "stop_fields": ["lat", "lon", "kind", "name", "name_en", "network", "osm_route_ref", "routes"],
        "stops": stops,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")

    counts = {k: sum(1 for s in stops if s[2] == k) for k in "brfv"}
    with_routes = sum(1 for s in stops if s[7] or s[6])
    print(f"wrote {args.out} ({args.out.stat().st_size / 1024:.0f} KB): "
          f"{len(stops)} stops = GTFS {len(gtfs_stops)} + OSM-only {osm_added} "
          f"(bus {counts['b']}, rail {counts['r']}, ferry {counts['f']}, van {counts['v']}); "
          f"{len(routes)} routes; stops with routes {with_routes}", file=sys.stderr)


if __name__ == "__main__":
    main()
