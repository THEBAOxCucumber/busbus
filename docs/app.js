"use strict";

// ข้อมูลป้าย/สถานี/สาย สร้างล่วงหน้าโดย scripts/build_stops.py (GTFS นำทาง + OSM)
// -> ค้นในเครื่อง ไม่เรียก API ภายนอก
const DATA_URL = "data/stops.json";
const DEFAULT_CENTER = [13.7650, 100.5383]; // อนุสาวรีย์ชัยฯ
const KINDS_KEY = "kinds:v1";
const RADIUS_KEY = "radius:v1";
const FAVS_KEY = "favs:v1";
const RADII = [300, 500, 1000];
const FAV_RELINK_M = 50; // ข้อมูลรอบใหม่พิกัดขยับได้: หาป้ายชื่อเดียวกันในระยะนี้แทน
const LIST_CHIPS = 8;    // จำนวนเลขสายที่โชว์ในรายการก่อนย่อเป็น "+n"

// Material Icons (Apache 2.0)
const SVG = {
  b: '<svg viewBox="0 0 24 24"><path d="M4 16c0 .88.39 1.67 1 2.22V20c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h8v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4s-8 .5-8 4v10zm3.5 1c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-6H6V6h12v5z"/></svg>',
  r: '<svg viewBox="0 0 24 24"><path d="M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h2.23l2-2H14l2 2h2v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-3.58-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm3.5-7H6V6h5v4zm2 0V6h5v4h-5zm3.5 7c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>',
  f: '<svg viewBox="0 0 24 24"><path d="M20 21c-1.39 0-2.78-.47-4-1.32-2.44 1.71-5.56 1.71-8 0C6.78 20.53 5.39 21 4 21H2v2h2c1.38 0 2.74-.35 4-.99 2.52 1.29 5.48 1.29 8 0 1.26.65 2.62.99 4 .99h2v-2h-2zM3.95 19H4c1.6 0 3.02-.88 4-2 .98 1.12 2.4 2 4 2s3.02-.88 4-2c.98 1.12 2.4 2 4 2h.05l1.89-6.68c.08-.26.06-.54-.06-.78s-.34-.42-.6-.5L20 10.62V6c0-1.1-.9-2-2-2h-3V1H9v3H6c-1.1 0-2 .9-2 2v4.62l-1.29.42c-.26.08-.48.26-.6.5s-.15.52-.06.78L3.95 19zM6 6h12v3.97L12 8 6 9.97V6z"/></svg>',
  v: '<svg viewBox="0 0 24 24"><path d="M17 5H3c-1.1 0-2 .89-2 2v9h2c0 1.65 1.34 3 3 3s3-1.35 3-3h5.5c0 1.65 1.34 3 3 3s3-1.35 3-3H23v-5l-6-6zM3 11V7h4v4H3zm3 6.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM13 11H9V7h4v4zm4.5 6.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM15 11V7h1l4 4h-5z"/></svg>',
  star: '<svg class="i" viewBox="0 0 24 24"><path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>',
  starO: '<svg class="i" viewBox="0 0 24 24"><path d="m22 9.24-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z"/></svg>',
  me: '<svg class="ci" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.5" fill="none" stroke="#C8457A" stroke-width="2.2"/><circle cx="12" cy="12" r="3.1" fill="#C8457A"/><path fill="none" stroke="#FBBF24" stroke-width="2.2" stroke-linecap="round" d="M12 2v3.4M12 18.6V22M2 12h3.4M18.6 12H22"/></svg>',
  pin: '<svg class="ci" viewBox="0 0 24 24" aria-hidden="true"><path fill="#3B82F6" d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z"/><path fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" d="M12 6.3v5.4M9.3 9h5.4"/></svg>',
  flag: '<svg class="ci" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="11" cy="19.6" rx="8" ry="2.6" fill="#A0522D"/><path fill="none" d="M10 19.5V3.8" stroke="#FBBF24" stroke-width="2" stroke-linecap="round"/><path fill="#FBBF24" d="M11 3h6.6a1.2 1.2 0 0 1 1.2 1.2v4.1a1.2 1.2 0 0 1-1.2 1.2H11z"/></svg>',
  pinX: '<svg class="ci" viewBox="0 0 24 24" aria-hidden="true"><path fill="#C8457A" d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z"/><path fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" d="m9.9 6.9 4.2 4.2m0-4.2-4.2 4.2"/></svg>',
  starC: '<svg class="ci" viewBox="0 0 24 24" aria-hidden="true"><path fill="#FBBF24" stroke="#FBBF24" stroke-width="1.2" stroke-linejoin="round" d="m12 2.8 2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17l-5.7 3.1 1.2-6.3-4.6-4.4 6.3-.8z"/></svg>',
  walk: '<svg class="i" viewBox="0 0 24 24"><path d="M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9 7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7"/></svg>',
};

const KIND = {
  b: { label: "ป้ายรถเมล์", unnamed: "(ป้ายไม่มีชื่อ)", size: 26 },
  r: { label: "สถานีรถไฟฟ้า/รถไฟ", unnamed: "(สถานีไม่มีชื่อ)", size: 30 },
  f: { label: "ท่าเรือ", unnamed: "(ท่าเรือไม่มีชื่อ)", size: 28 },
  v: { label: "จุดขึ้นรถตู้", unnamed: "จุดขึ้นรถตู้", size: 20 },
};

const collator = new Intl.Collator("th", { numeric: true });
const $ = (id) => document.getElementById(id);
const isWide = () => window.matchMedia("(min-width: 720px)").matches;

function emptyState(svg, text) {
  const d = el("div", "empty with-icon");
  d.append(icon(svg, "empty-ico"), el("span", "", text));
  return d;
}
function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}
function icon(svg, className = "") { // svg มาจากค่าคงที่ SVG ด้านบนเท่านั้น
  const s = el("span", className);
  s.innerHTML = svg;
  return s;
}
function readJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
const displayName = (s) => s.name || KIND[s.kind].unnamed;
const fmtDist = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} กม.` : `${m} ม.`);

// ---------------------------------------------------------------- map
const map = L.map("map", { zoomControl: false, attributionControl: false }).setView(DEFAULT_CENTER, 15);
L.control.attribution({ position: "topright", prefix: false }).addTo(map);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  className: "tiles",
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);
const layer = L.layerGroup().addTo(map);
const markerByKey = new Map();
let selectedKey = null;
let meMarker = null;

function pinIcon(kind, selected = false) {
  const size = KIND[kind].size;
  return L.divIcon({
    className: "",
    html: `<div class="pin k-${kind}${selected ? " sel" : ""}">${SVG[kind]}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}
function dotIcon(near) {
  return L.divIcon({ className: "", html: `<div class="dot${near ? " near" : ""}"></div>`, iconSize: [14, 14], iconAnchor: [7, 7] });
}

function addMarker(stop, iconObj, onClick) {
  const m = L.marker([stop.lat, stop.lon], { icon: iconObj, keyboard: false }).addTo(layer);
  m.baseIcon = iconObj;
  m.on("click", onClick);
  markerByKey.set(stopKey(stop), m);
  return m;
}
function selectMarker(stop) {
  const prev = markerByKey.get(selectedKey);
  if (prev) { prev.setIcon(prev.baseIcon); prev.setZIndexOffset(0); }
  selectedKey = stop ? stopKey(stop) : null;
  const m = stop && markerByKey.get(selectedKey);
  if (m) { m.setIcon(pinIcon(stop.kind, true)); m.setZIndexOffset(1000); }
}
function clearMap() {
  layer.clearLayers();
  markerByKey.clear();
  selectedKey = null;
}

