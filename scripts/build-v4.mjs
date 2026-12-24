// Builds the profile README's letter and map: a sealed envelope with the winged
// gold ball flying over its wax seal, and the folded sheet it opens into, one
// room for each project.
//
// Run: node scripts/build-v4.mjs   (drawing code and tokens: build-v3.mjs)
//
// GitHub allows one link for each picture, so every room is its own picture.
// Pictures side by side can leave a hairline between them; here the joins fall
// on the creases of the folded sheet, so a line there belongs.
import { writeFileSync } from "node:fs";
import { C, AREAS, OUT, r2, mix, makeText, stone, svg, rng, snitch, flight, REDUCED } from "./build-v3.mjs";

const [AI, MOBILE, WEB, CLOUD, LANG, HARD] = AREAS.map((a) => a.color);
const G = C.goldLight;
const K = C.gold;

// ---- Line-drawing helpers ---------------------------------------------------

const P = (d, { f = "none", s = G, w = 1.4, o, dash } = {}) =>
  `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o ? ` opacity="${o}"` : ""}${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const O = (x, y, r, { f, s, w = 1.4 } = {}) =>
  `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(r)}" fill="${f || "none"}" stroke="${s || (f ? "none" : G)}" stroke-width="${w}"/>`;
const B = (x, y, w, h, { f, r = 0, sw = 1.4 } = {}) =>
  `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${r}" fill="${f || "none"}" stroke="${f ? "none" : G}" stroke-width="${sw}"/>`;
