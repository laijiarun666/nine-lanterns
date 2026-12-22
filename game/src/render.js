// Canvas painting: nine rain-lit rooms, a narrow HUD, inventory strip.
// Every clickable thing registers a hit rectangle for main.js to dispatch.
import { ROOMS, ITEMS, KEEPSAKES, PUZZLES } from './data.js';
import { S, solvedCount, elapsedMs, lanternGlow } from './state.js';
import { drawModal } from './puzzles.js';

export const hits = [];
export function hit(x, y, w, h, id, label, kind = 'hot') {
  hits.push({ x, y, w, h, id, label, kind });
}
export function roomMeta(id) { return ROOMS.find((r) => r.id === id); }

const W = 1280, H = 720;
let rainSeed = [];
for (let i = 0; i < 140; i++) rainSeed.push({ x: Math.random() * W, y: Math.random() * H, v: 9 + Math.random() * 14 });

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, str, x, y, size, color, align = 'left', weight = '600', font = 'Georgia,serif') {
  c.fillStyle = color; c.font = `${weight} ${size}px ${font}`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillText(str, x, y);
}
function glow(c, x, y, radius, color, alpha) {
  const g = c.createRadialGradient(x, y, 4, x, y, radius);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.globalAlpha = alpha; c.fillStyle = g;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2); c.restore();
}

function paintShell(c, meta, now) {
  const wall = c.createLinearGradient(0, 44, 0, 648);
  wall.addColorStop(0, meta.tint); wall.addColorStop(0.72, '#171310'); wall.addColorStop(1, '#0d0a08');
  c.fillStyle = wall; c.fillRect(0, 44, W, 604);
  // wainscot line + floorboards in perspective
  c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 470, W, 6);
  const floor = c.createLinearGradient(0, 476, 0, 648);
  floor.addColorStop(0, '#3a2a1c'); floor.addColorStop(1, '#191008');
  c.fillStyle = floor; c.fillRect(0, 476, W, 172);
  c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2;
  for (let i = -6; i <= 6; i++) {
    c.beginPath(); c.moveTo(640 + i * 46, 476); c.lineTo(640 + i * 150, 648); c.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const y = 492 + i * i * 9 + i * 16;
    c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
  }
  // ceiling beams
  c.fillStyle = '#120c07';
  for (let i = 0; i < 5; i++) c.fillRect(0, 52 + i * 4, W, 3);
  for (const bx of [90, 430, 770, 1110]) c.fillRect(bx, 44, 26, 120);
  // wall panelling: recessed timber frames catching lantern light
  c.strokeStyle = 'rgba(232,197,132,.13)'; c.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    c.strokeRect(36 + i * 208, 92, 176, 348);
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.strokeRect(44 + i * 208, 100, 160, 332);
    c.strokeStyle = 'rgba(232,197,132,.13)';
  }
  // timber posts with grain
  for (const px of [196, 556, 916]) {
    const pg = c.createLinearGradient(px, 0, px + 30, 0);
    pg.addColorStop(0, '#1c1108'); pg.addColorStop(0.5, '#33200f'); pg.addColorStop(1, '#160d05');
    c.fillStyle = pg; c.fillRect(px, 44, 30, 432);
    c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.2;
    for (let gline = 0; gline < 3; gline++) {
      c.beginPath(); c.moveTo(px + 7 + gline * 8, 52);
      c.bezierCurveTo(px + 4 + gline * 8, 200, px + 11 + gline * 8, 330, px + 7 + gline * 8, 468);
      c.stroke();
    }
  }
  // warm light pooling + lantern reflections streaking the wet floorboards
  glow(c, 640, 620, 520, 'rgba(120,160,220,0.20)', 0.5 + lanternGlow() * 0.3);
  for (const rx of [330, 640, 950]) {
    const rg = c.createLinearGradient(0, 486, 0, 646);
    rg.addColorStop(0, 'rgba(255,176,66,.20)'); rg.addColorStop(1, 'rgba(255,176,66,0)');
    c.fillStyle = rg;
    c.beginPath(); c.moveTo(rx - 16, 486); c.lineTo(rx + 16, 486);
    c.lineTo(rx + 44, 646); c.lineTo(rx - 44, 646); c.closePath(); c.fill();
  }
  void now;
}

function paintWindow(c, x, y, w, h, now, moon = false) {
  c.fillStyle = '#0a1420'; rr(c, x, y, w, h, 6); c.fill();
  const sky = c.createLinearGradient(x, y, x, y + h);
  sky.addColorStop(0, '#16283e'); sky.addColorStop(1, '#0b1522');
  c.fillStyle = sky; rr(c, x + 6, y + 6, w - 12, h - 12, 4); c.fill();
  if (moon) { glow(c, x + w * 0.72, y + h * 0.3, 90, 'rgba(220,232,255,0.8)', 0.8);
    c.fillStyle = '#e8eef7'; c.beginPath(); c.arc(x + w * 0.72, y + h * 0.3, 22, 0, 7); c.fill(); }
  c.strokeStyle = 'rgba(190,215,245,.55)'; c.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) {
    const rx = x + 10 + ((i * 53 + now * 0.11) % (w - 20));
    const ry = y + 8 + ((i * 97 + now * 0.35) % (h - 24));
    c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 3, ry + 13); c.stroke();
  }
  c.strokeStyle = '#241708'; c.lineWidth = 7; rr(c, x, y, w, h, 6); c.stroke();
  c.lineWidth = 4;
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + (w / 4) * i, y); c.lineTo(x + (w / 4) * i, y + h); c.stroke(); }
  for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(x, y + (h / 3) * i); c.lineTo(x + w, y + (h / 3) * i); c.stroke(); }
}

export function paintLantern(c, x, y, scale, lit, glyph = '燈', now = 0) {
  const flicker = lit ? 0.92 + Math.sin(now / 130 + x) * 0.08 : 1;
  if (lit) glow(c, x, y, 150 * scale * flicker, 'rgba(255,176,66,0.85)', 0.55);
  c.strokeStyle = '#0e0a06'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(x, y - 74 * scale); c.lineTo(x, y - 34 * scale); c.stroke();
  const body = c.createRadialGradient(x, y, 4, x, y, 46 * scale);
  if (lit) { body.addColorStop(0, '#ffe9b0'); body.addColorStop(0.55, '#f5a83c'); body.addColorStop(1, '#b45f16'); }
  else { body.addColorStop(0, '#5a4a3a'); body.addColorStop(1, '#33291e'); }
  c.fillStyle = body;
  c.beginPath(); c.ellipse(x, y, 40 * scale, 34 * scale, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(90,40,8,.65)'; c.lineWidth = 1.6;
  for (let i = -3; i <= 3; i++) {
    c.beginPath(); c.ellipse(x, y, Math.abs(i) * 11 * scale + 3, 34 * scale, 0, 0, 7); c.stroke();
  }
  c.fillStyle = '#1c1208';
  c.fillRect(x - 16 * scale, y - 40 * scale, 32 * scale, 9 * scale);
  c.fillRect(x - 16 * scale, y + 31 * scale, 32 * scale, 9 * scale);
  text(c, glyph, x, y + 1, 30 * scale, lit ? '#7a2d08' : '#191008', 'center', '700');
  c.strokeStyle = '#c33d2e'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(x, y + 40 * scale); c.lineTo(x, y + 62 * scale); c.stroke();
}

function paintDoor(c, x, y, w, h, label, locked, glyph) {
  const grad = c.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#2e1c0e'); grad.addColorStop(0.5, '#4a2f18'); grad.addColorStop(1, '#2a190c');
  c.fillStyle = grad; rr(c, x, y, w, h, 8); c.fill();
  c.strokeStyle = '#120a04'; c.lineWidth = 5; rr(c, x, y, w, h, 8); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2.5;
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + (w / 4) * i, y + 8); c.lineTo(x + (w / 4) * i, y + h - 8); c.stroke(); }
  c.strokeRect(x + 14, y + 18, w - 28, h * 0.34);
  c.strokeRect(x + 14, y + h * 0.56, w - 28, h * 0.36);
  text(c, glyph, x + w / 2, y + h * 0.27, 44, 'rgba(232,197,132,.85)', 'center', '700');
  // ring handle + lock plate
  c.strokeStyle = '#c9a24d'; c.lineWidth = 5;
  c.beginPath(); c.arc(x + w / 2, y + h * 0.52, 17, 0, 7); c.stroke();
  c.fillStyle = locked ? '#8a6a25' : '#3f5a3a';
  rr(c, x + w / 2 - 15, y + h * 0.52 - 34, 30, 26, 5); c.fill();
  text(c, locked ? '🔒' : '✓', x + w / 2, y + h * 0.52 - 20, 15, '#fff2cf', 'center');
  text(c, label, x + w / 2, y + h + 18, 17, '#e8dcc2', 'center');
}