// ส่วนของแผนที่ที่แผ่นด้านล่างบังอยู่ (มือถือเท่านั้น)
const sheetOverlap = () => (isWide() ? 0 : $("sheet").offsetHeight);
function fitPoints(latlngs, maxZoom = 17) {
  if (!latlngs.length) return;
  map.fitBounds(L.latLngBounds(latlngs), {
    paddingTopLeft: [24, 24],
    paddingBottomRight: [24, sheetOverlap() + 24],
    maxZoom,
  });
}
function focusPoint(lat, lon, zoom) {
  const z = Math.max(map.getZoom(), zoom);
  const px = map.project([lat, lon], z).add([0, sheetOverlap() / 2]);
  map.setView(map.unproject(px, z), z);
}

function setMe(lat, lon) {
  if (!meMarker) {
    meMarker = L.marker([lat, lon], {
      icon: L.divIcon({ className: "", html: '<div class="me"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }),
      interactive: false,
      keyboard: false,
    }).addTo(map);
  } else {
    meMarker.setLatLng([lat, lon]);
  }
}

// ---------------------------------------------------------------- data
let dataset = null; // { generated, bbox, stops, routes, byKey, byName }
const stopKey = (s) => `${s.lat},${s.lon}`;

async function loadData() {
  const res = await fetch(DATA_URL);
  if (!res.ok) throw new Error(`โหลดข้อมูลไม่ได้ (HTTP ${res.status})`);
  const raw = await res.json();
  const routes = raw.routes.map(([name, longName, type, color, stopIdx]) => ({ name, longName, type, color, stopIdx }));
  const stops = raw.stops.map(([lat, lon, kind, name, nameEn, network, osmRef, routeIdx]) => ({
    lat, lon, kind, name, nameEn, network,
    // GTFS เป็นหลัก; ถ้าไม่มีค่อยใช้ route_ref จาก OSM (ไม่มีเส้นทาง)
    routes: routeIdx.length
      ? routeIdx.map((i) => routes[i]).sort((a, b) => collator.compare(a.name, b.name))
      : parseOsmRoutes(osmRef),
  }));
  const byName = new Map();
  const patterns = [];               // เที่ยววิ่งแต่ละทิศ: { route, dir, stops, cum (นาทีสะสม) }
  const stopPatterns = new Map();    // stop -> [[pattern, index], ...]
  for (const r of routes) {
    r.patterns = r.stopIdx.map((seq, dir) => {
      const p = { route: r, dir, stops: seq.map((i) => stops[i]) };
      p.cum = cumulativeMinutes(p);
      patterns.push(p);
      p.stops.forEach((s, i) => {
        if (!stopPatterns.has(s)) stopPatterns.set(s, []);
        stopPatterns.get(s).push([p, i]);
      });
      return p;
    });
    r.stops = r.patterns[0]?.stops ?? [];
    delete r.stopIdx;
    if (!byName.has(r.name)) byName.set(r.name, []);
    byName.get(r.name).push(r);
  }
  const grid = new Map();
  for (const s of stops) {
    const k = cellOf(s.lat, s.lon);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(s);
  }
  dataset = {
    generated: raw.generated,
    bbox: raw.bbox,
    stops,
    routes,
    patterns,
    stopPatterns,
    grid,
    byKey: new Map(stops.map((s) => [stopKey(s), s])),
    byName,
  };
  fillRouteSuggestions();
  relinkFavs();
}

// ---------------------------------------------------------------- spatial index
const CELL = 0.003; // ~330 ม.
const cellOf = (lat, lon) => `${Math.floor(lat / CELL)},${Math.floor(lon / CELL)}`;
function stopsWithin(lat, lon, radiusM) {
  const n = Math.ceil(radiusM / 320);
  const cy = Math.floor(lat / CELL), cx = Math.floor(lon / CELL);
  const out = [];
  for (let dy = -n; dy <= n; dy++) {
    for (let dx = -n; dx <= n; dx++) {
      for (const s of dataset.grid.get(`${cy + dy},${cx + dx}`) || []) {
        const d = haversineM(lat, lon, s.lat, s.lon);
        if (d <= radiusM) out.push({ stop: s, dist: Math.round(d) });
      }
    }
  }
  return out;
}

// "8;26;36=2-40" -> "8", "26", "36 / 2-40"  (เลขเก่า=เลขใหม่ หลังปฏิรูปสาย)
function parseOsmRoutes(ref) {
  if (!ref) return [];
  return ref.split(/[;,]/).map((s) => s.trim()).filter(Boolean)
    .map((s) => ({ name: s.replace("=", " / "), longName: "", color: "", stops: [] }));
}

function fillRouteSuggestions() {
  const list = $("route-list");
  for (const name of [...dataset.byName.keys()].sort(collator.compare)) {
    const opt = document.createElement("option");
    opt.value = name;
    const long = dataset.byName.get(name)[0].longName;
    if (long) opt.textContent = long;
    list.append(opt);
  }
}

function haversineM(lat1, lon1, lat2, lon2) {
  const r = 6371000, rad = Math.PI / 180;
  const dp = (lat2 - lat1) * rad, dl = (lon2 - lon1) * rad;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dl / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(a));
}
const distFrom = (p, s) => (p ? Math.round(haversineM(p[0], p[1], s.lat, s.lon)) : null);

function nearby(lat, lon, radius) {
  const dLat = radius / 111320;
  const dLon = radius / (111320 * Math.cos(lat * Math.PI / 180));
  const out = [];
  for (const s of dataset.stops) {
    if (!kinds.has(s.kind)) continue;
    if (Math.abs(s.lat - lat) > dLat || Math.abs(s.lon - lon) > dLon) continue;
    const dist = Math.round(haversineM(lat, lon, s.lat, s.lon));
    if (dist <= radius) out.push({ stop: s, dist });
  }
  return out.sort((a, b) => a.dist - b.dist);
}

function inCoverage(lat, lon) {
  const [minLat, minLon, maxLat, maxLon] = dataset.bbox;
  return lat >= minLat && lat <= maxLat && lon >= minLon && lon <= maxLon;
}

// "2-38 (8)" ตรงกับ "2-38", "8" หรือชื่อเต็ม — แต่ "8" ไม่ตรงกับ "18" / "108"
function routeMatches(name, q) {
  const n = name.toLowerCase();
  return n === q || n.split(/[\s()/]+/).includes(q);
}

// ---------------------------------------------------------------- journey planner
// เวลาเป็นค่าประมาณจากระยะทาง ไม่ใช่ตารางเวลาจริง (GTFS นำทางส่วนใหญ่ใช้ frequencies)
const WALK_M_PER_MIN = 75;
const WALK_DETOUR = 1.25;      // ทางเดินจริงยาวกว่าเส้นตรง
const RIDE_DETOUR = 1.15;
const ACCESS_M = 700;          // ระยะเดินไปป้ายแรก / จากป้ายสุดท้าย
const ACCESS_FAR_M = 1500;     // ถ้าไม่มีป้ายในระยะปกติ
const TRANSFER_M = 300;        // ระยะเดินตอนเปลี่ยนสาย
const TRANSFER_PENALTY = 3;    // นาที (ความไม่สะดวกของการเปลี่ยนสาย)
const MAX_RIDES = 3;           // เปลี่ยนสายได้สูงสุด 2 ครั้ง
const WALK_ONLY_MAX_M = 2000;

const walkMin = (m) => (m * WALK_DETOUR) / WALK_M_PER_MIN;
const isRail = (r) => r.type === 0 || r.type === 1 || r.type === 2 || r.type === 12;
function modeOf(r) {
  if (isRail(r)) return "rail";
  if (r.type === 4) return "boat";
  if (/^ต\./.test(r.name)) return "van";
  return "bus";
}
const SPEED_KMH = { rail: 35, boat: 18, van: 25, bus: 14 };
const DWELL_MIN = { rail: 0.5, boat: 1, van: 0.3, bus: 0.3 };
const WAIT_MIN = { rail: 4, boat: 10, van: 10, bus: 8 };

function cumulativeMinutes(p) {
  const mode = modeOf(p.route);
  const perM = 60 / (SPEED_KMH[mode] * 1000);
  const cum = [0];
  for (let i = 1; i < p.stops.length; i++) {
    const a = p.stops[i - 1], b = p.stops[i];
    cum.push(cum[i - 1] + haversineM(a.lat, a.lon, b.lat, b.lon) * RIDE_DETOUR * perM + DWELL_MIN[mode]);
  }
  return cum;
}

/**
 * RAPTOR แบบย่อ: รอบที่ r = ขึ้นรถ r+1 เที่ยว
 * คืนตัวเลือก [{ total, legs, rides, walkM, key }] เรียงจากเร็วสุด
 */
function planJourneys(from, to) {
  const access = (pt) => {
    const near = stopsWithin(pt.lat, pt.lon, ACCESS_M);
    return near.length ? near : stopsWithin(pt.lat, pt.lon, ACCESS_FAR_M);
  };
  const O = access(from);
  const D = access(to);
  const egress = new Map(D.map((e) => [e.stop, e.dist]));
  const options = [];
  const bestArr = new Map();
  let bound = Infinity; // เวลาดีที่สุดที่เจอแล้ว ใช้ตัดทางที่ช้าเกินไป

  // label = จุดที่ขึ้นรถได้: { t, walkM, from (ป้ายที่ลงก่อนหน้า | null=ต้นทาง), arr }
  let B = new Map(O.map((e) => [e.stop, { t: walkMin(e.dist), walkM: e.dist, from: null, arr: null }]));

  for (let round = 0; round < MAX_RIDES && B.size; round++) {
    const A = new Map();
    const pats = new Set();
    for (const s of B.keys()) {
      for (const [p] of dataset.stopPatterns.get(s) || []) if (modeAllowed(p.route)) pats.add(p);
    }

    for (const p of pats) {
      const wait = WAIT_MIN[modeOf(p.route)];
      let on = null;   // { t0, bi, label }
      let best = null; // ตัวเลือกที่ดีที่สุดของเที่ยวนี้ในรอบนี้
      for (let k = 0; k < p.stops.length; k++) {
        const s = p.stops[k];
        if (on) {
          const t = on.t0 + p.cum[k] - p.cum[on.bi];
          const arr = { t, p, bi: on.bi, ai: k, label: on.label };
          if (t < (bestArr.get(s) ?? Infinity) && t < bound + 30) { bestArr.set(s, t); A.set(s, arr); }
          const eg = egress.get(s);
          if (eg !== undefined) {
            const total = t + walkMin(eg);
            if (!best || total < best.total) best = { total, arr, egressM: eg, alight: s };
          }
        }
        const lb = B.get(s);
        if (lb) {
          const t0 = lb.t + wait;
          if (!on || t0 < on.t0 + p.cum[k] - p.cum[on.bi]) on = { t0, bi: k, label: lb };
        }
      }
      if (best) {
        options.push(buildOption(best));
        bound = Math.min(bound, best.total);
      }
    }

    // เดินไปป้ายใกล้ ๆ เพื่อเปลี่ยนสาย
    const next = new Map();
    for (const [s, arr] of A) {
      for (const { stop: n, dist } of stopsWithin(s.lat, s.lon, TRANSFER_M)) {
        const t = arr.t + walkMin(dist) + TRANSFER_PENALTY;
        if (t < (next.get(n)?.t ?? Infinity)) next.set(n, { t, walkM: dist, from: s, arr });
      }
    }
    B = next;
  }

  const direct = haversineM(from.lat, from.lon, to.lat, to.lon);
  if (direct <= WALK_ONLY_MAX_M) {
    options.push({ total: walkMin(direct), legs: [{ kind: "walk", m: Math.round(direct), from: null, to: null }], rides: 0, walkM: Math.round(direct), key: "walk" });
  }
  return pickOptions(options);
}

function buildOption(best) {
  const legs = [{ kind: "walk", m: best.egressM, from: best.alight, to: null }];
  let arr = best.arr;
  for (;;) {
    legs.unshift({ kind: "ride", p: arr.p, bi: arr.bi, ai: arr.ai });
    const lb = arr.label;
    const boardStop = arr.p.stops[arr.bi];
    legs.unshift({ kind: "walk", m: lb.walkM, from: lb.from, to: boardStop, transfer: lb.from !== null });
    if (lb.from === null) break;
    arr = lb.arr;
  }
  const rides = legs.filter((l) => l.kind === "ride");
  return {
    total: best.total,
    legs,
    rides: rides.length,
    walkM: legs.reduce((sum, l) => sum + (l.kind === "walk" ? l.m : 0), 0),
    key: rides.map((l) => l.p.route.name).join(">"),
  };
}

// ตัวกรองประเภทด้านบนใช้กับการวางแผนด้วย (ค่าเริ่มต้นไม่รวมรถตู้)
const MODE_KIND = { bus: "b", rail: "r", boat: "f", van: "v" };
const modeAllowed = (r) => !kinds.size || kinds.has(MODE_KIND[modeOf(r)]);

function pickOptions(options) {
  // 1) ทางที่ขึ้น-ลงป้ายเดียวกันทุกช่วง = ทางเดียวกัน ต่างแค่เลขสาย -> รวมเป็นตัวเลือกเดียว
  const groups = new Map();
  for (const o of options) {
    const rides = o.legs.filter((l) => l.kind === "ride");
    const sig = rides.length
      ? rides.map((l) => `${stopKey(l.p.stops[l.bi])}>${stopKey(l.p.stops[l.ai])}`).join("|")
      : "walk";
    if (!groups.has(sig)) groups.set(sig, []);
    groups.get(sig).push(o);
  }
  const merged = [];
  for (const list of groups.values()) {
    list.sort((a, b) => a.total - b.total);
    const best = list[0];
    const rideIdx = (o) => o.legs.filter((l) => l.kind === "ride");
    best.alts = rideIdx(best).map((_, i) => [...new Set(list.map((o) => rideIdx(o)[i].p.route.name))]);
    merged.push(best);
  }
  // 2) เลขสายชุดเดียวกันแต่ขึ้นคนละป้าย -> เก็บเฉพาะที่เร็วสุด
  const byKey = new Map();
  for (const o of merged) if (!byKey.has(o.key) || o.total < byKey.get(o.key).total) byKey.set(o.key, o);
  const sorted = [...byKey.values()].sort((a, b) => a.total - b.total);
  const fastest = sorted[0]?.total ?? 0;
  const kept = [];
  for (const o of sorted) {
    if (kept.length >= 6) break;
    if (o.total > fastest * 1.8 + 15) continue;
    // เปลี่ยนสายมากกว่า แต่ไม่เร็วกว่าทางที่เปลี่ยนน้อยกว่า -> ไม่ต้องแสดง
    if (kept.some((q) => q.rides < o.rides && q.total <= o.total + 2)) continue;
    kept.push(o);
  }
  return kept;
}

// ชื่อป้ายสำหรับช่องค้นหาต้นทาง/ปลายทาง: รวมป้ายชื่อเดียวกันที่อยู่ใกล้กัน (สองฝั่งถนน) เป็นรายการเดียว
let placeIndex = null;
function places() {
  if (placeIndex) return placeIndex;
  const groups = new Map();
  for (const s of dataset.stops) {
    if (!s.name || s.kind === "v") continue;
    const list = groups.get(s.name) || [];
    let c = list.find((g) => haversineM(g.lat, g.lon, s.lat, s.lon) < 400);
    if (!c) { c = { name: s.name, nameEn: s.nameEn, lat: s.lat, lon: s.lon, kind: s.kind, stops: [], routes: new Set() }; list.push(c); }
    c.stops.push(s);
    s.routes.forEach((r) => c.routes.add(r.name));
    if (s.kind === "r") c.kind = "r";
    if (!c.nameEn && s.nameEn) c.nameEn = s.nameEn;
    groups.set(s.name, list);
  }
  placeIndex = [...groups.values()].flat();
  for (const c of placeIndex) {
    c.lat = c.stops.reduce((a, s) => a + s.lat, 0) / c.stops.length;
    c.lon = c.stops.reduce((a, s) => a + s.lon, 0) / c.stops.length;
    c.search = `${c.name} ${c.nameEn}`.toLowerCase();
  }
  return placeIndex;
}
function searchPlaces(q) {
  const ql = q.trim().toLowerCase();
  if (!ql) return [];
  const hits = places().filter((c) => c.search.includes(ql));
  const rank = (c) => (c.name.toLowerCase().startsWith(ql) || c.nameEn.toLowerCase().startsWith(ql) ? 0 : 1) + (c.kind === "r" ? 0 : 0.5);
  hits.sort((a, b) => rank(a) - rank(b) || (distFrom(lastPoint, a) ?? 0) - (distFrom(lastPoint, b) ?? 0) || collator.compare(a.name, b.name));
  return hits.slice(0, 20);
}

// ---------------------------------------------------------------- settings
let kinds = new Set(readJSON(KINDS_KEY, ["b", "r", "f"]));
let radius = RADII.includes(readJSON(RADIUS_KEY, 500)) ? readJSON(RADIUS_KEY, 500) : 500;
let lastPoint = null; // จุดอ้างอิงคำนวณระยะ: ตำแหน่งปัจจุบันหรือจุดที่แตะ

function paintFilters() {
  for (const b of document.querySelectorAll(".filter[data-kind]")) {
    b.classList.toggle("on", kinds.has(b.dataset.kind));
    b.setAttribute("aria-pressed", kinds.has(b.dataset.kind));
  }
  $("radius").textContent = `◎ ${fmtDist(radius)}`;
  $("radius").setAttribute("aria-label", `รัศมีค้นหา ${fmtDist(radius)} แตะเพื่อเปลี่ยน`);
}

// ---------------------------------------------------------------- favorites
let favs = (() => { const v = readJSON(FAVS_KEY, []); return Array.isArray(v) ? v : []; })();

function saveFavs() {
  localStorage.setItem(FAVS_KEY, JSON.stringify(favs));
  $("fav-count").textContent = favs.length ? `(${favs.length})` : "";
}
const isFav = (s) => favs.some((f) => f.lat === s.lat && f.lon === s.lon);
function toggleFav(s) {
  if (isFav(s)) favs = favs.filter((f) => !(f.lat === s.lat && f.lon === s.lon));
  else favs.push({ lat: s.lat, lon: s.lon, kind: s.kind, name: s.name });
  saveFavs();
}
function resolveFav(f) {
  const exact = dataset.byKey.get(stopKey(f));
  if (exact) return exact;
  let best = null, bestD = FAV_RELINK_M;
  for (const s of dataset.stops) {
    if (s.kind !== f.kind || s.name !== f.name) continue;
    if (Math.abs(s.lat - f.lat) > 0.001 || Math.abs(s.lon - f.lon) > 0.001) continue;
    const d = haversineM(f.lat, f.lon, s.lat, s.lon);
    if (d <= bestD) { best = s; bestD = d; }
  }
  return best;
}
function relinkFavs() {
  favs = favs.map((f) => {
    const s = resolveFav(f);
    return s ? { lat: s.lat, lon: s.lon, kind: s.kind, name: s.name } : f;
  });
  saveFavs();
}

// ---------------------------------------------------------------- bottom sheet
function sheet({ title, sub = "", error = false, actions = [], body = null, open = null, tall = false, mid = false }) {
  $("sheet-title").textContent = title;
  $("sheet-sub").textContent = sub;
  $("sheet-sub").classList.toggle("error", error);
  $("head-actions").replaceChildren(...actions);
  $("sheet-body").replaceChildren(...(body ? [body] : []));
  $("sheet-body").scrollTop = 0;
  $("sheet").classList.toggle("tall", tall);
  $("sheet").classList.toggle("mid", mid);
  if (open !== null) $("sheet").classList.toggle("open", open);
  layoutFabs();
}
function setSheetOpen(open) {
  $("sheet").classList.toggle("open", open);
  layoutFabs();
}
function layoutFabs() {
  requestAnimationFrame(() => {
    const open = $("sheet").classList.contains("open");
    $("fabs").style.bottom = `${(isWide() ? 0 : $("sheet").offsetHeight) + 14}px`;
    $("fabs").style.opacity = open && !isWide() ? "0" : "1";
    $("fabs").style.pointerEvents = open && !isWide() ? "none" : "";
  });
}

// ปัด/แตะที่หัวแผ่นเพื่อขยาย-ย่อ
function bindSheetGesture(target) {
  let y0 = null;
  target.addEventListener("pointerdown", (e) => { y0 = e.clientY; });
  target.addEventListener("pointerup", (e) => {
    if (y0 === null) return;
    const dy = e.clientY - y0;
    y0 = null;
    if (dy < -25) setSheetOpen(true);
    else if (dy > 25) setSheetOpen(false);
    else setSheetOpen(!$("sheet").classList.contains("open"));
  });
}

// ---------------------------------------------------------------- navigation
// แต่ละหน้าคือฟังก์ชัน (refit) => void; หน้าแรกของ stack คือหน้าหลักของแท็บ
const stack = [];
function show(view, push = false) {
  if (!push) stack.length = 0;
  stack.push(view);
  view(true);
  $("back").hidden = stack.length < 2;
}
function back() {
  if (stack.length < 2) return;
  stack.pop();
  stack[stack.length - 1](false);
  $("back").hidden = stack.length < 2;
}
function replaceTop(view) {
  stack[stack.length - 1] = view;
  view(true);
}
const topType = () => stack[0]?.type;

function setTab(name) {
  for (const [id, n] of [["tab-nearby", "nearby"], ["tab-plan", "plan"], ["tab-favs", "favs"], ["tab-about", "about"]]) {
    $(id).classList.toggle("active", n === name);
    $(id).setAttribute("aria-selected", n === name);
  }
}

function typed(type, fn) { fn.type = type; return fn; }

// ---------------------------------------------------------------- list rendering
function routeChip(r, hit = false) {
  const chip = el("button", hit ? "chip hit" : "chip", r.name);
  chip.type = "button";
  if (r.longName) chip.title = r.longName;
  if (/^[0-9a-f]{6}$/i.test(r.color)) chip.style.boxShadow = `inset 3px 0 0 #${r.color}`;
  chip.onclick = (e) => { e.stopPropagation(); openRouteByName(r.name, true); };
  if (!r.stops?.length && !dataset?.byName.has(r.name)) chip.disabled = true;
  return chip;
}

function starToggle(stop, onChange) {
  const b = el("button", "star");
  b.type = "button";
  const paint = () => {
    const on = isFav(stop);
    b.textContent = on ? "★" : "☆";
    b.classList.toggle("on", on);
    b.setAttribute("aria-label", on ? "เอาออกจากป้ายโปรด" : "เพิ่มเป็นป้ายโปรด");
  };
  paint();
  b.onclick = (e) => { e.stopPropagation(); toggleFav(stop); paint(); onChange?.(); };
  return b;
}

function stopList(entries, { onStarChange } = {}) {
  const ul = el("ul", "list");
  for (const { stop, dist, missing } of entries) {
    const li = el("li", stop.name ? "item" : "item unnamed");
    li.append(icon(SVG[stop.kind], "ico"));
    const main = el("div", "main");
    main.append(el("div", "name", displayName(stop)));
    const meta = missing ? "ไม่พบป้ายนี้ในข้อมูลล่าสุด" : [stop.nameEn, stop.network].filter(Boolean).join(" · ");
    if (meta) main.append(el("div", "meta", meta));
    if (stop.routes.length) {
      const chips = el("div", "chips");
      for (const r of stop.routes.slice(0, LIST_CHIPS)) chips.append(routeChip(r));
      if (stop.routes.length > LIST_CHIPS) chips.append(el("span", "chip more", `+${stop.routes.length - LIST_CHIPS}`));
      main.append(chips);
    }
    li.append(main);
    const side = el("div");
    side.style.display = "grid";
    side.style.justifyItems = "end";
    side.style.gap = "6px";
    if (dist != null) side.append(el("span", "dist", fmtDist(dist)));
    side.append(starToggle(stop, onStarChange));
    li.append(side);
    if (!missing) li.onclick = () => show(stopView(stop), true);
    ul.append(li);
  }
  return ul;
}

// ---------------------------------------------------------------- views
function nearbyView(lat, lon) {
  return typed("nearby", (refit) => {
    setTab("nearby");
    clearMap();
    L.circle([lat, lon], {
      radius, color: "#7c5cff", weight: 1.5, fillColor: "#7c5cff", fillOpacity: 0.08, interactive: false,
    }).addTo(layer);
    if (!dataset) { sheet({ title: "กำลังโหลดข้อมูล…", open: false }); return; }

    const entries = nearby(lat, lon, radius);
    for (const e of entries) addMarker(e.stop, pinIcon(e.stop.kind), () => show(stopView(e.stop), true));

    let sub;
    let error = false;
    if (entries.length) sub = `${entries.length} จุดในรัศมี ${fmtDist(radius)} · แตะหมุดหรือปัดขึ้นเพื่อดูรายการ`;
    else if (!inCoverage(lat, lon)) { sub = "จุดนี้อยู่นอกพื้นที่ข้อมูล (กทม. และปริมณฑล)"; error = true; }
    else if (!kinds.size) { sub = "ไม่ได้เลือกประเภทในตัวกรองด้านบน"; error = true; }
    else sub = `ไม่พบจุดในรัศมี ${fmtDist(radius)} ลองเพิ่มรัศมี`;

    sheet({
      title: "ป้ายรถใกล้ฉัน",
      sub,
      error,
      body: entries.length ? stopList(entries) : null,
      open: refit ? false : null,
    });
    if (refit) {
      const d = radius / 111320;
      fitPoints([[lat - d, lon - d], [lat + d, lon + d]], 17);
    }
  });
}

function stopView(stop) {
  return typed("stop", (refit) => {
    selectMarker(stop);
    const dist = distFrom(lastPoint, stop);

    const fav = el("button", "round");
    fav.type = "button";
    const paintFav = () => {
      const on = isFav(stop);
      fav.replaceChildren(icon(on ? SVG.star : SVG.starO));
      fav.classList.toggle("on", on);
      fav.setAttribute("aria-label", on ? "เอาออกจากป้ายโปรด" : "เพิ่มเป็นป้ายโปรด");
    };
    paintFav();
    fav.onclick = () => { toggleFav(stop); paintFav(); };

    const go = el("a", "round primary");
    go.href = `https://www.google.com/maps/dir/?api=1&destination=${stop.lat},${stop.lon}&travelmode=walking`;
    go.target = "_blank";
    go.rel = "noopener";
    go.setAttribute("aria-label", "นำทางเดินเท้าใน Google Maps");
    go.append(icon(SVG.walk));

    const body = el("div");
    const tags = el("div", "tags");
    tags.append(el("span", "tag", KIND[stop.kind].label));
    if (dist != null) tags.append(el("span", "tag", `ห่าง ${fmtDist(dist)}`));
    if (stop.network) tags.append(el("span", "tag", stop.network));
    body.append(tags);

    if (stop.routes.length) {
      body.append(el("div", "section-label", `สายที่ผ่าน ${stop.routes.length} สาย · แตะเพื่อดูเส้นทาง`));
      const chips = el("div", "chips");
      for (const r of stop.routes) chips.append(routeChip(r));
      body.append(chips);
    } else {
      body.append(el("div", "empty", "ไม่มีข้อมูลสายที่ผ่านป้ายนี้"));
    }

    const planRow = el("div", "plan-row");
    for (const [field, label] of [["from", "ไปจากที่นี่"], ["to", "ไปที่นี่"]]) {
      const b = el("button", field === "to" ? "btn primary" : "btn", label);
      b.type = "button";
      b.onclick = () => {
        trip[field] = { label: displayName(stop), lat: stop.lat, lon: stop.lon };
        if (field === "to" && !trip.from && myPos) trip.from = { label: "ตำแหน่งปัจจุบัน", lat: myPos[0], lon: myPos[1], me: true };
        show(plannerView());
      };
      planRow.append(b);
    }
    body.append(planRow);

    sheet({ title: displayName(stop), sub: stop.nameEn, actions: [fav, go], body, open: true });
    if (refit) focusPoint(stop.lat, stop.lon, 16);
  });
}

function chooserView(routes, label) {
  return typed("chooser", (refit) => {
    setTab("nearby");
    clearMap();
    const all = [];
    for (const r of routes) {
      const pts = r.stops.map((s) => [s.lat, s.lon]);
      all.push(...pts);
      L.polyline(pts, { color: "#7c5cff", weight: 4, opacity: 0.55 }).addTo(layer);
    }
    const scored = routes.map((r) => ({
      r,
      near: lastPoint && r.stops.length ? Math.min(...r.stops.map((s) => distFrom(lastPoint, s))) : null,
    }));
    scored.sort((a, b) => (a.near ?? Infinity) - (b.near ?? Infinity) || collator.compare(a.r.name, b.r.name));

    const ul = el("ul", "list");
    for (const { r, near } of scored) {
      const li = el("li", "route-opt");
      li.append(el("span", "route-badge", r.name));
      const main = el("div", "main");
      main.append(el("div", "", r.longName || r.name));
      main.append(el("div", "meta", [`${r.stops.length} ป้าย`, near != null ? `ผ่านใกล้คุณ ${fmtDist(near)}` : ""].filter(Boolean).join(" · ")));
      li.append(main);
      li.onclick = () => show(routeView(r), true);
      ul.append(li);
    }
    sheet({ title: `สาย "${label}"`, sub: `${routes.length} เส้นทาง · เลือกเส้นทางที่ต้องการ`, body: ul, open: true, mid: true });
    if (refit) fitPoints(all, 15);
  });
}

function routeView(r, dir = 0) {
  return typed("route", (refit) => {
    setTab("nearby");
    clearMap();
    const seq = r.patterns[dir]?.stops ?? r.stops;
    const pts = seq.map((s) => [s.lat, s.lon]);
    L.polyline(pts, { color: "#ffffff", weight: 9, opacity: 0.9, interactive: false }).addTo(layer);
    L.polyline(pts, { color: "#0b1b3a", weight: 5, interactive: false }).addTo(layer);

    let nearIdx = -1;
    if (lastPoint) {
      let best = Infinity;
      seq.forEach((s, i) => { const d = distFrom(lastPoint, s); if (d < best) { best = d; nearIdx = i; } });
    }
    seq.forEach((s, i) => {
      const end = i === 0 || i === seq.length - 1;
      const m = addMarker(s, end ? pinIcon(s.kind) : dotIcon(i === nearIdx), () => show(stopView(s), true));
      if (i === 0) m.bindTooltip(r.name, { permanent: true, direction: "top", offset: [0, -14], className: "pill" });
    });

    const ol = el("ol", "timeline");
    let nearLi = null;
    seq.forEach((s, i) => {
      const li = el("li", i === nearIdx ? "near" : "");
      li.append(el("span", "nm", displayName(s)));
      if (i === nearIdx) { li.append(el("span", "badge", "ใกล้คุณ")); nearLi = li; }
      const d = distFrom(lastPoint, s);
      if (d != null) li.append(el("span", "dist", fmtDist(d)));
      li.onclick = () => show(stopView(s), true);
      ol.append(li);
    });

    const actions = [];
    if (r.patterns.length > 1) {
      const flip = el("button", "round", "⇅");
      flip.type = "button";
      flip.title = "สลับทิศทาง";
      flip.setAttribute("aria-label", "สลับทิศทาง");
      flip.onclick = () => replaceTop(routeView(r, (dir + 1) % r.patterns.length));
      actions.push(flip);
    }
    const toward = seq.length ? `ไป ${displayName(seq[seq.length - 1])} · ` : "";
    sheet({
      title: `สาย ${r.name}`,
      sub: `${toward}${seq.length} ป้าย`,
      actions,
      body: seq.length ? ol : el("div", "empty", "ไม่มีข้อมูลลำดับป้ายของสายนี้"),
      open: true,
      mid: true,
    });
    if (nearLi) requestAnimationFrame(() => nearLi.scrollIntoView({ block: "center" }));
    if (refit) fitPoints(pts, 16);
  });
}

function favsView() {
  return typed("favs", (refit) => {
    setTab("favs");
    clearMap();
    if (!dataset) { sheet({ title: "ป้ายโปรด", sub: "กำลังโหลดข้อมูล…", open: true }); return; }
    if (!favs.length) {
      sheet({ title: "ป้ายโปรด", sub: "ยังไม่มีป้ายโปรด", body: emptyState(SVG.starC, "เปิดดูป้ายแล้วกด ☆ เพื่อเก็บไว้ที่นี่"), open: true });
      return;
    }
    const entries = favs.map((f) => {
      const s = resolveFav(f);
      return s
        ? { stop: s, dist: distFrom(lastPoint, s) }
        : { stop: { ...f, nameEn: "", network: "", routes: [] }, dist: distFrom(lastPoint, f), missing: true };
    });
    entries.sort((a, b) => (a.dist ?? 0) - (b.dist ?? 0) || collator.compare(a.stop.name, b.stop.name));
    for (const e of entries) if (!e.missing) addMarker(e.stop, pinIcon(e.stop.kind), () => show(stopView(e.stop), true));
    sheet({
      title: "ป้ายโปรด",
      sub: `${favs.length} ป้าย${lastPoint ? " · เรียงจากใกล้สุด" : ""}`,
      body: stopList(entries, { onStarChange: () => show(favsView()) }),
      open: true,
    });
    if (refit) fitPoints(entries.map((e) => [e.stop.lat, e.stop.lon]), 16);
  });
}

function aboutView() {
  return typed("about", () => {
    setTab("about");
    const body = $("about-tpl").content.cloneNode(true);
    body.querySelector("#about-date").textContent = dataset ? `ข้อมูล ณ ${dataset.generated}` : "";
    const wrap = el("div");
    wrap.append(body);
    sheet({ title: "เกี่ยวกับ", sub: "ป้ายรถใกล้ฉัน · ใช้งานส่วนตัว", body: wrap, open: true, tall: true });
  });
}

// ---------------------------------------------------------------- trip planner views
const trip = { from: null, to: null }; // { label, lat, lon, me? }
let myPos = null;      // ตำแหน่ง GPS ล่าสุด
let pickField = null;  // "from" | "to" ขณะรอให้แตะแผนที่

function endIcon(field) {
  return L.divIcon({
    className: "",
    html: `<div class="endpt ${field}">${field === "from" ? "ต้นทาง" : "ปลายทาง"}</div>`,
    iconSize: [72, 24],
    iconAnchor: [36, 32],
  });
}
function drawEnds() {
  for (const f of ["from", "to"]) {
    if (!trip[f]) continue;
    L.circleMarker([trip[f].lat, trip[f].lon], { radius: 5, color: "#fff", weight: 2, fillColor: f === "from" ? "#16a34a" : "#dc2626", fillOpacity: 1, interactive: false }).addTo(layer);
    L.marker([trip[f].lat, trip[f].lon], { icon: endIcon(f), interactive: false, keyboard: false, zIndexOffset: 2000 }).addTo(layer);
  }
}
const minutes = (m) => `${Math.max(1, Math.round(m))} นาที`;
const routeColor = (r) => (/^[0-9a-f]{6}$/i.test(r.color) ? `#${r.color}` : "#7c5cff");

function useMyPos(field) {
  const apply = () => { trip[field] = { label: "ตำแหน่งปัจจุบัน", lat: myPos[0], lon: myPos[1], me: true }; replaceTop(plannerView()); };
  if (myPos) { apply(); return; }
  if (!("geolocation" in navigator)) return;
  navigator.geolocation.getCurrentPosition(
    (pos) => { myPos = [pos.coords.latitude, pos.coords.longitude]; lastPoint = myPos; setMe(...myPos); apply(); },
    () => sheet({ title: "วางแผนเดินทาง", sub: "ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง เลือกจุดบนแผนที่หรือพิมพ์ชื่อป้ายแทน", error: true }),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
  );
}

function startPick(field) {
  pickField = field;
  const cancel = el("button", "round", "✕");
  cancel.type = "button";
  cancel.setAttribute("aria-label", "ยกเลิก");
  cancel.onclick = () => { pickField = null; replaceTop(plannerView()); };
  sheet({ title: "แตะบนแผนที่", sub: field === "from" ? "เพื่อเลือกจุดต้นทาง" : "เพื่อเลือกจุดปลายทาง", actions: [cancel], open: false });
}
function finishPick(lat, lon) {
  const near = stopsWithin(lat, lon, 300).filter((e) => e.stop.name).sort((a, b) => a.dist - b.dist)[0];
  trip[pickField] = { label: near ? `จุดที่เลือก (ใกล้ ${near.stop.name})` : "จุดที่เลือกบนแผนที่", lat, lon };
  pickField = null;
  replaceTop(plannerView());
}

function plannerView() {
  return typed("plan", (refit) => {
    setTab("plan");
    clearMap();
    drawEnds();
    if (!dataset) { sheet({ title: "วางแผนเดินทาง", sub: "กำลังโหลดข้อมูล…", open: true }); return; }

    const out = el("div", "plan-out");
    const form = el("div", "planner");
    const rows = el("div", "pf-rows");
    for (const field of ["from", "to"]) {
      const row = el("label", "pf-row");
      row.append(el("span", `pf-dot ${field}`));
      const inp = el("input", "pf-input");
      inp.type = "search";
      inp.autocomplete = "off";
      inp.enterKeyHint = "search";
      inp.placeholder = field === "from" ? "ต้นทาง: ชื่อป้าย/สถานี" : "ปลายทาง: ชื่อป้าย/สถานี";
      inp.value = trip[field]?.label ?? "";
      inp.addEventListener("focus", () => { inp.select(); suggest(field, ""); });
      inp.addEventListener("input", () => suggest(field, inp.value));
      inp.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        const first = searchPlaces(inp.value)[0];
        if (first) choose(field, first);
      });
      row.append(inp);
      rows.append(row);
    }
    const swap = el("button", "round swap", "⇅");
    swap.type = "button";
    swap.setAttribute("aria-label", "สลับต้นทางกับปลายทาง");
    swap.onclick = () => { [trip.from, trip.to] = [trip.to, trip.from]; replaceTop(plannerView()); };
    form.append(rows, swap);

    const body = el("div");
    body.append(form, out);

    function choose(field, place) {
      trip[field] = { label: place.name, lat: place.lat, lon: place.lon };
      replaceTop(plannerView());
    }

    function suggest(field, q) {
      const ul = el("ul", "list sugg");
      const add = (svg, title, meta, onPick) => {
        const li = el("li", "item");
        li.append(icon(svg, "ico"));
        const m = el("div", "main");
        m.append(el("div", "name", title));
        if (meta) m.append(el("div", "meta", meta));
        li.append(m);
        li.addEventListener("pointerdown", (e) => e.preventDefault()); // ไม่ให้ช่องพิมพ์เสีย focus ก่อนเลือก
        li.onclick = onPick;
        ul.append(li);
      };
      add(SVG.me, "ตำแหน่งปัจจุบัน", myPos ? "" : "ต้องอนุญาตให้ใช้ตำแหน่ง", () => useMyPos(field));
      add(SVG.pin, "เลือกจุดบนแผนที่", "แตะบนแผนที่เพื่อปักหมุด", () => startPick(field));
      const found = searchPlaces(q);
      for (const c of found) {
        const d = distFrom(lastPoint, c);
        add(SVG[c.kind], c.name, [c.nameEn, `${c.routes.size} สาย`, d != null ? fmtDist(d) : ""].filter(Boolean).join(" · "),
          () => choose(field, c));
      }
      if (q.trim() && !found.length) { const li = el("li"); li.append(emptyState(SVG.pinX, `ไม่พบป้ายชื่อ "${q.trim()}"`)); ul.append(li); }
      out.replaceChildren(ul);
    }

    const skipped = ["b", "r", "f", "v"].filter((k) => kinds.size && !kinds.has(k)).map((k) => ({ b: "รถเมล์", r: "รถไฟฟ้า", f: "เรือ", v: "รถตู้" })[k]);
    let sub = "เลือกต้นทางและปลายทาง";
    if (trip.from && trip.to) {
      const opts = planJourneys(trip.from, trip.to);
      if (opts.length) {
        sub = `${opts.length} ทางเลือก · เวลาโดยประมาณ${skipped.length ? ` · ไม่รวม${skipped.join("/")}` : ""}`;
        out.append(journeyList(opts));
      } else {
        sub = "ไม่พบเส้นทาง";
        out.append(emptyState(SVG.pinX, "ไม่พบเส้นทางที่เปลี่ยนสายไม่เกิน 2 ครั้ง ลองเลือกป้ายอื่นที่ใกล้เคียง หรือเปิดตัวกรองรถตู้"));
      }
    }

    sheet({ title: "วางแผนเดินทาง", sub, body, open: true, tall: true });
    if (!trip.from || !trip.to) suggest(trip.from ? "to" : "from", "");
    if (refit) {
      const ends = ["from", "to"].filter((f) => trip[f]).map((f) => [trip[f].lat, trip[f].lon]);
      if (ends.length) fitPoints(ends, 15);
    }
  });
}

