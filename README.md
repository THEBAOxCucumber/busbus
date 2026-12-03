# Open API ฟรีสำหรับข้อมูลการเดินทางในไทย (ป้ายรถเมล์ / รถไฟฟ้า)

## เว็บแอป "ป้ายรถใกล้ฉัน" (`docs/`)

เว็บ static (HTML/JS ล้วน ไม่มี backend) — เปิดแล้วหาตำแหน่งปัจจุบัน หรือแตะบนแผนที่ แล้วแสดงป้ายรถเมล์ / สถานีรถไฟ-รถไฟฟ้า / ท่าเรือ ในรัศมีที่เลือก พร้อมเลขสาย (ถ้ามีใน OSM)

- ข้อมูลอยู่ในไฟล์ [`docs/data/stops.json`](docs/data/stops.json) (~17,400 จุด, 1,743 สาย, ~1.8 MB / ~350 KB เมื่อ gzip) ค้นในเครื่อง ไม่เรียก API ภายนอก
- **แหล่งหลัก: GTFS นำทาง (สนข.)** — ป้าย + สายที่ผ่านแต่ละป้าย (รถเมล์ เลขใหม่/เลขเดิม เช่น `2-38 (8)`, รถตู้ `ต.xx`, BTS/MRT/ARL/รถไฟ, เรือ)
- **เสริมด้วย OpenStreetMap** — ป้าย/สถานี/ท่าเรือที่ GTFS ไม่มี (ไม่มีจุดซ้ำของชนิดเดียวกันในระยะ 40 ม. / 200 ม. สำหรับสถานี / 120 ม. สำหรับท่าเรือ)
- UI แบบแอปมือถือ: แผนที่เต็มจอ + แผ่นรายละเอียดด้านล่าง (ปัด/แตะเพื่อขยาย) + แท็บ ใกล้ฉัน / ป้ายโปรด / เกี่ยวกับ
- **ตัวกรอง** รถเมล์ / รถไฟฟ้า / เรือ / รถตู้ และปุ่มรัศมี (300 ม. → 500 ม. → 1 กม.) — จำค่าไว้ในเบราว์เซอร์
- **หน้าป้าย** — ประเภท ระยะ สายที่ผ่านทั้งหมด ปุ่ม ☆ และปุ่มนำทางเดินเท้า (เปิด Google Maps)
- **ค้นหาสาย** — พิมพ์เลขใหม่/เลขเดิม/ชื่อสาย (เช่น `8`, `2-38`, `ต.84`, `Sukhumvit`) หรือแตะเลขสาย → ถ้ามีหลายเส้นทางให้เลือกก่อน → แสดงเส้นทางบนแผนที่ + ป้ายเรียงตามลำดับการวิ่ง พร้อมป้าย "ใกล้คุณ"
- **วางแผนเดินทาง (แท็บ "เดินทาง")** — ต้นทาง/ปลายทางเลือกจากตำแหน่งปัจจุบัน แตะบนแผนที่ พิมพ์ชื่อป้าย/สถานี หรือกด "ไปที่นี่ / ไปจากที่นี่" ในหน้าป้าย → คำนวณในเบราว์เซอร์ด้วย RAPTOR แบบย่อ (เปลี่ยนสายได้ ≤ 2 ครั้ง, เดินไปป้าย ≤ 700 ม., เดินเปลี่ยนสาย ≤ 300 ม.) ทางที่ขึ้น-ลงป้ายเดียวกันรวมเป็นตัวเลือกเดียวพร้อม "หรือสาย …" · ใช้ตัวกรองประเภทด้านบน (ค่าเริ่มต้นไม่รวมรถตู้)
  - เวลาเป็น**ค่าประมาณ** จากระยะทาง × ความเร็วเฉลี่ย (รถเมล์ 14, รถตู้ 25, เรือ 18, ราง 35 กม./ชม.) + เวลารอรถคงที่ต่อประเภท — ไม่ใช่ตารางเวลาจริง และไม่รู้สภาพจราจร
  - เส้นทางแต่ละสายเก็บแยกทิศไป/กลับ (`patterns`) — หน้าสายมีปุ่ม ⇅ สลับทิศ