function paintTable(c, x, y, w) {
  c.fillStyle = '#3d2812'; rr(c, x, y, w, 18, 4); c.fill();
  c.fillStyle = '#2a1a0a';
  c.fillRect(x + 14, y + 18, 14, 92); c.fillRect(x + w - 28, y + 18, 14, 92);
  c.fillStyle = 'rgba(255,210,140,.16)'; c.fillRect(x, y, w, 5);
}

function paintShelf(c, x, y, w, h, rows, seed) {
  c.fillStyle = '#241708'; rr(c, x, y, w, h, 5); c.fill();
  const palette = ['#7a3b2e', '#33526b', '#4a6741', '#8a6d2f', '#5d3a5e', '#2e5a5a'];
  for (let r = 0; r < rows; r++) {
    const sy = y + 12 + r * ((h - 20) / rows);
    let bx = x + 12;
    while (bx < x + w - 26) {
      const bw = 13 + ((bx * 7 + r * 31 + seed) % 12);
      const bh = (h - 20) / rows - 16 - ((bx + r) % 9);
      c.fillStyle = palette[(bx + r * 3 + seed) % palette.length];
      c.fillRect(bx, sy + ((h - 20) / rows - 12 - bh), bw, bh);
      c.fillStyle = 'rgba(240,220,180,.75)';
      c.fillRect(bx + 2, sy + ((h - 20) / rows - 12 - bh) + 7, bw - 4, 3);
      bx += bw + 3;
    }
    c.fillStyle = '#3d2812'; c.fillRect(x + 6, sy + (h - 20) / rows - 12, w - 12, 8);
  }
}

function paintScroll(c, x, y, w, h, chars, title) {
  c.fillStyle = '#e9dcbc'; rr(c, x, y, w, h, 4); c.fill();
  c.fillStyle = '#b39b62'; c.fillRect(x, y, w, 10); c.fillRect(x, y + h - 10, w, 10);
  text(c, title, x + w / 2, y + 28, 15, '#6b4f22', 'center');
  chars.split('').forEach((ch, i) => {
    text(c, ch, x + w / 2, y + 62 + i * 34, 27, '#2c2114', 'center', '700');
  });
}

function paintKeepsakes(c, roomId, now) {
  for (const k of KEEPSAKES.filter((k) => k.room === roomId && !S.keepsakes.includes(k.id))) {
    const pulse = 0.6 + Math.sin(now / 420 + k.x) * 0.4;
    glow(c, k.x, k.y, 30, 'rgba(255,220,150,0.9)', 0.35 * pulse);
    c.fillStyle = '#ffe6a8';
    c.beginPath();
    c.moveTo(k.x, k.y - 9); c.lineTo(k.x + 3, k.y - 3); c.lineTo(k.x + 9, k.y);
    c.lineTo(k.x + 3, k.y + 3); c.lineTo(k.x, k.y + 9); c.lineTo(k.x - 3, k.y + 3);
    c.lineTo(k.x - 9, k.y); c.lineTo(k.x - 3, k.y - 3); c.closePath(); c.fill();
    hit(k.x - 20, k.y - 20, 40, 40, `keepsake:${k.id}`, `Keepsake: ${k.name}`);
  }
}

function blueprintSpot(c, id, x, y) {
  if (S.flags[`bp_${id}`]) return;
  c.save(); c.translate(x, y); c.rotate(-0.12);
  c.fillStyle = '#d8e4ee'; c.fillRect(-26, -18, 52, 36);
  c.strokeStyle = '#3a5a7a'; c.lineWidth = 1.6;
  c.strokeRect(-20, -12, 40, 24);
  c.beginPath(); c.arc(0, 0, 9, 0, 7); c.stroke();
  c.beginPath(); c.moveTo(-20, 12); c.lineTo(20, -12); c.stroke();
  c.restore();
  hit(x - 32, y - 26, 64, 52, `blueprint:${id}`, 'Blueprint scrap');
}

// ---- the nine rooms -------------------------------------------------------
function paintHall(c, now) {
  paintWindow(c, 70, 110, 210, 250, now);
  paintWindow(c, 1000, 110, 210, 250, now);
  paintLantern(c, 360, 210, 1.05, true, '迎', now);
  paintLantern(c, 920, 210, 1.05, S.solved.drain, '歸', now);
  // the great gate, centre stage, three locks
  paintDoor(c, 500, 130, 280, 360, 'The Great Gate — three locks', !S.flags.gateOpen, '沈');
  for (let i = 0; i < 3; i++) {
    const lx = 560 + i * 80, ly = 330;
    const open = i === 0 ? S.solved.drain : i === 1 ? S.litLanterns.length >= 9 : S.flags.gateKeyUsed;
    c.fillStyle = open ? '#3f5a3a' : '#8a6a25'; rr(c, lx - 19, ly - 14, 38, 40, 7); c.fill();
    c.strokeStyle = '#d9b45b'; c.lineWidth = 4;
    c.beginPath(); c.arc(lx, ly - 16, 13, Math.PI, open ? Math.PI * 1.55 : 0); c.stroke();
    text(c, open ? '✓' : '🔒', lx, ly + 7, 17, '#fff2cf', 'center');
  }
  hit(500, 130, 280, 380, 'gate', 'Great Gate: three locks, one key, nine lights');
  // plaque with the plain-sight clue
  c.fillStyle = '#1c1208'; rr(c, 520, 78, 240, 40, 5); c.fill();
  c.strokeStyle = '#c9a24d'; c.lineWidth = 2; rr(c, 520, 78, 240, 40, 5); c.stroke();
  text(c, '三鎖 · 一鑰 · 九燈', 640, 99, 24, '#e8c584', 'center', '700');
  hit(520, 78, 240, 40, 'plaque', 'Read the gate plaque');
  // red couplets flanking the gate, gold characters on wet paper
  for (const [bx, chars] of [[452, '雨夜歸人'], [792, '燈火候門']]) {
    const bg = c.createLinearGradient(bx, 140, bx + 38, 140);
    bg.addColorStop(0, '#7e241c'); bg.addColorStop(0.5, '#a83226'); bg.addColorStop(1, '#6e1f18');
    c.fillStyle = bg; rr(c, bx, 140, 38, 308, 4); c.fill();
    c.strokeStyle = 'rgba(217,180,91,.8)'; c.lineWidth = 2; rr(c, bx, 140, 38, 308, 4); c.stroke();
    chars.split('').forEach((ch, i) => {
      text(c, ch, bx + 19, 182 + i * 72, 27, '#f2d492', 'center', '700');
    });
  }
  // brass gate studs in rows, catching the lantern light
  for (const sy of [168, 262, 398, 452]) {
    for (let i = 0; i < 6; i++) {
      const sx = 532 + i * 43;
      const sg = c.createRadialGradient(sx - 3, sy - 3, 1, sx, sy, 10);
      sg.addColorStop(0, '#ffe9b0'); sg.addColorStop(0.6, '#c9a24d'); sg.addColorStop(1, '#6e5226');
      c.fillStyle = sg; c.beginPath(); c.arc(sx, sy, 9, 0, 7); c.fill();
    }
  }
  // worn stone threshold steps, wet sheen on the edges
  c.fillStyle = '#3d4148'; rr(c, 484, 518, 312, 16, 3); c.fill();
  c.fillStyle = '#2e3238'; rr(c, 462, 536, 356, 15, 3); c.fill();
  c.fillStyle = 'rgba(200,220,245,.35)';
  c.fillRect(484, 518, 312, 2.5); c.fillRect(462, 536, 356, 2.5);
  // porcelain umbrella stand: folded oil-paper umbrellas with curved handles
  const umb = [['#8a3b2e', 138, 322], ['#33526b', 166, 306], ['#4a6741', 194, 330]];
  for (const [col, ux, uy] of umb) {
    c.fillStyle = col;
    c.beginPath(); c.moveTo(ux, uy); c.quadraticCurveTo(ux + 17, uy + 58, ux + 8, uy + 122);
    c.quadraticCurveTo(ux, uy + 132, ux - 8, uy + 122);
    c.quadraticCurveTo(ux - 17, uy + 58, ux, uy); c.fill();
    c.strokeStyle = 'rgba(240,225,190,.45)'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(ux, uy + 6); c.lineTo(ux, uy + 124); c.stroke();
    c.strokeStyle = '#c9a24d'; c.lineWidth = 4;
    c.beginPath(); c.arc(ux + 7, uy - 8, 8, Math.PI * 0.9, Math.PI * 2.15); c.stroke();
  }
  const ug = c.createLinearGradient(118, 430, 214, 430);
  ug.addColorStop(0, '#1d2c3a'); ug.addColorStop(0.45, '#3d5a74'); ug.addColorStop(1, '#16222e');
  c.fillStyle = ug; rr(c, 118, 432, 96, 118, 10); c.fill();
  c.strokeStyle = '#c9a24d'; c.lineWidth = 2.5; rr(c, 118, 432, 96, 118, 10); c.stroke();
  c.fillStyle = 'rgba(232,197,132,.85)';
  for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(136 + i * 20, 492, 5, 0, 7); c.fill(); }
  text(c, '傘', 166, 468, 24, 'rgba(242,228,196,.9)', 'center', '700');
  hit(105, 295, 120, 260, 'umbrellas', 'Umbrella stand');
  // coat stand: turned-wood pole, brass hooks, hat, scarf and grandfather's coat
  c.strokeStyle = '#241408'; c.lineWidth = 10;
  c.beginPath(); c.moveTo(1120, 552); c.lineTo(1120, 296); c.stroke();
  c.strokeStyle = '#c9a24d'; c.lineWidth = 4;
  for (const dir of [-1, 1]) {
    c.beginPath(); c.moveTo(1120, 312);
    c.quadraticCurveTo(1120 + dir * 34, 300, 1120 + dir * 38, 322); c.stroke();
  }
  c.fillStyle = '#2e2118';
  c.beginPath(); c.ellipse(1084, 318, 34, 9, -0.12, 0, 7); c.fill();
  rr(c, 1062, 288, 44, 30, 8); c.fill();
  const cg = c.createLinearGradient(1078, 330, 1162, 330);
  cg.addColorStop(0, '#3a2c4e'); cg.addColorStop(0.5, '#5a4878'); cg.addColorStop(1, '#2e2240');
  c.fillStyle = cg;
  c.beginPath();
  c.moveTo(1096, 336); c.quadraticCurveTo(1120, 324, 1144, 336);
  c.lineTo(1158, 382); c.lineTo(1148, 388); c.lineTo(1152, 478);
  c.quadraticCurveTo(1120, 490, 1088, 478); c.lineTo(1092, 388);
  c.lineTo(1082, 382); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(20,12,28,.65)'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(1120, 342); c.lineTo(1120, 480); c.stroke();
  c.fillStyle = '#d9b45b';
  for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(1120, 372 + i * 28, 4, 0, 7); c.fill(); }
  c.strokeStyle = '#9c3a34'; c.lineWidth = 9;
  c.beginPath(); c.moveTo(1102, 330); c.quadraticCurveTo(1114, 392, 1106, 440); c.stroke();
  hit(1060, 282, 122, 275, 'coat', 'Grandfather\'s coat');
  // puddles mirroring the lanterns, rain rings spreading
  for (const px of [360, 920]) {
    const pg = c.createRadialGradient(px, 592, 6, px, 592, 118);
    pg.addColorStop(0, 'rgba(255,176,66,.42)'); pg.addColorStop(0.55, 'rgba(120,90,60,.22)');
    pg.addColorStop(1, 'rgba(20,26,36,0)');
    c.fillStyle = pg; c.beginPath(); c.ellipse(px, 592, 118, 19, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(210,228,250,.5)'; c.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const phase = ((now / 1400) + i / 3 + px / 900) % 1;
      c.save(); c.globalAlpha = 0.55 * (1 - phase);
      c.beginPath(); c.ellipse(px - 40 + i * 42, 590 + (i % 2) * 7,
        8 + phase * 30, 2.5 + phase * 6, 0, 0, 7); c.stroke(); c.restore();
    }
  }
  // drain grate in the floor, stone rim worn smooth
  c.strokeStyle = '#4a4f57'; c.lineWidth = 7;
  c.beginPath(); c.ellipse(640, 590, 126, 33, 0, 0, 7); c.stroke();
  c.fillStyle = '#10151c'; c.beginPath(); c.ellipse(640, 590, 120, 30, 0, 0, 7); c.fill();
  c.fillStyle = 'rgba(150,190,230,.20)';
  c.beginPath(); c.ellipse(640, 584, 104, 17, 0, 0, 7); c.fill();
  c.strokeStyle = '#5a6a7a'; c.lineWidth = 4;
  for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(640 + i * 24, 566); c.lineTo(640 + i * 24, 614); c.stroke(); }
  if (!S.solved.drain) glow(c, 655, 592, 34, 'rgba(200,225,255,0.95)', 0.8);
  hit(515, 555, 250, 70, 'drain', 'Floor drain — something glints below');
  paintDoor(c, 300, 300, 120, 210, 'Study →', !S.solved.studydoor, '書');
  hit(300, 300, 120, 235, 'door:study', S.solved.studydoor ? 'Enter the Study' : 'Study door (locked)');
  blueprintSpot(c, 'hall', 905, 545);
}