function journeyList(opts) {
  const ul = el("ul", "list");
  for (const o of opts) {
    const li = el("li", "journey");
    const top = el("div", "jr-top");
    const chain = el("div", "jr-chain");
    const rides = o.legs.filter((l) => l.kind === "ride");
    if (!rides.length) chain.append(icon(SVG.walk, "jr-walk"), el("span", "jr-text", "เดินไป"));
    rides.forEach((l, i) => {
      if (i) chain.append(el("span", "jr-sep", "›"));
      const b = el("span", "route-badge sm", l.p.route.name);
      b.style.background = routeColor(l.p.route);
      chain.append(b);
      const n = (o.alts?.[i]?.length ?? 1) - 1;
      if (n > 0) chain.append(el("span", "jr-more", `+${n}`));
    });
    top.append(chain, el("span", "jr-time", `~${minutes(o.total)}`));
    li.append(top);
    const firstRide = rides[0];
    const meta = [
      `เดิน ${fmtDist(o.walkM)}`,
      rides.length > 1 ? `เปลี่ยน ${rides.length - 1} ครั้ง` : rides.length ? "ไม่ต้องเปลี่ยนสาย" : "",
      firstRide ? `ขึ้นที่ ${displayName(firstRide.p.stops[firstRide.bi])}` : "",
    ].filter(Boolean).join(" · ");
    li.append(el("div", "meta", meta));
    const others = (o.alts?.[0] ?? []).slice(1);
    if (others.length) {
      li.append(el("div", "meta", `${rides.length > 1 ? "ช่วงแรก" : ""}หรือสาย ${others.slice(0, 6).join(", ")}${others.length > 6 ? ` และอีก ${others.length - 6} สาย` : ""}`));
    }
    li.onclick = () => show(journeyView(o), true);
    ul.append(li);
  }
  return ul;
}