- **ป้ายโปรด** — เก็บไว้ใน `localStorage` ของเบราว์เซอร์ (ไม่ซิงก์ข้ามเครื่อง) ถ้าข้อมูลรอบใหม่ขยับพิกัด จะผูกกับป้ายชื่อเดียวกันในระยะ 50 ม. ให้เอง
- ลิงก์ตรง: `?at=13.765,100.5383` ค้นรอบจุดนี้ · `?q=2-38` เปิดเส้นทางสาย · `?from=lat,lon&to=lat,lon` วางแผนเดินทาง
- จุดขึ้นรถตู้ที่ไม่มีป้าย ("จุดขึ้นลง" ใน GTFS, ~7,900 จุด) ปิดไว้ก่อน เปิดด้วยตัวกรอง *รถตู้*
- ครอบคลุม กทม. + นนทบุรี ปทุมธานี สมุทรปราการ นครปฐม สมุทรสาคร (bbox 13.45–14.25 N, 99.95–100.95 E)
- แผนที่ Leaflet + OSM tiles

**สร้าง/อัปเดตข้อมูล:** [`scripts/build_stops.py`](scripts/build_stops.py) ดาวน์โหลด GTFS จาก `namtang-api.otp.go.th` (~41 MB) และ Thailand extract จาก Geofabrik (~330 MB) ไปไว้ใน `.cache/` แล้วรวมเป็น JSON — ไม่ต้องใช้ API key (Transitland API ดาวน์โหลด feed นี้ด้วย key ฟรีไม่ได้: 401)

```bash
pip install osmium
python scripts/build_stops.py            # ใช้ PBF ใน .cache/ ถ้ามีแล้ว
python scripts/build_stops.py --refresh  # บังคับโหลดใหม่
```

GitHub Actions [`update-data.yml`](.github/workflows/update-data.yml) รันให้อัตโนมัติวันที่ 1 ของทุกเดือน (หรือกด *Run workflow* เองในแท็บ Actions) แล้ว commit ไฟล์ใหม่ → Pages อัปเดตตาม

**ทดสอบบนเครื่อง:** `python -m http.server 8000 -d docs` แล้วเปิด <http://localhost:8000> (geolocation ใช้ได้บน `localhost` และ HTTPS เท่านั้น)

**Deploy ด้วย GitHub Pages:** push ขึ้น GitHub → Settings → Pages → Source: *Deploy from a branch* → Branch `main` / โฟลเดอร์ `/docs` → Save — จะได้ URL `https://<user>.github.io/<repo>/`

---

> รวบรวมเมื่อ 3 ธ.ค. 2026 — เงื่อนไขการใช้งานและความสดของข้อมูลอาจเปลี่ยน ควรตรวจสอบกับแหล่งต้นทางก่อนใช้จริง