function paintStudy(c, now) {
  paintWindow(c, 540, 100, 200, 230, now, true);
  paintLantern(c, 150, 190, 0.95, true, '讀', now);
  paintShelf(c, 60, 250, 300, 270, 3, 5);
  // the four coloured books, enlarged on the middle shelf
  const books = [['green', '#3f7a3a', '松'], ['blue', '#33526b', '江'], ['red', '#9c3a34', '梅'], ['gold', '#b08a2e', '月']];
  books.forEach(([id, col, ch], i) => {
    const bx = 92 + i * 62, pressed = (S.flags.bookSeq || []).includes(id);
    c.fillStyle = col; rr(c, bx, pressed ? 348 : 336, 48, 92, 4); c.fill();
    c.fillStyle = 'rgba(240,220,180,.85)'; c.fillRect(bx + 6, (pressed ? 348 : 336) + 12, 36, 4);
    text(c, ch, bx + 24, (pressed ? 348 : 336) + 52, 26, '#f2e4c4', 'center', '700');
    hit(bx, 330, 48, 105, `book:${id}`, `Push the ${id} book`);
  });
  if (S.solved.books) { glow(c, 210, 470, 90, 'rgba(255,210,130,0.8)', 0.6);
    text(c, '暗格 open', 210, 478, 17, '#ffe2a8', 'center'); }
  hit(60, 440, 300, 85, 'bookshelf', 'Bookshelf drawer');
  paintTable(c, 450, 430, 380);
  // desk: poem slip, ledger, abacus
  c.fillStyle = '#e9dcbc'; rr(c, 480, 392, 92, 44, 3); c.fill();
  text(c, '松江梅月', 526, 415, 19, '#2c2114', 'center', '700');
  hit(475, 385, 105, 58, 'poem', 'Poem slip on the desk');
  c.fillStyle = '#5d3a2e'; rr(c, 700, 388, 104, 50, 4); c.fill();
  text(c, '賬 ledger', 752, 414, 17, '#f2e4c4', 'center');
  hit(695, 382, 115, 62, 'ledger', 'Open ledger');
  c.fillStyle = '#6b4423'; rr(c, 585, 380, 110, 58, 6); c.fill();
  for (let col = 0; col < 3; col++) for (let bead = 0; bead < 4; bead++) {
    c.fillStyle = bead < 2 ? '#c33d2e' : '#e8dcc2';
    c.beginPath(); c.ellipse(608 + col * 32, 394 + bead * 12, 11, 6, 0, 0, 7); c.fill();
  }
  hit(580, 372, 122, 74, 'abacus', 'Abacus — three columns unset');
  // brass dial safe
  const sx = 920, sy = 270;
  const sg = c.createLinearGradient(sx, sy, sx + 260, sy + 260);
  sg.addColorStop(0, '#4c4238'); sg.addColorStop(0.5, '#6e5f45'); sg.addColorStop(1, '#3a322a');
  c.fillStyle = sg; rr(c, sx, sy, 260, 260, 14); c.fill();
  c.strokeStyle = '#c9a24d'; c.lineWidth = 3; rr(c, sx + 14, sy + 14, 232, 232, 10); c.stroke();
  c.fillStyle = '#241c12'; c.beginPath(); c.arc(sx + 130, sy + 118, 74, 0, 7); c.fill();
  c.strokeStyle = '#d9b45b'; c.lineWidth = 5; c.beginPath(); c.arc(sx + 130, sy + 118, 74, 0, 7); c.stroke();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    text(c, String(i), sx + 130 + Math.cos(a) * 56, sy + 118 + Math.sin(a) * 56, 19, '#e8c584', 'center', '700');
  }
  c.fillStyle = '#c9a24d'; c.beginPath(); c.arc(sx + 130, sy + 118, 17, 0, 7); c.fill();
  text(c, S.solved.safe ? 'OPEN 開' : '保險櫃 SAFE', sx + 130, sy + 228, 19, '#ffe2a8', 'center', '700');
  hit(sx, sy, 260, 260, 'safe', 'Brass dial safe — three numbers');
  paintDoor(c, 60, 90, 110, 150, '← Hall', false, '廳');
  hit(60, 90, 110, 175, 'door:hall', 'Back to Gate Hall');
  paintDoor(c, 1110, 90, 110, 150, 'Apothecary →', !S.flags.herbUnlocked, '藥');
  hit(1110, 90, 110, 175, 'door:apothecary', S.flags.herbUnlocked ? 'Enter Apothecary' : 'Apothecary door (herb key)');
  blueprintSpot(c, 'study', 500, 545);
}