function journeyView(opt) {
  return typed("journey", (refit) => {
    clearMap();
    const pts = [];
    const P = (o) => [o.lat, o.lon];
    const ol = el("ol", "steps");
    const step = (cls, svg, title, meta, onClick) => {
      const li = el("li", `step ${cls}`);
      li.append(icon(svg, "ico"));
      const m = el("div", "main");
      if (typeof title === "string") m.append(el("div", "name", title)); else m.append(title);
      if (meta) m.append(el("div", "meta", meta));
      li.append(m);
      if (onClick) li.onclick = onClick;
      ol.append(li);
    };

    let rideNo = 0;
    for (const leg of opt.legs) {
      if (leg.kind === "walk") {
        const a = leg.from ?? trip.from;
        const b = leg.to ?? trip.to;
        pts.push(P(a), P(b));
        if (leg.m < 15) {
          if (leg.transfer) step("walk", SVG.walk, "เปลี่ยนสายที่ป้ายเดียวกัน", "");
          continue;
        }
        L.polyline([P(a), P(b)], { color: "#4b5d82", weight: 4, dashArray: "1 8", lineCap: "round", interactive: false }).addTo(layer);
        const title = !leg.from && !leg.to ? "เดินไปปลายทาง"
          : !leg.from ? `เดินไปป้าย ${displayName(leg.to)}`
          : !leg.to ? "เดินต่อไปปลายทาง"
          : `เดินไปเปลี่ยนสายที่ ${displayName(leg.to)}`;
        step("walk", SVG.walk, title, `${fmtDist(leg.m)} · ~${minutes(walkMin(leg.m))}`);
      } else {
        const r = leg.p.route;
        const seg = leg.p.stops.slice(leg.bi, leg.ai + 1);
        const line = seg.map(P);
        pts.push(...line);
        L.polyline(line, { color: "#fff", weight: 9, opacity: 0.9, interactive: false }).addTo(layer);
        L.polyline(line, { color: routeColor(r), weight: 5, interactive: false }).addTo(layer);
        const board = seg[0], alight = seg[seg.length - 1];
        addMarker(board, pinIcon(board.kind), () => show(stopView(board), true));
        addMarker(alight, pinIcon(alight.kind), () => show(stopView(alight), true));
        for (const s of seg.slice(1, -1)) addMarker(s, dotIcon(false), () => show(stopView(s), true));

        const head = el("div", "name");
        const badge = el("button", "route-badge sm", r.name);
        badge.type = "button";
        badge.style.background = routeColor(r);
        badge.onclick = (e) => { e.stopPropagation(); show(routeView(r, leg.p.dir), true); };
        head.append(badge, ` ขึ้นที่ ${displayName(board)}`);
        const last = leg.p.stops[leg.p.stops.length - 1];
        const others = (opt.alts?.[rideNo++] ?? []).filter((n) => n !== r.name);
        if (others.length) head.append(el("div", "meta", `หรือสาย ${others.join(", ")}`));
        step("ride", SVG[{ rail: "r", boat: "f", van: "v", bus: "b" }[modeOf(r)]], head,
          `ลงที่ ${displayName(alight)} · ${seg.length - 1} ป้าย · ~${minutes(leg.p.cum[leg.ai] - leg.p.cum[leg.bi])} · ทิศไป ${displayName(last)}`,
          () => focusPoint(board.lat, board.lon, 16));
      }
    }
    step("end", SVG.flag, `ถึง ${trip.to.label}`, "");
    drawEnds();

    const body = el("div");
    body.append(ol, el("p", "note", "เวลาเป็นค่าประมาณจากระยะทาง ความเร็วเฉลี่ย และเวลารอรถ ไม่ใช่ตารางเวลาจริง"));
    const rides = opt.legs.filter((l) => l.kind === "ride");
    sheet({
      title: `~${minutes(opt.total)}`,
      sub: [rides.map((l) => l.p.route.name).join(" › ") || "เดินอย่างเดียว", `เดิน ${fmtDist(opt.walkM)}`,
        rides.length > 1 ? `เปลี่ยน ${rides.length - 1} ครั้ง` : ""].filter(Boolean).join(" · "),
      body,
      open: true,
      mid: true,
    });
    if (refit) fitPoints(pts, 16);
  });
}