## สารบัญ
- [สรุปสั้น](#สรุปสั้น)
- [แหล่งข้อมูลระดับโลก (ครอบคลุมไทย)](#แหล่งข้อมูลระดับโลก-ครอบคลุมไทย)
- [แหล่งข้อมูลไทย](#แหล่งข้อมูลไทย)
- [GTFS ของไทย: feed "นำทาง" (สนข.)](#gtfs-ของไทย-feed-นำทาง-สนข)
- [ข้อจำกัด / สิ่งที่ยังไม่มี](#ข้อจำกัด--สิ่งที่ยังไม่มี)
- [โค้ดตัวอย่าง](#โค้ดตัวอย่าง)
- [แนวทางต่อยอด](#แนวทางต่อยอด)
- [แหล่งอ้างอิง](#แหล่งอ้างอิง)

---

## สรุปสั้น

| ต้องการ | ใช้อะไร |
|---|---|
| ตำแหน่งป้ายรถเมล์ / สถานี | **OpenStreetMap Overpass API** (ฟรี ไม่ต้องมี key) |
| สาย + ป้าย + ตารางเวลา (รถเมล์ รถไฟฟ้า รถไฟ เรือ) | **GTFS "นำทาง" ของ สนข.** (CC-BY-4.0) |
| วางแผนการเดินทาง A → B | Self-host **OpenTripPlanner** หรือ **MOTIS** + GTFS + OSM |
| ตำแหน่งรถแบบ real-time | ยังไม่มี API เปิดทางการ |

---

## แหล่งข้อมูลระดับโลก (ครอบคลุมไทย)

| API | ข้อมูลที่ได้ | หมายเหตุ |
|---|---|---|
| **OpenStreetMap – Overpass API** | ป้ายรถเมล์ (`highway=bus_stop`), สถานี (`railway=station`, `public_transport=station`), เส้นทางรถเมล์ (`route=bus`) | ฟรี ไม่ต้องมี key, ข้อมูล กทม. ค่อนข้างครบ แต่ไม่มีตารางเวลา |
| **Transitland** (transit.land) | รวม GTFS feeds ทั่วโลก — สาย / ป้าย / ตารางเวลา | REST API ต้องสมัคร key (มี tier ฟรี มีโควตา) |
| **Mobility Database** (mobilitydatabase.org) | แค็ตตาล็อก GTFS / GTFS-RT / GBFS กว่า 6,000 feeds ใน 99+ ประเทศ | ฟรี, ตรวจ feed ทุกวันและผ่าน GTFS Validator |
| **Transitous** (transitous.org) | Trip planner ขนส่งสาธารณะ (ใช้ MOTIS) | ฟรี / open source, ความครอบคลุมไทยขึ้นกับ GTFS ที่มี |
| **Nominatim / OSRM** | Geocoding, เส้นทางเดิน/ขับรถ | ฟรี แต่ public server จำกัด rate |

## แหล่งข้อมูลไทย

| แหล่ง | ข้อมูลที่ได้ | หมายเหตุ |
|---|---|---|
| **data.go.th** (Open Government Data) | ชุดข้อมูลจาก ขสมก. (สาย/ป้าย), รฟม., รฟท. (สถานี) | ส่วนใหญ่เป็นไฟล์ CSV/JSON, บางชุดมี CKAN API, ความสดไม่สม่ำเสมอ |
| **Data Catalog กระทรวงคมนาคม** | ข้อมูลขนส่งของหน่วยงานในสังกัด | Open data |
| **Longdo Map API** | แผนที่, ค้นหาสถานที่, หาเส้นทาง (มีสถานีรถไฟฟ้า) | Tier ฟรีสำหรับใช้แบบไม่เชิงพาณิชย์, ต้องขอ key |
| **Google Maps Directions (transit)** | วางแผนการเดินทางครบ | ❌ ไม่ฟรี (ฟรีเฉพาะวงเงินเครดิตรายเดือน) |

---

## GTFS ของไทย: feed "นำทาง" (สนข.)

feed ที่ครอบคลุมที่สุดตอนนี้ คือ **`f-th~namtang`** ของ **สำนักงานนโยบายและแผนการขนส่งและจราจร (สนข.)** — ฐานข้อมูลเดียวกับแอป "นำทาง"

- รวมข้อมูลราว **100 ผู้ให้บริการ** เช่น กรมการขนส่งทางบก, กทม., รฟม., รฟท.
- ครอบคลุม รถไฟฟ้า, รถไฟ, รถประจำทาง, เรือ ใน กทม. และปริมณฑล
- รองรับภาษาไทยและอังกฤษ
- **License: CC-BY-4.0** — ใช้ได้ฟรีรวมถึงเชิงพาณิชย์ แต่ต้องให้เครดิต *Office of Transport and Traffic Policy and Planning, Thailand*
- Transitland เก็บไว้กว่า 100 เวอร์ชัน (อัปเดตต่อเนื่อง)
- ยังไม่พบ GTFS-Realtime

**วิธีดาวน์โหลด:** เปิด <https://www.transit.land/feeds/f-th~namtang> ในเบราว์เซอร์ แล้วกด **"Current static GTFS"** (หน้านี้บล็อกการดึงอัตโนมัติ) หรือดูที่ `namtang.otp.go.th`

feed อื่นที่พบ: สายรถไฟ กรุงเทพ–ชุมทางฉะเชิงเทรา บน Mobility Database ([mdb-1831](https://mobilitydatabase.org/feeds/gtfs/mdb-1831/map)) — ขอบเขตแคบ

### โครงสร้างไฟล์ GTFS ที่ใช้บ่อย

| ไฟล์ | เนื้อหา |
|---|---|
| `agency.txt` | ผู้ให้บริการ |
| `stops.txt` | ป้าย / สถานี (`stop_id`, `stop_name`, `stop_lat`, `stop_lon`) |
| `routes.txt` | สาย (`route_short_name`, `route_long_name`, `route_type`) |
| `trips.txt` | เที่ยววิ่งของแต่ละสาย |
| `stop_times.txt` | เวลาถึง/ออกของแต่ละเที่ยวที่แต่ละป้าย (ไฟล์ใหญ่สุด) |
| `calendar.txt` | วันที่ให้บริการ |
| `shapes.txt` | เส้นทางบนแผนที่ (ถ้ามี) |

ความสัมพันธ์: `stops` ← `stop_times` → `trips` → `routes` → `agency`

---

## ข้อจำกัด / สิ่งที่ยังไม่มี

- ❌ **Real-time รถเมล์** (GPS) — ยังไม่มี API เปิดทางการ; แอปอย่าง ViaBus ไม่เปิด public API
- ⚠️ **ตารางเวลา BTS/MRT** — ไม่มี API ทางการโดยตรง ใช้จาก GTFS นำทาง หรือ hardcode ความถี่
- ⚠️ **OSM** — `route_ref` (เลขสายที่ป้าย) อาสาสมัครใส่ไม่ครบทุกป้าย
- ⚠️ **Overpass public server** — ควรจำกัดจำนวน request และใส่ `User-Agent`

---

## โค้ดตัวอย่าง

ไฟล์: [`transit_demo.py`](transit_demo.py) (Python 3, ต้องใช้ `requests`)

```bash
pip install requests

# 1) ป้ายรถเมล์ + สถานี รอบอนุสาวรีย์ชัยฯ รัศมี 500 ม. (OSM)
python transit_demo.py osm 13.7650 100.5383 500

# 2) ป้ายใกล้เคียง + สายที่ผ่าน (จาก GTFS นำทางที่ดาวน์โหลดมา)
python transit_demo.py gtfs namtang_gtfs.zip 13.7650 100.5383 300
```

### Overpass query แบบดิบ

ส่งไปที่ `https://overpass-api.de/api/interpreter` (หรือลองใน <https://overpass-turbo.eu>)

```
[out:json][timeout:25];
(
  node["highway"="bus_stop"](around:500,13.7650,100.5383);
  node["public_transport"="station"](around:500,13.7650,100.5383);
  node["railway"="station"](around:500,13.7650,100.5383);
);
out body;
```

ดึงสถานี BTS ทั้งหมดใน กทม.:

```
[out:json][timeout:60];
area["name:en"="Bangkok"]->.bkk;
node["railway"="station"]["network"~"BTS"](area.bkk);
out body;
```

### แนวคิดของโหมด `gtfs`

1. อ่าน `stops.txt` → กรองป้ายที่อยู่ในรัศมี (Haversine)
2. อ่าน `trips.txt` → map `trip_id → route_id`
3. stream `stop_times.txt` ทีละแถว (ไฟล์ใหญ่) → เก็บว่าป้ายไหนมี route อะไรผ่าน
4. แปลง `route_id` → ชื่อสายจาก `routes.txt`

> หมายเหตุ: สคริปต์ยังไม่ได้ทดสอบกับข้อมูลจริง

---

## แนวทางต่อยอด

1. **ฐานข้อมูลป้าย/สถานี** — ใช้ GTFS นำทางเป็นหลัก เสริมด้วย OSM
2. **Trip planner** — self-host [OpenTripPlanner](https://www.opentripplanner.org/) หรือ [MOTIS](https://github.com/motis-project/motis) โดยป้อน GTFS นำทาง + OSM extract ประเทศไทย (Geofabrik) → ได้ API วางแผนการเดินทางของตัวเอง ไม่มีโควตา
3. **โหลดเข้า DB** — import GTFS เข้า PostgreSQL/PostGIS (เช่น `gtfs-via-postgres`) เพื่อ query เชิงพื้นที่ได้เร็ว
4. **อัปเดตอัตโนมัติ** — ตั้ง job ตรวจเวอร์ชันใหม่ผ่าน Transitland / Mobility Database API

---

## แหล่งอ้างอิง

- Transitland – f-th~namtang: <https://www.transit.land/feeds/f-th~namtang>
- Mobility Database: <https://mobilitydatabase.org/> · mdb-1831: <https://mobilitydatabase.org/feeds/gtfs/mdb-1831/map>
- แอปนำทาง (App Store): <https://apps.apple.com/us/app/id1443449343>
- GTFS Overview (Google, ภาษาไทย): <https://developers.google.com/transit/gtfs?hl=th>
- GTFS Reference: <https://gtfs.org/>
- Overpass API: <https://wiki.openstreetmap.org/wiki/Overpass_API>