function paintApothecary(c, now) {
  paintLantern(c, 640, 165, 1.0, true, '藥', now);
  // hundred-drawer cabinet
  const cx = 240, cy = 215, cw = 800, chh = 300;
  c.fillStyle = '#2c1e10'; rr(c, cx - 14, cy - 14, cw + 28, chh + 28, 8); c.fill();
  for (let row = 0; row < 10; row++) for (let col = 0; col < 10; col++) {
    const dx = cx + col * (cw / 10), dy = cy + row * (chh / 10);
    const isTarget = row === 3 && col === 6;
    c.fillStyle = isTarget && S.solved.drawers ? '#5a4630' : (row + col) % 2 ? '#43301c' : '#3a2a18';
    rr(c, dx + 2, dy + 2, cw / 10 - 4, chh / 10 - 4, 3); c.fill();
    c.fillStyle = '#e9dcbc'; c.fillRect(dx + 14, dy + 5, 34, 13);
    text(c, '藥材', dx + 31, dy + 12, 10.5, '#5a4630', 'center');
    c.fillStyle = '#c9a24d'; c.beginPath(); c.arc(dx + 62, dy + 15, 4, 0, 7); c.fill();
    hit(dx, dy, cw / 10, chh / 10, `drawer:${row * 10 + col + 1}`, `Drawer ${row * 10 + col + 1}`);
  }
  text(c, '百子櫃 — one hundred drawers', 640, 192, 20, '#cfe8c0', 'center');
  paintTable(c, 430, 545, 420);
  // steelyard scale on the table
  c.strokeStyle = '#c9a24d'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(640, 470); c.lineTo(640, 548); c.stroke();
  c.beginPath(); c.moveTo(520, 488); c.lineTo(760, 488); c.stroke();
  for (const px of [535, 745]) {
    c.lineWidth = 2; c.beginPath(); c.moveTo(px, 488); c.lineTo(px - 34, 532); c.moveTo(px, 488); c.lineTo(px + 34, 532); c.stroke();
    c.fillStyle = '#8a6a25'; c.beginPath(); c.ellipse(px, 536, 40, 10, 0, 0, 7); c.fill();
  }
  text(c, S.solved.scale ? 'balanced ✓' : '戥子 steelyard', 640, 462, 17, '#ffe2a8', 'center');
  hit(480, 450, 320, 105, 'scale', 'Steelyard balance');
  c.fillStyle = '#e9dcbc'; rr(c, 880, 500, 120, 52, 3); c.fill();
  text(c, '藥方 Rx', 940, 527, 19, '#2c2114', 'center', '700');
  hit(875, 495, 130, 62, 'prescription', 'Prescription slip');
  paintDoor(c, 60, 300, 110, 190, '← Study', false, '書');
  hit(60, 300, 110, 215, 'door:study', 'Back to Study');
  paintDoor(c, 1110, 300, 110, 190, 'Loft →', !S.solved.scale, '繡');
  hit(1110, 300, 110, 215, 'door:loft', S.solved.scale ? 'Climb to Embroidery Loft' : 'Loft stairs (finish the prescription)');
  blueprintSpot(c, 'apothecary', 180, 575);
}