// ---------------------------------------------------------------- actions
function searchNearby(lat, lon) {
  lastPoint = [lat, lon];
  show(nearbyView(lat, lon));
}

function searchRoute(raw) {
  const q = raw.trim().toLowerCase();
  if (!q) return;
  if (!dataset) { sheet({ title: "กำลังโหลดข้อมูล…", sub: "ลองอีกครั้งในอีกสักครู่" }); return; }
  const matches = dataset.routes.filter((r) => r.stops.length && routeMatches(r.name, q));
  if (!matches.length) {
    sheet({ title: `ไม่พบสาย "${raw.trim()}"`, sub: "ลองพิมพ์เลขสายใหม่ เลขเดิม หรือเลือกจากรายการ", error: true, open: false });
    return;
  }
  show(matches.length === 1 ? routeView(matches[0]) : chooserView(matches, raw.trim()));
}

function openRouteByName(name, push) {
  const routes = (dataset?.byName.get(name) || []).filter((r) => r.stops.length);
  if (!routes.length) return;
  $("route-q").value = name;
  $("route-clear").hidden = false;
  show(routes.length === 1 ? routeView(routes[0]) : chooserView(routes, name), push);
}

function locate() {
  if (!("geolocation" in navigator)) {
    sheet({ title: "ป้ายรถใกล้ฉัน", sub: "เบราว์เซอร์นี้ไม่รองรับการระบุตำแหน่ง แตะบนแผนที่แทนได้", error: true });
    return;
  }
  const btn = $("locate");
  btn.disabled = true;
  btn.classList.add("busy");
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      btn.disabled = false;
      btn.classList.remove("busy");
      const { latitude: lat, longitude: lon } = pos.coords;
      myPos = [lat, lon];
      setMe(lat, lon);
      $("route-q").value = "";
      $("route-clear").hidden = true;
      searchNearby(lat, lon);
    },
    (err) => {
      btn.disabled = false;
      btn.classList.remove("busy");
      sheet({
        title: "ป้ายรถใกล้ฉัน",
        sub: err.code === err.PERMISSION_DENIED
          ? "ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง แตะบนแผนที่เพื่อเลือกจุดแทน"
          : "หาตำแหน่งไม่ได้ แตะบนแผนที่เพื่อเลือกจุดแทน",
        error: true,
      });
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
  );
}