const grad = (id, [x1, y1, x2, y2], stops) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([c, o = 1], i) => `<stop offset="${i}" stop-color="${c}" stop-opacity="${o}"/>`).join("")}</linearGradient>`;

// One footprint, left (f0) and right (f1), stored once and placed with <use>.
const footDefs = [0.3, -0.3]
  .map((dx, i) => `<g id="f${i}" fill="${G}"><ellipse cy="-2.2" rx="2.1" ry="3.6"/><ellipse cx="${dx}" cy="3.6" rx="1.5" ry="1.7"/></g>`)
  .join("");
const foot = (x, y, deg, k, side) => `<use href="#f${side}" transform="translate(${r2(x)} ${r2(y)}) rotate(${r2(deg + 90)}) scale(${k})"/>`;

// ---- 1. The letter ------------------------------------------------------------

/** Text along the top of a circle. */
function arc(T, str, { cx, cy, r, size, track, fill }) {
  const face = "mono-500";
  let a = -T.width(str, face, size, track) / r / 2;
  let out = "";
  for (const ch of str) {
    const cw = T.width(ch, face, size);
    const m = a + cw / r / 2;
    out += `<g transform="translate(${r2(cx + r * Math.sin(m))} ${r2(cy - r * Math.cos(m))}) rotate(${r2((m * 180) / Math.PI)})">${T.line(ch, { face, size, x: -cw / 2, y: 0, fill })}</g>`;
    a += (cw + track) / r;
  }
  return out;
}

function postmark(T, { cx, cy, r, top, l1, l2, tilt }) {
  const ink = mix(K, 0.72, C.bg);
  const mid = { face: "mono-500", x: cx, anchor: "middle", fill: ink };
  const waves = [0, 1, 2].map((i) => P(`M${r2(cx + r * 1.02)} ${cy - 10 + i * 9}q9 -6 18 0t18 0`, { s: ink, w: 1.1 })).join("");
  return `<g transform="rotate(${tilt} ${cx} ${cy})">${O(cx, cy, r, { s: ink, w: 1.5 })}${O(cx, cy, r * 0.68, { s: ink, w: 1 })}${arc(T, top, { cx, cy, r: r * 0.765, size: r * (top.length > 18 ? 0.145 : 0.165), track: r * 0.02, fill: ink })}${T.line(l1, { ...mid, size: r * 0.21, y: cy })}${T.line(l2, { ...mid, size: r * 0.16, y: cy + r * 0.27 })}${waves}</g>`;
}

/** The poured edge of the wax: a circle with a hand's wobble. */
function waxPath(cx, cy, R) {
  const q = rng(5);
  const n = 26;
  const pt = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const rr = R * (1.42 + (q() - 0.5) * 0.2);
    return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
  });
  const half = (i) => [0, 1].map((k) => r2((pt[i % n][k] + pt[(i + 1) % n][k]) / 2)).join(" ");
  let d = `M${half(0)}`;
  for (let i = 1; i <= n; i++) d += `Q${r2(pt[i % n][0])} ${r2(pt[i % n][1])} ${half(i)}`;
  return `${d}Z`;
}

function letter({ phone, animated }) {
  const T = makeText();
  const w = phone ? 360 : 900;
  const h = phone ? 360 : 520;
  const cx = w / 2;
  const ty = phone ? 158 : 262; // the point of the flap, under the seal
  const R = phone ? 27 : 44;
  const edge = mix(K, 0.45, C.bg);

  let b = `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="17" fill="url(#paper)"/>`;
  b += P(`M2 ${h - 14}L${cx} ${ty + 22}L${w - 2} ${h - 14}`, { s: edge, w: 1.2 });
  const flap = `M6 6L${cx - 16} ${ty + 14}Q${cx} ${ty + 28} ${cx + 16} ${ty + 14}L${w - 6} 6Z`;
  b += `<path d="${flap}" fill="#000" opacity="0.45" transform="translate(0 9)"/><path d="${flap}" fill="url(#flap)" stroke="${edge}" stroke-width="1.4" stroke-linejoin="round"/>`;
  b += P(`M22 14L${cx - 14} ${ty + 1}Q${cx} ${ty + 13} ${cx + 14} ${ty + 1}L${w - 22} 14`, { s: edge, w: 0.8, o: 0.6 });

  const r = phone ? 34 : 62;
  const cy = phone ? 196 : 276;
  b += postmark(T, { cx: phone ? 44 : 92, cy, r, top: "VIT-AP UNIVERSITY", l1: "B.TECH CSE", l2: "2023 → 2027", tilt: -12 });
  b += postmark(T, { cx: phone ? 306 : 786, cy, r, top: "ALFALEUS TECHNOLOGIES", l1: "INTERN", l2: "2026", tilt: 9 });

  // The seal keeps the mark the ball pressed into it; the ball itself has flown,
  // and hovers over the flap.
  const S = phone ? 19 : 32;
  const press = { s: C.giltDeep, w: r2(S * 0.07) };
  const lit = { s: G, w: r2(S * 0.035), o: 0.55 };
  const wingMark = (m) => `M${r2(cx + m * S * 0.36)} ${r2(ty - S * 0.04)}Q${r2(cx + m * S * 0.66)} ${r2(ty + S * 0.04)} ${r2(cx + m * S * 0.96)} ${r2(ty - S * 0.42)}Q${r2(cx + m * S * 0.86)} ${r2(ty + S * 0.34)} ${r2(cx + m * S * 0.34)} ${r2(ty + S * 0.2)}`;
  const mark = `${wingMark(1)}${wingMark(-1)}M${r2(cx - S * 0.34)} ${r2(ty - S * 0.02)}Q${cx} ${r2(ty + S * 0.2)} ${r2(cx + S * 0.34)} ${r2(ty - S * 0.02)}`;
  b += `<ellipse cx="${cx}" cy="${r2(ty + S * 0.28)}" rx="${r2(S * 1.5)}" ry="${r2(S * 1.42)}" fill="#000" opacity="0.4"/>`;
  b += `<path d="${waxPath(cx, ty, S)}" fill="url(#wax)" stroke="${G}" stroke-opacity="0.45" stroke-width="1.2"/>`;
  b += O(cx, ty, S * 1.14, { f: mix(C.giltMid, 0.82, C.giltDeep) }) + O(cx, ty, S * 1.14, press) + `<g transform="translate(0 ${r2(S * 0.05)})">${P(mark, lit)}</g>` + O(cx, ty, S * 0.34, press) + P(mark, press);
  const sn = snitch(cx, phone ? 82 : 142, R, animated, phone ? 3.9 : 4.6);
  b += sn.body;

  const nameY = phone ? 276 : 408;
  b += T.line("SURYA PRATIK", { face: "display-700", size: phone ? 34 : 54, x: cx, y: nameY, anchor: "middle", track: phone ? 1.5 : 3, fill: C.ink });
  const words = ["Learning.", "Building.", "Improving."];
  const ws = phone ? 17 : 22;
  const gap = phone ? 9 : 12;
  let wx = cx - (words.reduce((a, x) => a + T.width(x, "display-600", ws), 0) + gap * 2) / 2;
  words.forEach((x, i) => {
    b += T.line(x, { face: "display-600", size: ws, x: wx, y: nameY + (phone ? 32 : 44), fill: animated ? "" : i ? C.ink : K, cls: animated ? `word w${i}` : "" });
    wx += T.width(x, "display-600", ws) + gap;
  });
  b += T.line("OPEN", { face: "mono-500", size: phone ? 10.5 : 12.5, x: cx, y: h - (phone ? 20 : 24), anchor: "middle", track: 4, fill: K });

  const style = animated
    ? `${flight(R)}