function paintLoft(c, now) {
  paintWindow(c, 880, 95, 260, 300, now, true);
  paintLantern(c, 190, 200, 0.95, true, '繡', now);
  // moonlight bar + bronze mirror
  const angle = S.flags.mirrorAngle ?? 1;
  c.save(); c.globalAlpha = 0.34; c.fillStyle = '#cfe2ff';
  c.beginPath();
  c.moveTo(1010, 150); c.lineTo(1080, 150);
  c.lineTo(560 + angle * 90, 470); c.lineTo(470 + angle * 90, 470);
  c.closePath(); c.fill(); c.restore();
  const mg = c.createRadialGradient(1010, 430, 6, 1010, 430, 78);
  mg.addColorStop(0, '#f4e3b8'); mg.addColorStop(0.7, '#b08a4e'); mg.addColorStop(1, '#6e5226');
  c.fillStyle = mg; c.beginPath(); c.arc(1010, 430, 76, 0, 7); c.fill();
  c.strokeStyle = '#4a3512'; c.lineWidth = 6; c.beginPath(); c.arc(1010, 430, 76, 0, 7); c.stroke();
  text(c, '鏡', 1010, 432, 44, 'rgba(74,53,18,.75)', 'center', '700');
  c.fillStyle = '#2a1a0a'; c.fillRect(1000, 500, 20, 60);
  hit(925, 345, 170, 220, 'mirror', 'Bronze mirror — click to angle it');
  if (S.solved.mirror) { glow(c, 740, 470, 80, 'rgba(255,230,170,0.9)', 0.75);
    text(c, '✦ something glints', 740, 440, 17, '#ffeec2', 'center'); }
  hit(660, 420, 160, 110, 'mirrorcorner', 'Dark corner of the screen');
  // five silk spools on a carved rail: dawn to deep water
  c.fillStyle = '#2a1a0a'; c.fillRect(300, 158, 300, 10);
  const spoolCols = ['#c33d2e', '#d9a441', '#33526b', '#e07a2e', '#4a7a3a'];
  spoolCols.forEach((col, i) => {
    const sx = 332 + i * 60, tapped = (S.flags.spoolSeq || []).includes(i);
    c.strokeStyle = '#6e5226'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(sx, 168); c.lineTo(sx, 188); c.stroke();
    c.fillStyle = '#8a6a3a'; rr(c, sx - 17, 188, 34, 8, 3); c.fill(); rr(c, sx - 17, 240, 34, 8, 3); c.fill();
    c.fillStyle = col; rr(c, sx - 15, 196, 30, 44, 6); c.fill();
    c.fillStyle = 'rgba(255,244,220,.35)'; c.fillRect(sx - 5, 198, 7, 40);
    c.strokeStyle = tapped ? '#ffd977' : 'rgba(0,0,0,.35)'; c.lineWidth = tapped ? 3 : 1.5;
    for (let wline = 0; wline < 4; wline++) {
      c.beginPath(); c.moveTo(sx - 15, 204 + wline * 10); c.lineTo(sx + 15, 200 + wline * 10); c.stroke();
    }
    hit(sx - 26, 182, 52, 72, `spool:${i}`, 'Silk spool — tap dawn to deep water');
  });
  text(c, S.solved.spools ? 'dawn to deep water ✓' : '絲 five silk spools', 450, 138, 17, '#f2d8e4', 'center', '700');
  hit(300, 120, 300, 40, 'spools', 'Carved spool rail');
  // folding screen
  for (let i = 0; i < 3; i++) {
    c.fillStyle = ['#3a2c3e', '#44334a', '#382a40'][i];
    rr(c, 560 + i * 78, 300, 74, 250, 4); c.fill();
    c.strokeStyle = '#c9a24d'; c.lineWidth = 2; rr(c, 560 + i * 78, 300, 74, 250, 4); c.stroke();
    text(c, '花鳥風月'[i], 597 + i * 78, 400, 34, 'rgba(232,197,132,.8)', 'center', '700');
  }
  // embroidery hoop
  c.strokeStyle = '#8a6a3a'; c.lineWidth = 10;
  c.beginPath(); c.arc(360, 400, 108, 0, 7); c.stroke();
  c.fillStyle = '#efe3cc'; c.beginPath(); c.arc(360, 400, 100, 0, 7); c.fill();
  c.strokeStyle = '#c33d2e'; c.lineWidth = 3;
  c.beginPath();
  for (let i = 0; i < 9; i++) {
    const x = 285 + i * 19, y = 400 + Math.sin(i * 1.4) * 42;
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();
  for (let i = 0; i < 9; i++) {
    c.fillStyle = '#33526b'; c.beginPath();
    c.arc(285 + i * 19, 400 + Math.sin(i * 1.4) * 42, 6, 0, 7); c.fill();
  }
  text(c, S.solved.stitch ? 'nine rooms, stitched ✓' : 'one thread missing…', 360, 532, 17, '#f2d8e4', 'center');
  hit(245, 285, 230, 250, 'hoop', 'Embroidery hoop');
  paintTable(c, 120, 545, 300);
  paintDoor(c, 60, 90, 105, 140, '← Apoth.', false, '藥');
  hit(60, 90, 105, 165, 'door:apothecary', 'Back to Apothecary');
  paintDoor(c, 1150, 470, 105, 150, 'Kitchen ↓', !S.solved.stitch, '廚');
  hit(1150, 470, 105, 165, 'door:kitchen', S.solved.stitch ? 'Down to Kitchen' : 'Kitchen door (bronze key)');
  blueprintSpot(c, 'loft', 500, 580);
}

function paintKitchen(c, now) {
  paintLantern(c, 1120, 185, 0.95, true, '廚', now);
  paintWindow(c, 90, 100, 190, 210, now);
  // stove with fire state
  const lit = S.flags.stoveLit;
  c.fillStyle = '#3a332c'; rr(c, 380, 330, 330, 230, 16); c.fill();
  c.fillStyle = '#241f1a'; rr(c, 430, 400, 230, 130, 60); c.fill();
  if (lit) {
    glow(c, 545, 470, 190, 'rgba(255,130,40,0.9)', 0.75);
    for (let i = 0; i < 7; i++) {
      const fx = 470 + i * 26, fh = 52 + Math.sin(now / 120 + i * 2) * 16;
      const fg = c.createLinearGradient(fx, 520, fx, 520 - fh);
      fg.addColorStop(0, '#ff7a26'); fg.addColorStop(1, '#ffd977');
      c.fillStyle = fg;
      c.beginPath(); c.moveTo(fx - 13, 522); c.quadraticCurveTo(fx, 520 - fh, fx + 13, 522); c.fill();
    }
  } else {
    c.fillStyle = '#57504a';
    for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(480 + i * 28, 505, 22, 11, 0, 0, 7); c.fill(); }
    text(c, 'cold ash', 545, 462, 18, '#9a9186', 'center');
  }
  c.fillStyle = '#191410'; c.fillRect(520, 190, 50, 145);
  text(c, '灶 stove', 545, 305, 19, '#ffd9b0', 'center');
  hit(420, 390, 250, 150, 'stove', lit ? 'Stove, roaring' : 'Stove mouth — kindling ready');
  // steamer basket on top
  c.fillStyle = '#b08a4e'; rr(c, 455, 268, 180, 58, 12); c.fill();
  c.strokeStyle = 'rgba(90,60,20,.7)'; c.lineWidth = 3;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(462, 282 + i * 13); c.lineTo(628, 282 + i * 13); c.stroke(); }
  if (S.flags.steaming && !S.solved.steam) {
    c.fillStyle = 'rgba(240,246,255,.75)';
    for (let i = 0; i < 6; i++) {
      const sy = 255 - ((now / 9 + i * 37) % 90);
      c.beginPath(); c.ellipse(490 + i * 22, sy, 15, 10, 0, 0, 7); c.fill();
    }
  }
  text(c, S.solved.steam ? 'wax melted ✓' : 'steamer 蒸籠', 545, 250, 17, '#ffe2a8', 'center');
  hit(450, 260, 190, 72, 'steamer', 'Steamer basket, sealed with wax');
  // bellows
  c.fillStyle = '#7a4a26';
  c.beginPath(); c.moveTo(760, 470); c.lineTo(930, 420); c.lineTo(930, 520); c.closePath(); c.fill();
  c.strokeStyle = '#4a2c12'; c.lineWidth = 4; c.stroke();
  c.fillStyle = '#2a1a0a'; c.fillRect(925, 405, 16, 130); c.fillRect(745, 462, 30, 14);
  text(c, `風箱 bellows ×${S.bellows}`, 845, 552, 17, '#ffd9b0', 'center');
  hit(740, 400, 215, 160, 'bellows', 'Bellows — pump it');
  // water jar
  c.fillStyle = '#33526b';
  c.beginPath(); c.ellipse(210, 480, 78, 82, 0, 0, 7); c.fill();
  c.fillStyle = '#4a7a9c'; c.beginPath(); c.ellipse(210, 415, 52, 15, 0, 0, 7); c.fill();
  text(c, '水', 210, 485, 40, 'rgba(220,240,255,.85)', 'center', '700');
  hit(125, 395, 170, 175, 'waterjar', 'Water jar');
  // five copper pans on a rail, smallest to largest is the tune
  c.fillStyle = '#2a1a0a'; c.fillRect(726, 128, 330, 10);
  const panRadii = [34, 48, 24, 41, 29];
  panRadii.forEach((pr, i) => {
    const px = 762 + i * 66, py = 196, tapped = (S.flags.panSeq || []).includes(i);
    c.strokeStyle = '#6e5226'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(px, 138); c.lineTo(px, py - pr); c.stroke();
    const pg = c.createRadialGradient(px - pr * 0.35, py - pr * 0.35, 3, px, py, pr);
    pg.addColorStop(0, '#f0b98a'); pg.addColorStop(0.55, '#c47a3d'); pg.addColorStop(1, '#7a4416');
    c.fillStyle = pg; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill();
    c.strokeStyle = tapped ? '#ffd977' : 'rgba(60,30,8,.7)'; c.lineWidth = tapped ? 3.5 : 2;
    c.beginPath(); c.arc(px, py, pr - 3, 0, 7); c.stroke();
    c.beginPath(); c.arc(px, py, pr * 0.55, 0, 7); c.stroke();
    hit(px - pr - 6, py - pr - 6, (pr + 6) * 2, (pr + 6) * 2,
      `pan:${i}`, 'Copper pan — ring smallest first');
  });
  text(c, S.solved.pans ? 'five pans in tune ✓' : '鍋 five copper pans', 891, 108, 17, '#ffd9b0', 'center', '700');
  hit(726, 92, 330, 36, 'pans', 'Scratched pan rail');
  // hanging ladles, chili strings
  for (let i = 0; i < 5; i++) {
    c.strokeStyle = '#6e5226'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(980 + i * 34, 300); c.lineTo(980 + i * 34, 400); c.stroke();
    c.fillStyle = '#c33d2e';
    for (let j = 0; j < 4; j++) { c.beginPath(); c.ellipse(980 + i * 34, 322 + j * 22, 6, 11, 0.4, 0, 7); c.fill(); }
  }
  paintDoor(c, 60, 470, 105, 150, '← Loft', false, '繡');
  hit(60, 470, 105, 165, 'door:loft', 'Back to Loft');
  paintDoor(c, 1140, 330, 110, 200, 'Shrine →', !S.solved.steam, '祠');
  hit(1140, 330, 110, 225, 'door:shrine', S.solved.steam ? 'Enter Ancestral Shrine' : 'Shrine door (iron crank latch)');
  blueprintSpot(c, 'kitchen', 1010, 585);
}