// ---------------------------------------------------------------- wiring
$("locate").addEventListener("click", locate);
$("back").addEventListener("click", back);
bindSheetGesture($("grabber"));
bindSheetGesture(document.querySelector(".sheet-head .titles"));
window.addEventListener("resize", layoutFabs);

map.on("click", (e) => {
  if (pickField) { finishPick(e.latlng.lat, e.latlng.lng); return; }  // เลือกต้นทาง/ปลายทาง
  const cur = stack[stack.length - 1]?.type;
  if (cur === "stop") { back(); return; }                              // ปิดรายละเอียดป้าย
  if (["route", "chooser", "plan", "journey"].includes(topType()) || cur === "route") return; // ไม่ทิ้งผลเพราะแตะพลาด
  $("route-q").value = "";
  $("route-clear").hidden = true;
  searchNearby(e.latlng.lat, e.latlng.lng);
});

for (const b of document.querySelectorAll(".filter[data-kind]")) {
  b.addEventListener("click", () => {
    const k = b.dataset.kind;
    if (kinds.has(k)) kinds.delete(k); else kinds.add(k);
    localStorage.setItem(KINDS_KEY, JSON.stringify([...kinds]));
    paintFilters();
    if (topType() === "nearby" && lastPoint) searchNearby(...lastPoint);
    else if (topType() === "plan") show(plannerView());
  });
}
$("radius").addEventListener("click", () => {
  radius = RADII[(RADII.indexOf(radius) + 1) % RADII.length];
  localStorage.setItem(RADIUS_KEY, JSON.stringify(radius));
  paintFilters();
  if (topType() === "nearby" && lastPoint) searchNearby(...lastPoint);
});