.word{fill:${C.ink};animation:light 9s ease-in-out infinite}
.w1{animation-delay:3s}.w2{animation-delay:6s}
@keyframes light{0%,100%{fill:${C.ink}}5%,28%{fill:${K}}36%{fill:${C.ink}}}
${REDUCED}`
    : "";
  return svg(w, h, {
    title: "A sealed letter from Surya Pratik. Learning. Building. Improving. Open it for the map of projects.",
    defs: sn.defs + grad("wax", [0, 0, 1, 1], [[K], [C.giltMid]]) + grad("paper", [0, 0, 0, 1], [["#101217"], ["#171920"]]) + grad("flap", [0, 0, 0, 1], [["#14161C"], ["#1F222A"]]) + T.defs(),
    style,
    body: b,
  });
}

// ---- 2. The map: one room for each project --------------------------------------

const ROOMS = [
  {
    name: "Li-Fi",
    areas: [LANG, HARD],
    // a laser reaching a solar panel
    draw: () =>
      B(-64, -16, 26, 32, { r: 3 }) + O(-38, 0, 4, { f: K }) + P("M-32 0H30", { s: HARD, w: 2.4, dash: "10 6" }) + B(34, -30, 30, 60, { r: 2 }) +
      P("M44 -30V30M54 -30V30M34 -10H64M34 10H64", { w: 0.9, o: 0.7 }) + P("M-60 16V34M-42 16V34M49 30V42", { w: 1.1 }),
  },
  {
    name: "ORCA",
    areas: [WEB, CLOUD, LANG],
    // a satellite's orbit, and debris crossing it
    draw: () =>
      O(-14, 8, 22, { f: mix(K, 0.28, C.bg), s: G }) + P("M-35 2Q-14 13 7 2M-33 18Q-14 28 5 18M-14 -14Q-24 8 -14 30M-14 -14Q-4 8 -14 30", { w: 0.8, o: 0.6 }) +
      `<g transform="translate(-14 8)" fill="none" stroke-width="1.2"><ellipse rx="48" ry="15" transform="rotate(-24)" stroke="${G}"/><ellipse rx="58" ry="26" transform="rotate(38)" stroke="${K}" stroke-dasharray="5 4"/></g>` +
      `<g transform="translate(30 -12) rotate(-24)">${B(-4, -4, 8, 8, { f: G })}${B(-15, -3, 9, 6)}${B(6, -3, 9, 6)}</g>` +
      O(33, 33, 3.4, { f: HARD }) + P("M33 24V14M33 10V8M42 33H50", { s: HARD, w: 1.2 }),
  },
  {
    name: "FlowIQ",
    areas: [MOBILE, CLOUD],
    // a junction with traffic, and a pin
    draw: () =>
      P("M-64 -9H-9V-50M9 -50V-9H64M64 9H9V50M-9 50V9H-64") + P("M-58 0H-16M16 0H58M0 -46V-16M0 16V46", { s: K, w: 1.2, dash: "7 6" }) +
      [[-47, -7.5, 14, 6], [27, 1.5, 14, 6], [-7.5, 23, 6, 14]].map(([x, y, w, h]) => B(x, y, w, h, { r: 2, f: CLOUD })).join("") +
      P("M30 -20c-9 -12 -9 -22 0 -24c9 2 9 12 0 24z", { s: K, w: 1.6 }) + O(30, -35, 2.6, { f: K }),
  },
  {
    name: "EcoX",
    areas: [MOBILE, HARD],
    // a gas sensor with its gauge and aerial
    draw: () =>
      B(-30, -8, 60, 46, { r: 5 }) + O(-10, 14, 11) + P("M-10 14L-4 7", { s: HARD, w: 2 }) + P("M10 6H22M10 14H22M10 22H18", { w: 1.1 }) + P("M22 -8V-26") + O(22, -29, 3, { f: K }) +
      P("M-22 -16q-6 -8 0 -15t0 -15M-8 -16q-6 -8 0 -15t0 -15M6 -16q-6 -8 0 -15t0 -15", { s: K, w: 1.2, o: 0.8 }),
  },
  {
    name: "Dukaan Dost",
    areas: [AI, WEB, LANG],
    // a shop that listens
    draw: () =>
      P("M-56 -34H56L62 -14H-62Z") + P([-40, -20, 0, 20, 40].map((x) => `M${x} -34L${r2(x * 1.1)} -14`).join(""), { w: 0.9, o: 0.7 }) +
      P("M-62 -14q10 13 20.6 0q10 13 20.6 0q10 13 20.6 0q10 13 20.6 0q10 13 20.6 0q10 13 21 0") + P("M-52 -4V42H52V-4") +
      P([5, 11, 17, 9, 14, 8, 4].map((a, i) => `M${i * 10 - 32} ${20 - a}V${20 + a}`).join(""), { s: AI, w: 2.6 }),
  },
  {
    name: "Knitwear",
    areas: [AI, WEB, CLOUD, LANG],
    // rows of stitches, a fault found in one of them
    draw: () => {
      const v = (y, from, to) => Array.from({ length: to - from }, (_, i) => `M${-56 + (from + i) * 16} ${-38 + y * 16}l7 11l7 -11`).join("");
      return P(v(0, 0, 7) + v(1, 0, 7) + v(3, 0, 4) + v(4, 0, 7), { w: 2.4, o: 0.75 }) + P(v(2, 0, 7), { w: 2.4, s: K }) + P(v(3, 4, 7), { w: 2.4, s: HARD, o: 0.75 }) + P("M-56 44q14 9 28 0t28 0t28 0t26 -2", { s: K, w: 1.3 });
    },
  },
  {
    name: "CSI-Sense",
    areas: [MOBILE, HARD],
    // a room that feels someone walk through it
    draw: () =>
      P("M-14 44H-52V-44H52V44H14") + P("M-14 44A28 28 0 0 1 14 44", { w: 0.9, o: 0.6, dash: "3 3" }) +
      [[-52, -44, 1, 1], [52, -44, -1, 1], [-52, 44, 1, -1], [52, 44, -1, -1]]
        .map(([x, y, a, c]) => O(x, y, 4, { f: K }) + P([14, 23].map((r) => `M${x + a * r} ${y}A${r} ${r} 0 0 ${a * c > 0 ? 1 : 0} ${x} ${y + c * r}`).join(""), { s: MOBILE, w: 1.2 })).join("") +
      foot(-7, 8, -90, 1.2, 0) + foot(6, -4, -90, 1.2, 1),
  },
  {
    name: "kindofui",
    areas: [WEB, LANG],
    // a sheet of interface parts
    draw: () =>
      [[-60, -44, 36, 24], [-18, -44, 24, 24], [12, -44, 48, 24], [-60, -14, 24, 28], [-30, -14, 54, 28], [30, -14, 30, 28], [-60, 20, 48, 24], [-6, 20, 30, 24], [30, 20, 30, 24]].map(([x, y, w, h]) => B(x, y, w, h, { r: 5, sw: 1.3 })).join("") +
      O(-36, -32, 6, { f: WEB }) + P("M-54 -32H-44M18 -36H52M18 -28H40M-24 0H16M2 32H16", { w: 2.4 }) + O(-48, 0, 6) + P("M38 -1l5 6l9 -11", { s: K, w: 2 }) + B(-54, 28, 36, 8, { r: 4, f: K }) + O(45, 32, 5, { f: LANG }),
  },
];

function room(i, { phone, animated }) {
  const T = makeText();
  const { name, areas, draw } = ROOMS[i];
  const w = phone ? 180 : 450;
  const h = phone ? 140 : 190;
  const col = i % 2;
  const row = i >> 1;
  const rows = ROOMS.length / 2;
  // this room's place on the whole sheet
  const X0 = col * w;
  const Y0 = row * h;
  const W = w * 2;
  const H = h * rows;

  let b = `<rect width="${w}" height="${h}" fill="url(#fold)"/>`;
  // the border of the whole sheet: each room shows only its own part of it
  const frame = (d, sw, o) => `<rect x="${d - X0}" y="${d - Y0}" width="${W - 2 * d}" height="${H - 2 * d}" rx="${phone ? 8 : 12}" fill="none" stroke="${K}" stroke-width="${sw}" opacity="${o}"/>`;
  b += phone ? frame(8, 1, 0.75) + frame(11.5, 0.7, 0.5) : frame(14, 1.5, 0.75) + frame(20, 0.7, 0.5);
  // creases: a dark side and a lit side at each fold
  b += col ? `<rect width="7" height="${h}" fill="url(#creaseL)"/>` : `<rect x="${w - 7}" width="7" height="${h}" fill="url(#creaseR)"/>`;
  if (row < rows - 1) b += `<rect y="${h - 6}" width="${w}" height="6" fill="url(#creaseD)"/>`;
  if (row) b += `<rect width="${w}" height="5" fill="url(#creaseU)"/>`;

  b += `<g transform="translate(${phone ? w / 2 : col ? 110 : 118} ${phone ? 52 : 84}) scale(${phone ? 0.62 : 1})">${draw()}</g>`;
  b += T.line(name, { face: "display-600", size: phone ? 15 : 23, x: phone ? w / 2 : 206, y: phone ? 104 : 80, anchor: phone ? "middle" : "start", fill: C.ink });
  if (!phone) areas.forEach((color, k) => (b += stone(214 + k * 21, 104, 6.6, color, { glow: false })));

  // The walk: one line of footprints through every room, turning at each row.
  const right = row % 2 === 0;
  const y = (x) => (phone ? 122 : 158) + (phone ? 2.4 : 6) * Math.sin(((x + X0) / W) * Math.PI * 6 + row);
  const margin = phone ? 18 : 34;
  const xs = [];
  for (let x = margin; x <= W - margin; x += phone ? 11 : 17) xs.push(x);
  if (!right) xs.reverse();
  if (row === rows - 1) xs.length -= 4; // the ball waits where the walk ends
  let k = 0;
  xs.forEach((gx, n) => {
    const x = gx - X0;
    if (x < -4 || x > w + 4) return;
    const dir = Math.atan2(y(x + 1) - y(x - 1), 2) * (180 / Math.PI) + (right ? 0 : 180);
    const step = foot(x, y(x) + (n % 2 ? 1 : -1) * (phone ? 2.4 : 3.8), dir, phone ? 0.62 : 1, n % 2);
    b += animated ? `<g class="st" style="animation-delay:${r2(k++ * 0.32)}s">${step}</g>` : step;
  });

  let ballDefs = "";
  let style = animated ? `.st{animation:st 11s linear infinite;opacity:.28}@keyframes st{0%{opacity:.28}2%{opacity:1}30%{opacity:.8}55%,100%{opacity:.28}}` : "";
  if (row === rows - 1 && !col) {
    const R = phone ? 4.6 : 8;
    const s = snitch(phone ? 34 : 62, phone ? 119 : 155, R, animated, 2.2);
    b += s.body;
    ballDefs = s.defs;
    if (animated) style += flight(R).replace(/^\.hover\{[^}]*\}$/m, ""); // its wings beat, but it stays put
  }
  if (style) style += `${REDUCED}@media (prefers-reduced-motion: reduce){.st{opacity:1}}`;

  const dark = (row + col) % 2;
  const defs =
    ballDefs + footDefs +
    (dark ? grad("fold", [1, 0, 0, 1], [["#14161C"], ["#0E1014"]]) : grad("fold", [0, 0, 1, 1], [["#1B1E26"], ["#12141A"]])) +
    (col ? grad("creaseL", [1, 0, 0, 0], [["#fff", 0], ["#fff", 0.1]]) : grad("creaseR", [0, 0, 1, 0], [["#000", 0], ["#000", 0.55]])) +
    (row < rows - 1 ? grad("creaseD", [0, 0, 0, 1], [["#000", 0], ["#000", 0.55]]) : "") +
    (row ? grad("creaseU", [0, 1, 0, 0], [["#fff", 0], ["#fff", 0.1]]) : "") +
    T.defs();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none" role="img" aria-label="${name}">
<title>${name}</title>
<defs>${defs}</defs>
${style ? `<style>${style}</style>\n` : ""}${b}
</svg>
`;
}