function paintShrine(c, now) {
  paintLantern(c, 640, 168, 0.9, true, '祖', now);
  paintLantern(c, 1110, 200, 1.0, true, '德', now);
  // altar + five tablets
  paintTable(c, 340, 470, 600);
  const names = S.flags.tabletOrder || ['Shen Lu', 'Shen Bo', 'Shen Tao', 'Shen An', 'Shen Mei'];
  names.forEach((name, i) => {
    const tx = 400 + i * 112;
    const correct = S.solved.tablets;
    const tg = c.createLinearGradient(tx, 330, tx + 84, 330);
    tg.addColorStop(0, correct ? '#4a3822' : '#382716');
    tg.addColorStop(0.5, correct ? '#6b5133' : '#523a20');
    tg.addColorStop(1, correct ? '#42301c' : '#2e2010');
    c.fillStyle = tg; rr(c, tx, 330, 84, 142, 8); c.fill();
    c.strokeStyle = 'rgba(30,18,6,.5)'; c.lineWidth = 1.4;
    for (let gline = 0; gline < 4; gline++) {
      c.beginPath(); c.moveTo(tx + 12 + gline * 19, 338);
      c.bezierCurveTo(tx + 8 + gline * 19, 380, tx + 17 + gline * 19, 420, tx + 12 + gline * 19, 464);
      c.stroke();
    }
    c.fillStyle = '#2a1a0a'; rr(c, tx - 4, 464, 92, 12, 4); c.fill();
    c.strokeStyle = '#c9a24d'; c.lineWidth = 2.5; rr(c, tx, 330, 84, 142, 8); c.stroke();
    text(c, name.split(' ')[1], tx + 42, 378, 25, '#f2e4c4', 'center', '700');
    text(c, '沈', tx + 42, 420, 21, 'rgba(232,197,132,.8)', 'center', '700');
    hit(tx, 325, 84, 152, `tablet:${i}`, `Tablet: ${name} (click to swap)`);
  });
  text(c, S.solved.tablets ? 'five generations in order ✓' : 'five generations, out of order', 640, 305, 19, '#ffe2a8', 'center');
  // incense burner with smoke
  c.fillStyle = '#6e5226'; c.beginPath(); c.ellipse(640, 500, 58, 26, 0, 0, 7); c.fill();
  for (let layer = 0; layer < 3; layer++) {
    c.strokeStyle = `rgba(235,230,220,${0.16 + layer * 0.2})`;
    c.lineWidth = 9 - layer * 3;
    for (let i = 0; i < 3; i++) {
      const sway = Math.sin(now / 900 + i * 1.7 + layer) * 10;
      c.beginPath(); c.moveTo(615 + i * 25, 492);
      c.bezierCurveTo(598 + i * 25 + sway, 442, 648 + i * 20 - sway, 408,
        624 + i * 25 + sway, 352 - ((now / 30 + i * 20) % 26));
      c.stroke();
    }
  }
  // paired red candles flanking the burner
  for (const cx of [548, 732]) {
    c.fillStyle = '#8a2a24'; rr(c, cx - 9, 452, 18, 44, 4); c.fill();
    const flick = Math.sin(now / 90 + cx) * 2;
    glow(c, cx + flick, 440, 30, 'rgba(255,190,90,0.95)', 0.75);
    c.fillStyle = '#ffd98a';
    c.beginPath(); c.ellipse(cx + flick, 442, 5, 10, 0, 0, 7); c.fill();
  }
  hit(575, 465, 130, 60, 'incense', 'Incense burner');
  paintScroll(c, 90, 300, 86, 240, '伯安祿梅濤', '族譜');
  hit(85, 295, 96, 250, 'genealogy', 'Genealogy scroll');
  // chime bells on a frame, right side
  c.fillStyle = '#2a1a0a'; c.fillRect(965, 300, 250, 16); c.fillRect(975, 300, 14, 250); c.fillRect(1190, 300, 14, 250);
  for (let i = 0; i < 5; i++) {
    const bx = 1005 + i * 46, by = 345 + (i % 2) * 26;
    const bg = c.createLinearGradient(bx - 20, by, bx + 20, by);
    bg.addColorStop(0, '#6e5226'); bg.addColorStop(0.5, '#d9b45b'); bg.addColorStop(1, '#6e5226');
    c.fillStyle = bg;
    c.beginPath(); c.moveTo(bx - 19, by + 52); c.quadraticCurveTo(bx - 16, by - 26, bx, by - 30);
    c.quadraticCurveTo(bx + 16, by - 26, bx + 19, by + 52); c.closePath(); c.fill();
    text(c, String(i + 1), bx, by + 16, 19, '#3a2a08', 'center', '700');
    hit(bx - 23, by - 34, 46, 92, `bell:${i + 1}`, `Ring bell ${i + 1}`);
  }
  text(c, '編鐘 chime bells', 1090, 282, 18, '#ffe2a8', 'center');
  c.fillStyle = '#e9dcbc'; rr(c, 1010, 478, 160, 46, 3); c.fill();
  text(c, '♪ 3·1·4·2·5', 1090, 502, 21, '#2c2114', 'center', '700');
  hit(1005, 472, 170, 58, 'bellchart', 'Wall chart of notes');
  paintDoor(c, 60, 90, 105, 140, '← Kitchen', false, '廚');
  hit(60, 90, 105, 165, 'door:kitchen', 'Back to Kitchen');
  paintDoor(c, 300, 90, 110, 150, 'Cellar ↓', !S.solved.bells, '窖');
  hit(300, 90, 110, 175, 'door:cellar', S.solved.bells ? 'Descend to Wine Cellar' : 'Cellar stair (cellar key)');
  blueprintSpot(c, 'shrine', 500, 585);
}

function paintCellar(c, now) {
  // stone arches
  c.fillStyle = '#1a222c';
  for (const ax of [80, 440, 800]) { rr(c, ax, 90, 300, 420, 140); c.fill(); }
  c.strokeStyle = 'rgba(140,170,200,.25)'; c.lineWidth = 3;
  for (const ax of [80, 440, 800]) { rr(c, ax, 90, 300, 420, 140); c.stroke(); }
  paintLantern(c, 640, 180, 0.9, true, '窖', now);
  // wine jars row: five vintages, chalk years on the clay
  const YEARS = [1966, 1958, 1979, 1962, 1971];
  for (let i = 0; i < 5; i++) {
    const jx = 150 + i * 105;
    const tapped = (S.flags.vintageSeq || []).includes(i);
    c.fillStyle = ['#4a3626', '#54402c', '#42301f'][i % 3];
    c.beginPath(); c.ellipse(jx, 460, 46, 62, 0, 0, 7); c.fill();
    c.strokeStyle = tapped ? '#ffd977' : 'rgba(0,0,0,.4)'; c.lineWidth = tapped ? 3 : 1.5;
    c.beginPath(); c.ellipse(jx, 460, 46, 62, 0, 0, 7); c.stroke();
    c.fillStyle = '#c33d2e'; c.fillRect(jx - 17, 420, 34, 30);
    text(c, '酒', jx, 436, 20, '#ffe9d9', 'center', '700');
    text(c, String(YEARS[i]), jx, 486, 19, tapped ? '#ffd977' : '#e8dcc2', 'center', '700');
    hit(jx - 50, 390, 100, 140, `vintage:${i}`, `Wine jar, ${YEARS[i]} — tap oldest first`);
  }
  text(c, S.solved.vintages ? 'five vintages in order ✓' : '窖藏 five vintages — oldest first',
    360, 368, 18, '#bfe0dc', 'center', '700');
  // pulley gate + barrels
  c.fillStyle = '#2c343e'; rr(c, 760, 240, 200, 300, 8); c.fill();
  c.strokeStyle = '#7a8a9a'; c.lineWidth = 5;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(785 + i * 38, 248); c.lineTo(785 + i * 38, 532); c.stroke(); }
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(766, 300 + i * 66); c.lineTo(954, 300 + i * 66); c.stroke(); }
  text(c, S.solved.pulley ? 'gate raised ✓' : '鐵門 iron gate · 90 jin', 860, 218, 18, '#bfe0dc', 'center');
  c.strokeStyle = '#c9a24d'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(860, 240); c.lineTo(860, 150); c.lineTo(1060, 150); c.lineTo(1060, 300); c.stroke();
  c.fillStyle = '#8a6a25'; c.beginPath(); c.arc(1060, 150, 22, 0, 7); c.fill();
  const loaded = S.flags.barrelLoad || [];
  loaded.forEach((wgt, i) => {
    c.fillStyle = '#5a4026'; rr(c, 1018, 470 - i * 58, 86, 54, 10); c.fill();
    text(c, `${wgt}`, 1061, 498 - i * 58, 20, '#f2e4c4', 'center', '700');
  });
  text(c, `loaded ${loaded.reduce((a, b) => a + b, 0)} / 90 jin`, 1061, 552, 17, '#bfe0dc', 'center');
  hit(755, 235, 210, 310, 'irongate', 'Iron gate and counterweight pan');
  hit(1000, 300, 125, 260, 'barrels', 'Marked barrels: 10, 20, 30, 50 jin');
  // dark river + plank
  const river = c.createLinearGradient(0, 545, 0, 648);
  river.addColorStop(0, '#0e2233'); river.addColorStop(1, '#060d16');
  c.fillStyle = river; c.fillRect(0, 548, W, 100);
  c.strokeStyle = 'rgba(140,200,230,.5)'; c.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const rx = (i * 131 + now * 0.05) % W;
    c.beginPath(); c.moveTo(rx, 575 + (i % 4) * 18); c.lineTo(rx + 46, 575 + (i % 4) * 18); c.stroke();
  }
  if (S.solved.river) {
    c.fillStyle = '#6b4a26'; rr(c, 430, 562, 420, 26, 5); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.5)';
    for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(470 + i * 52, 564); c.lineTo(470 + i * 52, 586); c.stroke(); }
    text(c, 'plank bridge across ✓ — click to cross', 640, 612, 17, '#bfe0dc', 'center');
  } else {
    text(c, '暗河 black water — no way across yet', 640, 600, 18, '#8fb8cc', 'center');
  }
  hit(420, 552, 440, 80, 'river', 'Dark river and plank');
  // crank socket
  c.fillStyle = '#3a444e'; rr(c, 665, 330, 54, 54, 8); c.fill();
  c.fillStyle = '#0c1014'; c.fillRect(683, 348, 18, 18);
  text(c, 'socket', 692, 402, 15, '#bfe0dc', 'center');
  hit(655, 320, 75, 90, 'socket', 'Square crank socket');
  c.fillStyle = '#e9dcbc'; rr(c, 120, 250, 150, 48, 3); c.fill();
  text(c, 'gate = 90 jin', 195, 275, 18, '#2c2114', 'center', '700');
  hit(115, 245, 160, 58, 'gateweight', 'Chalk note');
  paintDoor(c, 60, 90, 105, 140, '← Shrine', false, '祠');
  hit(60, 90, 105, 165, 'door:shrine', 'Back to Shrine');
  blueprintSpot(c, 'cellar', 300, 330);
}