let lastQuery = "";
function submitRoute() {
  const v = $("route-q").value;
  if (!v.trim() || v === lastQuery) return;
  lastQuery = v;
  $("route-q").blur(); // ปิดคีย์บอร์ดบนมือถือ
  searchRoute(v);
}
$("route-form").addEventListener("submit", (e) => { e.preventDefault(); lastQuery = ""; submitRoute(); });
$("route-q").addEventListener("change", submitRoute); // เลือกจาก datalist
$("route-q").addEventListener("input", () => {
  $("route-clear").hidden = !$("route-q").value;
  if (!$("route-q").value) lastQuery = "";
});
$("route-clear").addEventListener("click", () => {
  $("route-q").value = "";
  lastQuery = "";
  $("route-clear").hidden = true;
  if (lastPoint) searchNearby(...lastPoint);
  else sheet({ title: "ป้ายรถใกล้ฉัน", sub: "กดปุ่มลูกศรหรือแตะบนแผนที่", open: false });
});

$("tab-nearby").addEventListener("click", () => {
  if (topType() === "nearby" && stack.length === 1) { setSheetOpen(!$("sheet").classList.contains("open")); return; }
  if (lastPoint) searchNearby(...lastPoint); else locate();
});
$("tab-plan").addEventListener("click", () => {
  pickField = null;
  if (!trip.from && myPos) trip.from = { label: "ตำแหน่งปัจจุบัน", lat: myPos[0], lon: myPos[1], me: true };
  show(plannerView());
});
$("tab-favs").addEventListener("click", () => { pickField = null; show(favsView()); });
$("tab-about").addEventListener("click", () => { pickField = null; show(aboutView()); });

