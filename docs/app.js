"use strict";

// ข้อมูลป้าย/สถานีสร้างล่วงหน้าโดย scripts/build_stops.py (GTFS นำทาง + OSM)
// -> ค้นในเครื่อง ไม่เรียก API ภายนอก
const DATA_URL = "data/stops.json";
const DEFAULT_CENTER = [13.7650, 100.5383]; // อนุสาวรีย์ชัยฯ
const SHOW_VANS_KEY = "showVans";

const KIND = {
  b: { icon: "🚌", label: "ป้ายรถเมล์", color: "#1f6feb", size: 6 },
  r: { icon: "🚆", label: "สถานีรถไฟ/รถไฟฟ้า", color: "#bf3989", size: 9 },
  f: { icon: "⛴️", label: "ท่าเรือ", color: "#0e8a7e", size: 8 },
  v: { icon: "🚐", label: "จุดขึ้นรถตู้ (ไม่มีป้าย)", color: "#9a6700", size: 4 },
};
const UNNAMED = { b: "(ป้ายไม่มีชื่อ)", r: "(สถานีไม่มีชื่อ)", f: "(ท่าเรือไม่มีชื่อ)", v: "จุดขึ้นรถตู้" };

const collator = new Intl.Collator("th", { numeric: true });

const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------- map
const map = L.map("map").setView(DEFAULT_CENTER, 16);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);
const resultLayer = L.layerGroup().addTo(map);
let searchArea = null;
let lastPoint = null;

// ---------------------------------------------------------------- data
let dataset = null; // { generated, bbox, stops: [...] }

async function loadData() {
  const res = await fetch(DATA_URL);
  if (!res.ok) throw new Error(`โหลดข้อมูลไม่ได้ (HTTP ${res.status})`);
  const raw = await res.json();
  const routes = raw.routes.map(([name, longName, , color]) => ({ name, longName, color }));
  dataset = {
    generated: raw.generated,
    bbox: raw.bbox,
    stops: raw.stops.map(([lat, lon, kind, name, nameEn, network, osmRef, routeIdx]) => ({
      lat, lon, kind, name, nameEn, network,
      // GTFS เป็นหลัก; ถ้าไม่มีค่อยใช้ route_ref จาก OSM
      routes: routeIdx.length
        ? routeIdx.map((i) => routes[i]).sort((a, b) => collator.compare(a.name, b.name))
        : parseOsmRoutes(osmRef),
    })),
  };
  $("data-date").textContent = `ข้อมูล ณ ${dataset.generated}`;
}

// "8;26;36=2-40" -> ["8", "26", "36 / 2-40"]  (เลขเก่า=เลขใหม่ หลังปฏิรูปสาย)
function parseOsmRoutes(ref) {
  if (!ref) return [];
  return ref.split(/[;,]/).map((s) => s.trim()).filter(Boolean)
    .map((s) => ({ name: s.replace("=", " / "), longName: "", color: "" }));
}

function haversineM(lat1, lon1, lat2, lon2) {
  const r = 6371000, rad = Math.PI / 180;
  const dp = (lat2 - lat1) * rad, dl = (lon2 - lon1) * rad;
  const a = Math.sin(dp / 2) ** 2 +
            Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dl / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(a));
}

function nearby(lat, lon, radius) {
  // กรองกรอบสี่เหลี่ยมก่อน แล้วค่อยคำนวณระยะจริง
  const dLat = radius / 111320;
  const dLon = radius / (111320 * Math.cos(lat * Math.PI / 180));
  const showVans = $("show-vans").checked;
  const out = [];
  for (const s of dataset.stops) {
    if (s.kind === "v" && !showVans) continue;
    if (Math.abs(s.lat - lat) > dLat || Math.abs(s.lon - lon) > dLon) continue;
    const dist = Math.round(haversineM(lat, lon, s.lat, s.lon));
    if (dist <= radius) out.push({ ...s, dist });
  }
  return out.sort((a, b) => a.dist - b.dist);
}

function inCoverage(lat, lon) {
  const [minLat, minLon, maxLat, maxLon] = dataset.bbox;
  return lat >= minLat && lat <= maxLat && lon >= minLon && lon <= maxLon;
}

// ---------------------------------------------------------------- render
function setStatus(text, error = false) {
  const el = $("status");
  el.textContent = text;
  el.className = error ? "error" : "";
}