function paintCourtyard(c, now) {
  // night sky, rain, roof tiles
  const sky = c.createLinearGradient(0, 44, 0, 648);
  sky.addColorStop(0, '#0a1424'); sky.addColorStop(0.6, '#12203a'); sky.addColorStop(1, '#1a2436');
  c.fillStyle = sky; c.fillRect(0, 44, W, 604);
  glow(c, 1080, 140, 160, 'rgba(220,232,255,0.85)', 0.9);
  c.fillStyle = '#eef2f9'; c.beginPath(); c.arc(1080, 140, 34, 0, 7); c.fill();
  c.fillStyle = '#101a2c';
  c.beginPath(); c.moveTo(0, 470); c.lineTo(340, 360); c.lineTo(640, 440); c.lineTo(940, 350); c.lineTo(W, 460);
  c.lineTo(W, 648); c.lineTo(0, 648); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(150,180,220,.35)'; c.lineWidth = 2;
  for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(i * 84, 648); c.lineTo(i * 84 + 190, 400); c.stroke(); }
  // nine lanterns in an arc, one per room
  const order = ROOMS.map((r) => r.id);
  order.forEach((roomId, i) => {
    const lx = 150 + i * 122;
    const ly = 300 - Math.sin((i / 8) * Math.PI) * 95;
    const lit = S.litLanterns.includes(roomId);
    paintLantern(c, lx, ly, 0.92, lit, roomMeta(roomId).cn[0], now + i * 300);
    text(c, roomMeta(roomId).name.split(' ')[0], lx, ly + 86, 15, lit ? '#ffe2a8' : '#7a8aa0', 'center');
    hit(lx - 48, ly - 80, 96, 175, `lantern:${roomId}`, `${roomMeta(roomId).name} lantern${lit ? ' (lit)' : ''}`);
  });
  text(c, `九燈 ${S.litLanterns.length} / 9 lit`, 640, 110, 26, '#ffe9b8', 'center', '700');
  c.fillStyle = '#e9dcbc'; rr(c, 520, 470, 240, 46, 3); c.fill();
  text(c, 'beam carving — read it', 640, 494, 17, '#2c2114', 'center');
  hit(515, 465, 250, 56, 'beam', 'Carving on the roof beam');
  if (S.litLanterns.length >= 9) {
    glow(c, 640, 300, 560, 'rgba(255,190,80,0.75)', 0.65);
    text(c, 'ALL NINE BURNING — the gate below is listening', 640, 560, 22, '#ffe9b8', 'center', '700');
  }
  paintDoor(c, 60, 455, 110, 150, '← Cellar', false, '窖');
  hit(60, 455, 110, 170, 'door:cellar', 'Back down to Cellar');
  paintDoor(c, 1110, 455, 110, 150, 'Gate Hall →', false, '廳');
  hit(1110, 455, 110, 170, 'door:hall', 'Down to the Great Gate');
}