// ---- 3. The key of the map: the six areas and their stones -------------------------

function legend({ phone }) {
  const T = makeText();
  const w = phone ? 360 : 900;
  const h = phone ? 92 : 62;
  const fs = phone ? 11.5 : 14.5;
  const r = phone ? 5.6 : 7;
  const widths = AREAS.map((a) => r * 2 + 10 + T.width(a.label, "display-500", fs));
  const gap = (w - 60 - widths.reduce((a, c) => a + c, 0)) / (AREAS.length - 1);
  let x = 30;
  let b = "";
  AREAS.forEach((a, i) => {
    const px = phone ? [18, 136, 236][i % 3] : x;
    const py = phone ? 30 + (i > 2 ? 32 : 0) : 32;
    b += stone(px + r, py, r, a.color, { glow: false }) + T.line(a.label, { face: "display-500", size: fs, x: px + r * 2 + 8, y: py + fs * 0.34, fill: C.muted });
    x += widths[i] + gap;
  });
  return svg(w, h, { title: `The six areas: ${AREAS.map((a) => a.label).join(", ")}.`, defs: T.defs(), body: b });
}

// ---- Write everything -----------------------------------------------------------------

const files = { "v4-legend.svg": legend({}), "v4-legend-phone.svg": legend({ phone: true }) };
for (const phone of [false, true])
  for (const animated of [true, false]) {
    const tail = `${phone ? "-phone" : ""}${animated ? "" : "-still"}.svg`;
    files[`v4-letter${tail}`] = letter({ phone, animated });
    ROOMS.forEach((p, i) => (files[`v4-room-${p.name.toLowerCase().replace(/\s+/g, "-")}${tail}`] = room(i, { phone, animated })));
  }
let desktop = 0;
for (const [name, content] of Object.entries(files)) {
  writeFileSync(new URL(name, OUT), content);
  if (!/phone|still/.test(name)) desktop += content.length;
}
console.log(`${Object.keys(files).length} files; a desktop visitor loads ${(desktop / 1024).toFixed(0)} KB`);