function popupContent(it) {
  const div = document.createElement("div");
  const b = document.createElement("b");
  b.textContent = `${KIND[it.kind].icon} ${it.name || UNNAMED[it.kind]}`;
  div.append(b);
  const extra = [it.nameEn, it.network, `${it.dist} ม.`].filter(Boolean).join(" · ");
  div.append(document.createElement("br"), extra);
  if (it.routes.length) {
    div.append(document.createElement("br"), `สาย: ${it.routes.map((r) => r.name).join(", ")}`);
  }
  return div;
}

function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

function render(items) {
  const list = $("results");
  list.replaceChildren();
  resultLayer.clearLayers();

  for (const it of items) {
    const k = KIND[it.kind];
    const marker = L.circleMarker([it.lat, it.lon], {
      radius: k.size, color: k.color, weight: 2, fillOpacity: 0.7,
    }).bindPopup(popupContent(it)).addTo(resultLayer);

    const li = el("li", it.name ? "" : "unnamed");
    const row = el("div", "row");
    const icon = el("span", "icon", k.icon);
    icon.title = k.label;
    row.append(icon, el("span", "name", it.name || UNNAMED[it.kind]), el("span", "dist", `${it.dist} ม.`));
    li.append(row);

    const metaText = [it.nameEn, it.network].filter(Boolean).join(" · ");
    if (metaText) li.append(el("div", "meta", metaText));

    if (it.routes.length) {
      const routes = el("div", "routes");
      for (const r of it.routes) {
        const chip = el("span", "chip", r.name);
        if (r.longName) chip.title = r.longName;
        if (/^[0-9a-f]{6}$/i.test(r.color)) chip.style.borderLeft = `4px solid #${r.color}`;
        routes.append(chip);
      }
      li.append(routes);
    }

    li.onclick = () => {
      map.setView([it.lat, it.lon], Math.max(map.getZoom(), 17));
      marker.openPopup();
      $("map").scrollIntoView({ behavior: "smooth" });
    };
    list.append(li);
  }
}

// ---------------------------------------------------------------- search
function search(lat, lon) {
  lastPoint = [lat, lon];
  const r = Number($("radius").value);

  if (searchArea) searchArea.remove();
  searchArea = L.circle([lat, lon], { radius: r, color: "#1f6feb", weight: 1, fillOpacity: 0.05 })
    .addTo(map);
  map.fitBounds(searchArea.getBounds(), { maxZoom: 17 });

  if (!dataset) { setStatus("กำลังโหลดข้อมูล…"); return; } // จะค้นต่อเมื่อโหลดเสร็จ

  const items = nearby(lat, lon, r);
  render(items);
  if (items.length) {
    setStatus(`พบ ${items.length} จุดในรัศมี ${r} ม.`);
  } else if (!inCoverage(lat, lon)) {
    setStatus("จุดนี้อยู่นอกพื้นที่ข้อมูล (กทม. และปริมณฑล)", true);
  } else {
    setStatus(`ไม่พบป้ายหรือสถานีในรัศมี ${r} ม. ลองเพิ่มรัศมี`);
  }
}

// ---------------------------------------------------------------- location
function locate() {
  if (!("geolocation" in navigator)) {
    setStatus("เบราว์เซอร์นี้ไม่รองรับการระบุตำแหน่ง แตะบนแผนที่แทนได้", true);
    return;
  }
  const btn = $("locate");
  btn.disabled = true;
  setStatus("กำลังหาตำแหน่ง…");
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      btn.disabled = false;
      search(pos.coords.latitude, pos.coords.longitude);
    },
    (err) => {
      btn.disabled = false;
      setStatus(err.code === err.PERMISSION_DENIED
        ? "ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง แตะบนแผนที่เพื่อเลือกจุดแทน"
        : "หาตำแหน่งไม่ได้ แตะบนแผนที่เพื่อเลือกจุดแทน", true);
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
  );
}

$("locate").addEventListener("click", locate);
$("radius").addEventListener("change", () => { if (lastPoint) search(...lastPoint); });
$("show-vans").checked = localStorage.getItem(SHOW_VANS_KEY) === "1";
$("show-vans").addEventListener("change", (e) => {
  localStorage.setItem(SHOW_VANS_KEY, e.target.checked ? "1" : "0");
  if (lastPoint) search(...lastPoint);
});
map.on("click", (e) => search(e.latlng.lat, e.latlng.lng));

loadData()
  .then(() => { if (lastPoint) search(...lastPoint); })
  .catch((e) => setStatus(e.message, true));
locate();