// ---------------------------------------------------------------- start
// ?at=lat,lon -> ค้นรอบจุดนี้แทนตำแหน่งปัจจุบัน · ?q=เลขสาย -> เปิดเส้นทาง
// ?from=lat,lon&to=lat,lon -> วางแผนเดินทาง
const params = new URLSearchParams(location.search);
const latLonParam = (name) => {
  const v = (params.get(name) || "").split(",").map(Number);
  return v.length === 2 && v.every(Number.isFinite) ? v : null;
};
const startAt = latLonParam("at");
const startFrom = latLonParam("from");
const startTo = latLonParam("to");

paintFilters();
saveFavs();
sheet({ title: "ป้ายรถใกล้ฉัน", sub: "กำลังโหลดข้อมูล…", open: false });

loadData()
  .then(() => {
    if (startAt) { lastPoint = startAt; setMe(...startAt); }
    if (startFrom || startTo) {
      if (startFrom) trip.from = { label: "จุดต้นทาง", lat: startFrom[0], lon: startFrom[1] };
      if (startTo) trip.to = { label: "จุดปลายทาง", lat: startTo[0], lon: startTo[1] };
      show(plannerView());
    } else if (params.get("q")) { $("route-q").value = params.get("q"); $("route-clear").hidden = false; searchRoute(params.get("q")); }
    else if (stack.length) stack[stack.length - 1](true);
    else if (startAt) searchNearby(...startAt);
    else sheet({ title: "ป้ายรถใกล้ฉัน", sub: "กดปุ่มลูกศรหรือแตะบนแผนที่เพื่อค้นหา", open: false });
  })
  .catch((e) => sheet({ title: "เกิดข้อผิดพลาด", sub: e.message, error: true }));
if (!startAt && !params.get("q") && !startFrom && !startTo) locate();