function paintWorkshop(c, now) {
  paintLantern(c, 220, 200, 1.0, true, '造', now);
  paintLantern(c, 1060, 200, 1.0, true, '夢', now);
  // gear wall
  for (let i = 0; i < 9; i++) {
    const gx = 420 + (i % 3) * 220, gy = 190 + Math.floor(i / 3) * 150;
    const gr = 44 + (i % 3) * 14;
    const rot = now / (900 + i * 160) * (i % 2 ? -1 : 1);
    c.save(); c.translate(gx, gy); c.rotate(rot);
    c.fillStyle = ['#8a6a25', '#6e7a8a', '#9c6a3a'][i % 3];
    for (let t = 0; t < 8; t++) { c.save(); c.rotate((t / 8) * Math.PI * 2); c.fillRect(-8, -gr - 12, 16, 22); c.restore(); }
    c.beginPath(); c.arc(0, 0, gr, 0, 7); c.fill();
    c.fillStyle = '#17110c'; c.beginPath(); c.arc(0, 0, gr * 0.34, 0, 7); c.fill();
    c.restore();
    const wound = (S.flags.gearSeq || []).includes(i);
    if (wound) glow(c, gx, gy, gr + 26, 'rgba(255,200,90,0.9)', 0.5);
    text(c, ROOMS[i].cn[0], gx, gy + 1, 26, wound ? '#ffd977' : '#e8dcc2', 'center', '700');
    hit(gx - gr - 14, gy - gr - 14, (gr + 14) * 2, (gr + 14) * 2,
      `gear:${i}`, `${ROOMS[i].name} gear — wind in building order`);
  }
  text(c, S.solved.gears ? 'nine gears turning as one ✓' : '齒輪 nine gears — wind them as the house was built',
    640, 108, 18, '#d9c8ff', 'center', '700');
  paintTable(c, 430, 520, 420);
  // the clockwork crane
  if (!S.flags.craneTaken) {
    glow(c, 640, 460, 130, 'rgba(255,220,160,0.9)', 0.8);
    c.strokeStyle = '#d9b45b'; c.lineWidth = 5;
    c.beginPath(); c.ellipse(640, 478, 52, 30, -0.3, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(682, 462); c.quadraticCurveTo(716, 420, 742, 428); c.stroke();
    c.beginPath(); c.moveTo(742, 428); c.lineTo(772, 436); c.stroke();
    c.beginPath(); c.moveTo(618, 502); c.lineTo(612, 532); c.moveTo(652, 504); c.lineTo(656, 532); c.stroke();
    c.fillStyle = '#c33d2e'; c.beginPath(); c.arc(738, 420, 9, 0, 7); c.fill();
    text(c, '鶴 the clockwork crane', 640, 566, 19, '#ffe2a8', 'center', '700');
    hit(672, 398, 150, 120, 'crane', 'Take the clockwork crane');
  }
  paintShelf(c, 60, 300, 230, 240, 3, 11);
  hit(60, 300, 230, 240, 'workbench', 'Workbench of half-built wonders');
  paintScroll(c, 1060, 300, 86, 240, '造物者心', '手記');
  hit(1055, 295, 96, 250, 'workshopnote', 'Grandfather\'s workshop note');
  paintDoor(c, 60, 90, 110, 150, '← Study', false, '書');
  hit(60, 90, 110, 175, 'door:study', 'Back to Study');
}

const PAINTERS = {
  hall: paintHall, study: paintStudy, apothecary: paintApothecary, loft: paintLoft,
  kitchen: paintKitchen, shrine: paintShrine, cellar: paintCellar,
  courtyard: paintCourtyard, workshop: paintWorkshop,
};

// ---- HUD, inventory, title, ending ---------------------------------------
function fmtTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function paintTopBar(c) {
  c.fillStyle = 'rgba(10,8,6,.92)'; c.fillRect(0, 0, W, 44);
  c.fillStyle = '#c9a24d'; c.fillRect(0, 43, W, 1.5);
  const meta = roomMeta(S.room);
  text(c, `🏮 ${meta.name} ${meta.cn}`, 18, 23, 19, '#f2e4c4', 'left', '700');
  text(c, `puzzles ${solvedCount()}/20 · keepsakes ${S.keepsakes.length}/12 · blueprints ${S.blueprints}/4`,
    330, 23, 16, '#cbbd9c');
  text(c, `⏳ ${fmtTime(elapsedMs())}`, 758, 23, 17, '#e8dcc2', 'center');
  const buttons = [['map', '🗺 Map', 58], ['clues', '📓 Clues', 64], ['ledger', '📒 Ledger', 72],
    ['hint', '💡 Hint', 58], ['medals', '🏅 Medals', 72],
    ['sound', S.muted ? '🔇' : '🔊', 38], ['save', '💾', 38]];
  let bx = 812;
  buttons.forEach(([id, label, bw]) => {
    const x = bx; bx += bw + 6;
    c.fillStyle = 'rgba(60,44,22,.9)'; rr(c, x, 7, bw, 30, 7); c.fill();
    c.strokeStyle = 'rgba(201,162,77,.7)'; c.lineWidth = 1.4; rr(c, x, 7, bw, 30, 7); c.stroke();
    text(c, label, x + bw / 2, 23, 13.5, '#f2e4c4', 'center');
    hit(x, 5, bw, 34, `ui:${id}`, label, 'ui');
  });
}

function paintInventory(c) {
  c.fillStyle = 'rgba(10,8,6,.94)'; c.fillRect(0, 648, W, 72);
  c.fillStyle = '#c9a24d'; c.fillRect(0, 648, W, 1.5);
  text(c, '🎒', 30, 685, 24, '#f2e4c4', 'center');
  if (S.inv.length === 0) text(c, 'empty hands — click the room to search it', 70, 685, 16, '#8a7c62');
  const slotW = Math.min(96, Math.floor(1010 / Math.max(1, S.inv.length)) - 8);
  S.inv.forEach((item, i) => {
    const x = 66 + i * (slotW + 8);
    const sel = S.selected === item;
    c.fillStyle = sel ? '#6b4d1c' : '#2c2114'; rr(c, x, 657, slotW, 54, 9); c.fill();
    c.strokeStyle = sel ? '#ffd977' : 'rgba(201,162,77,.55)'; c.lineWidth = sel ? 3 : 1.6;
    rr(c, x, 657, slotW, 54, 9); c.stroke();
    text(c, ITEMS[item].icon, x + slotW / 2, 676, 24, '#ffe2a8', 'center', '700');
    text(c, ITEMS[item].name, x + slotW / 2, 700, slotW < 80 ? 9.5 : 11.5, '#e8dcc2', 'center');
    hit(x, 655, slotW, 58, `inv:${item}`, ITEMS[item].name, 'inv');
  });
  if (S.selected) {
    text(c, `using: ${ITEMS[S.selected].name} — click a target, or another item to combine`,
      1262, 685, 15, '#ffd977', 'right');
  }
}

function paintMessage(c, now) {
  if (!S.message || now > S.messageUntil) return;
  c.font = '600 19px Georgia,serif';
  const w = Math.min(1120, c.measureText(S.message).width + 56);
  c.fillStyle = 'rgba(12,9,6,.88)'; rr(c, (W - w) / 2, 596, w, 42, 21); c.fill();
  c.strokeStyle = 'rgba(201,162,77,.8)'; c.lineWidth = 1.6; rr(c, (W - w) / 2, 596, w, 42, 21); c.stroke();
  text(c, S.message, W / 2, 618, 19, '#f6ead0', 'center');
}

function paintHover(c) {
  const h = S.hover;
  if (!h || S.modal) return;
  c.strokeStyle = 'rgba(255,217,119,.85)'; c.lineWidth = 2.5;
  c.setLineDash([7, 5]); rr(c, h.x, h.y, h.w, h.h, 9); c.stroke(); c.setLineDash([]);
  c.font = '600 16px Georgia,serif';
  const w = c.measureText(h.label).width + 30;
  const lx = Math.max(8, Math.min(W - w - 8, h.x + h.w / 2 - w / 2));
  const ly = Math.max(52, h.y - 40);
  c.fillStyle = 'rgba(12,9,6,.9)'; rr(c, lx, ly, w, 32, 8); c.fill();
  text(c, h.label, lx + w / 2, ly + 17, 16, '#ffe9b8', 'center');
}

function paintRainOverlay(c, now) {
  c.strokeStyle = 'rgba(170,200,235,.28)'; c.lineWidth = 1.3;
  for (const drop of rainSeed) {
    const y = (drop.y + now * drop.v / 16) % H;
    c.beginPath(); c.moveTo(drop.x, y); c.lineTo(drop.x - 4, y + 15); c.stroke();
  }
  // dust motes drifting in the lantern light
  c.fillStyle = 'rgba(255,226,168,.5)';
  for (let i = 0; i < 46; i++) {
    const dx = (i * 173 + Math.sin(now / 1600 + i) * 26 + W) % W;
    const dy = 90 + ((i * 97 + now * 0.012) % 520);
    c.globalAlpha = 0.10 + (i % 5) * 0.05;
    c.beginPath(); c.arc(dx, dy, 1.6, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  // foreground door-frame pillars: the camera stands in the doorway
  for (const side of [0, 1]) {
    const fx = side ? W - 34 : 0;
    const fg2 = c.createLinearGradient(fx, 0, fx + 34, 0);
    if (side) { fg2.addColorStop(0, 'rgba(8,5,3,0)'); fg2.addColorStop(1, 'rgba(8,5,3,.92)'); }
    else { fg2.addColorStop(0, 'rgba(8,5,3,.92)'); fg2.addColorStop(1, 'rgba(8,5,3,0)'); }
    c.fillStyle = fg2; c.fillRect(fx, 44, 34, 604);
    c.fillStyle = 'rgba(255,190,100,.20)';
    c.fillRect(side ? W - 36 : 34, 44, 2, 604);
  }
  const vig = c.createRadialGradient(640, 360, 330, 640, 360, 820);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, `rgba(2,3,8,${0.62 - lanternGlow() * 0.22})`);
  c.fillStyle = vig; c.fillRect(0, 0, W, H);
}

function paintTitle(c, now, hasSave) {
  S.room = 'hall';
  paintShell(c, roomMeta('hall'), now);
  paintHall(c, now);
  hits.length = 0;
  c.fillStyle = 'rgba(5,6,12,.58)'; c.fillRect(0, 0, W, H);
  paintLantern(c, 300, 250, 1.5, true, '九', now);
  paintLantern(c, 980, 250, 1.5, true, '燈', now + 400);
  text(c, 'NINE LANTERNS', 640, 205, 84, '#ffe9b8', 'center', '700');
  text(c, '九 燈 · an escape in the rain', 640, 268, 30, '#e8c584', 'center');
  text(c, '9 rooms · 20 puzzles · 12 keepsakes · 12 medals · 3 endings', 640, 322, 24, '#f2e4c4', 'center');
  text(c, 'Grandfather\'s house has locked you in. Relight it before the last lantern drowns.', 640, 360, 20, '#cbbd9c', 'center');
  const opts = hasSave
    ? [['continue', '▶  Continue the night'], ['new', '☔  Start a new night']]
    : [['new', '☔  Enter the house']];
  opts.forEach(([id, label], i) => {
    const y = 430 + i * 74;
    c.fillStyle = 'rgba(70,48,18,.94)'; rr(c, 470, y, 340, 58, 14); c.fill();
    c.strokeStyle = '#ffd977'; c.lineWidth = 2.4; rr(c, 470, y, 340, 58, 14); c.stroke();
    text(c, label, 640, y + 30, 24, '#ffe9b8', 'center', '700');
    hit(470, y, 340, 58, `title:${id}`, label, 'ui');
  });
  text(c, 'Mouse to search · click an item, then its target · M map · C clues · L ledger · H hint · 1–9 select',
    640, 640, 17, '#a99a7c', 'center');
  paintRainOverlay(c, now);
}

function paintEnding(c, now, score, rank, medals) {
  paintShell(c, roomMeta('courtyard'), now);
  paintCourtyard(c, now);
  hits.length = 0;
  c.fillStyle = 'rgba(5,6,12,.66)'; c.fillRect(0, 0, W, H);
  const titles = {
    gate: ['OUT INTO THE RAIN', 'You slip through the great gate as the last lantern gutters. Free — but the house stays dark.'],
    crane: ['THE CRANE BOWS', 'Gate key in one hand, grandfather\'s clockwork crane in the other. It bows to the rain. So do you.'],
    nine: ['NINE LIGHTS BURNING', 'Every lantern lit, hall to workshop. The gate opens itself. Somewhere, grandfather is laughing.'],
  };
  const [title, body] = titles[S.ending] || titles.gate;
  text(c, title, 640, 150, 58, '#ffe9b8', 'center', '700');
  text(c, body, 640, 212, 20, '#e8dcc2', 'center');
  const lines = [
    `Puzzles solved  ${solvedCount()} / 20`,
    `Keepsakes  ${S.keepsakes.length} / 12      Clues read  ${S.clues.length}`,
    `Lanterns lit  ${S.litLanterns.length} / 9      Hints taken  ${S.hintsTaken}`,
    `Time  ${fmtTime(elapsedMs())}      Score  ${score}`,
    `Rank: ${rank}`,
  ];
  lines.forEach((line, i) => text(c, line, 640, 282 + i * 42, 23, '#f2e4c4', 'center'));
  const earned = Object.entries(medals).filter(([, v]) => v).map(([k]) => k);
  text(c, `🏅 medals earned: ${earned.length} / 12`, 640, 512, 21, '#ffd977', 'center', '700');
  c.fillStyle = 'rgba(70,48,18,.94)'; rr(c, 490, 556, 300, 56, 14); c.fill();
  c.strokeStyle = '#ffd977'; c.lineWidth = 2.4; rr(c, 490, 556, 300, 56, 14); c.stroke();
  text(c, '☔  Play another night', 640, 585, 23, '#ffe9b8', 'center', '700');
  hit(490, 556, 300, 56, 'title:new', 'Play again', 'ui');
  paintRainOverlay(c, now);
}

export function draw(c, now, extras) {
  hits.length = 0;
  if (S.screen === 'title') { paintTitle(c, now, extras.hasSave); return; }
  if (S.screen === 'ending') { paintEnding(c, now, extras.score, extras.rank, extras.medals); return; }
  const meta = roomMeta(S.room);
  paintShell(c, meta, now);
  PAINTERS[S.room](c, now);
  paintKeepsakes(c, S.room, now);
  if (S.room !== 'courtyard') paintRainOverlay(c, now);
  else paintRainOverlay(c, now);
  paintTopBar(c);
  paintInventory(c);
  paintHover(c);
  if (!extras.shotMode) paintMessage(c, now);
  if (S.modal) drawModal(c, hit, { rr, text, glow });
}

export { PUZZLES };
