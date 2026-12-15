// Procedural night-market painting. One scene model, drawn twice: the
// left panel as-is, the right panel with its mutations applied.

import { PANEL_W, PANEL_H, itemView } from "./levels.js";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

function patternOverlay(ctx, x, y, rx, ry, pattern, ink) {
  if (pattern === 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.55;
  if (pattern === 1) {
    ctx.lineWidth = 4;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - rx, y + i * ry * 0.34);
      ctx.lineTo(x + rx, y + i * ry * 0.34);
      ctx.stroke();
    }
  } else {
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      ctx.beginPath();
      ctx.arc(x + i * rx * 0.42, y + j * ry * 0.42, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawLantern(ctx, it, time) {
  const sway = Math.sin(time * 0.0011 + it.phase) * 3;
  const x = it.x + sway, y = it.y, s = it.s;
  glow(ctx, x, y, 58 * s, "#ffb84d", 0.5);
  ctx.strokeStyle = "rgba(20,16,40,.8)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(it.x, y - 64 * s); ctx.lineTo(x, y - 26 * s); ctx.stroke();
  const body = ctx.createRadialGradient(x - 8 * s, y - 10 * s, 4, x, y, 34 * s);
  body.addColorStop(0, "#fff3d6");
  body.addColorStop(0.45, it.color);
  body.addColorStop(1, shade(it.color, -45));
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(x, y, 27 * s, 31 * s, 0, 0, Math.PI * 2); ctx.fill();
  patternOverlay(ctx, x, y, 27 * s, 31 * s, it.pattern, "rgba(255,244,214,.9)");
  ctx.strokeStyle = "rgba(90,30,20,.45)";
  ctx.lineWidth = 1.6;
  for (const k of [-0.62, -0.3, 0, 0.3, 0.62]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(2, 27 * s * Math.cos(k * 1.35)), 31 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#8a5a1d";
  ctx.fillRect(x - 11 * s, y - 35 * s, 22 * s, 7 * s);
  ctx.fillRect(x - 11 * s, y + 28 * s, 22 * s, 7 * s);
  ctx.strokeStyle = "#e8b93c";
  ctx.lineWidth = 2.4;
  for (const k of [-7, 0, 7]) {
    ctx.beginPath();
    ctx.moveTo(x + k * s, y + 35 * s);
    ctx.lineTo(x + k * s + sway * 0.4, y + 52 * s);
    ctx.stroke();
  }
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const cl = (v) => Math.max(0, Math.min(255, v + amt));
  const r = cl(n >> 16), g = cl((n >> 8) & 255), b = cl(n & 255);
  return `rgb(${r},${g},${b})`;
}

function drawBulb(ctx, it, time) {
  const flicker = 0.85 + 0.15 * Math.sin(time * 0.004 + it.phase * 3);
  glow(ctx, it.x, it.y, 30 * it.s, it.color, 0.55 * flicker);
  ctx.fillStyle = it.color;
  ctx.beginPath(); ctx.arc(it.x, it.y, 8.5 * it.s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.9)";
  ctx.beginPath(); ctx.arc(it.x - 2.5 * it.s, it.y - 2.5 * it.s, 3 * it.s, 0, Math.PI * 2); ctx.fill();
  patternOverlay(ctx, it.x, it.y, 8.5 * it.s, 8.5 * it.s, it.pattern, "rgba(40,20,60,.8)");
  ctx.fillStyle = "#3a2c18";
  ctx.fillRect(it.x - 3 * it.s, it.y - 13 * it.s, 6 * it.s, 5 * it.s);
}

function drawBanner(ctx, it) {
  const { x, y, s } = it;
  ctx.fillStyle = shade(it.color, -25);
  ctx.fillRect(x - 20 * s, y - 52 * s, 40 * s, 104 * s);
  ctx.fillStyle = it.color;
  ctx.fillRect(x - 17 * s, y - 49 * s, 34 * s, 98 * s);
  patternOverlay(ctx, x, y, 17 * s, 49 * s, it.pattern, "rgba(255,240,200,.85)");
  ctx.fillStyle = "#f6ead2";
  const glyphs = ["✦", "●", "▲"];
  ctx.font = `bold ${30 * s}px Georgia, serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(glyphs[it.pattern], x, y - 22 * s);
  ctx.fillText(glyphs[(it.pattern + 1) % 3], x, y + 20 * s);
  ctx.fillStyle = "#8a5a1d";
  ctx.fillRect(x - 24 * s, y - 57 * s, 48 * s, 6 * s);
}

function drawSign(ctx, it) {
  const { x, y, s } = it;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(it.phase) * 0.05);
  ctx.fillStyle = "#5a3d22";
  roundRect(ctx, -34 * s, -26 * s, 68 * s, 52 * s, 7 * s); ctx.fill();
  ctx.fillStyle = it.color;
  roundRect(ctx, -30 * s, -22 * s, 60 * s, 44 * s, 6 * s); ctx.fill();
  patternOverlay(ctx, 0, 0, 30 * s, 22 * s, it.pattern, "rgba(246,234,210,.8)");
  ctx.fillStyle = "#f6ead2";
  ctx.font = `bold ${24 * s}px Georgia, serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(["茶", "麺", "灯"][it.pattern], 0, 1);
  ctx.restore();
}

function drawJar(ctx, it) {
  const { x, y, s } = it;
  const g = ctx.createLinearGradient(x - 20 * s, y, x + 20 * s, y);
  g.addColorStop(0, shade(it.color, -40)); g.addColorStop(0.5, it.color);
  g.addColorStop(1, shade(it.color, -55));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, y - 26 * s);
  ctx.bezierCurveTo(x - 26 * s, y - 8 * s, x - 24 * s, y + 24 * s, x - 12 * s, y + 30 * s);
  ctx.lineTo(x + 12 * s, y + 30 * s);
  ctx.bezierCurveTo(x + 24 * s, y + 24 * s, x + 26 * s, y - 8 * s, x + 13 * s, y - 26 * s);
  ctx.closePath(); ctx.fill();
  patternOverlay(ctx, x, y + 2 * s, 22 * s, 27 * s, it.pattern, "rgba(255,244,214,.85)");
  ctx.fillStyle = "#6b4423";
  ctx.fillRect(x - 14 * s, y - 33 * s, 28 * s, 8 * s);
  ctx.fillStyle = "rgba(255,255,255,.35)";
  ctx.beginPath(); ctx.ellipse(x - 10 * s, y - 4 * s, 4 * s, 14 * s, 0.2, 0, Math.PI * 2); ctx.fill();
}

function drawFruit(ctx, it) {
  const { x, y, s } = it;
  ctx.fillStyle = "#7a4b26";
  ctx.beginPath();
  ctx.moveTo(x - 34 * s, y + 8 * s); ctx.lineTo(x + 34 * s, y + 8 * s);
  ctx.lineTo(x + 26 * s, y + 30 * s); ctx.lineTo(x - 26 * s, y + 30 * s);
  ctx.closePath(); ctx.fill();
  const spots = [[-20, 0], [0, -4], [20, 0], [-10, -16], [11, -16], [0, -27]];
  for (const [dx, dy] of spots) {
    const g = ctx.createRadialGradient(x + dx * s - 4, y + dy * s - 4, 2, x + dx * s, y + dy * s, 14 * s);
    g.addColorStop(0, "#fff0e0"); g.addColorStop(0.4, it.color); g.addColorStop(1, shade(it.color, -50));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, 12.5 * s, 0, Math.PI * 2); ctx.fill();
  }
  patternOverlay(ctx, x, y - 12 * s, 30 * s, 24 * s, it.pattern, "rgba(255,255,255,.75)");
  ctx.strokeStyle = "#4a7c3a"; ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.moveTo(x, y - 38 * s); ctx.quadraticCurveTo(x + 8 * s, y - 48 * s, x + 16 * s, y - 44 * s); ctx.stroke();
}

function drawCrate(ctx, it) {
  const { x, y, s } = it;
  ctx.fillStyle = it.color;
  ctx.fillRect(x - 36 * s, y - 26 * s, 72 * s, 52 * s);
  ctx.strokeStyle = shade(it.color, -55); ctx.lineWidth = 4 * s;
  ctx.strokeRect(x - 36 * s, y - 26 * s, 72 * s, 52 * s);
  ctx.beginPath();
  ctx.moveTo(x - 36 * s, y - 8 * s); ctx.lineTo(x + 36 * s, y - 8 * s);
  ctx.moveTo(x - 36 * s, y + 10 * s); ctx.lineTo(x + 36 * s, y + 10 * s);
  ctx.moveTo(x - 36 * s, y - 26 * s); ctx.lineTo(x + 36 * s, y + 26 * s);
  ctx.stroke();
  patternOverlay(ctx, x, y, 36 * s, 26 * s, it.pattern, "rgba(255,240,200,.7)");
}

function drawStool(ctx, it) {
  const { x, y, s } = it;
  ctx.fillStyle = it.color;
  roundRect(ctx, x - 26 * s, y - 22 * s, 52 * s, 13 * s, 6 * s); ctx.fill();
  patternOverlay(ctx, x, y - 15 * s, 26 * s, 7 * s, it.pattern, "rgba(255,255,255,.8)");
  ctx.strokeStyle = shade(it.color, -60); ctx.lineWidth = 6 * s; ctx.lineCap = "round";
  for (const dx of [-18, 18]) {
    ctx.beginPath(); ctx.moveTo(x + dx * s, y - 10 * s); ctx.lineTo(x + dx * 1.25 * s, y + 28 * s); ctx.stroke();
  }
}

function drawTeapot(ctx, it) {
  const { x, y, s } = it;
  const g = ctx.createRadialGradient(x - 8 * s, y - 8 * s, 3, x, y, 30 * s);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, it.color); g.addColorStop(1, shade(it.color, -55));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y + 4 * s, 26 * s, 21 * s, 0, 0, Math.PI * 2); ctx.fill();
  patternOverlay(ctx, x, y + 4 * s, 26 * s, 21 * s, it.pattern, "rgba(255,244,214,.85)");
  ctx.beginPath();
  ctx.moveTo(x + 20 * s, y - 4 * s); ctx.lineTo(x + 40 * s, y - 16 * s); ctx.lineTo(x + 24 * s, y + 8 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = shade(it.color, -40); ctx.lineWidth = 5 * s;
  ctx.beginPath(); ctx.arc(x - 28 * s, y, 12 * s, Math.PI * 0.6, Math.PI * 1.55); ctx.stroke();
  ctx.fillStyle = shade(it.color, -35);
  ctx.beginPath(); ctx.ellipse(x, y - 17 * s, 12 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - 24 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
}

function drawDrum(ctx, it) {
  const { x, y, s } = it;
  ctx.fillStyle = it.color;
  roundRect(ctx, x - 30 * s, y - 20 * s, 60 * s, 44 * s, 9 * s); ctx.fill();
  patternOverlay(ctx, x, y + 2 * s, 30 * s, 22 * s, it.pattern, "rgba(246,234,210,.85)");
  ctx.fillStyle = "#f0e2c4";
  ctx.beginPath(); ctx.ellipse(x, y - 20 * s, 30 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8a5a1d"; ctx.lineWidth = 3.4 * s; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x + 14 * s, y - 24 * s); ctx.lineTo(x + 40 * s, y - 46 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 8 * s, y - 26 * s); ctx.lineTo(x - 30 * s, y - 48 * s); ctx.stroke();
}

function drawUmbrella(ctx, it) {
  const { x, y, s } = it;
  ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = 4 * s;
  ctx.beginPath(); ctx.moveTo(x, y - 34 * s); ctx.lineTo(x, y + 44 * s); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? shade(it.color, -35) : it.color;
    ctx.beginPath();
    ctx.moveTo(x, y - 44 * s);
    const a0 = Math.PI + (i * Math.PI) / 6, a1 = Math.PI + ((i + 1) * Math.PI) / 6;
    ctx.arc(x, y - 6 * s, 46 * s, a0, a1);
    ctx.closePath(); ctx.fill();
  }
  patternOverlay(ctx, x, y - 28 * s, 44 * s, 20 * s, it.pattern, "rgba(255,255,255,.7)");
}

function drawKite(ctx, it, time) {
  const bob = Math.sin(time * 0.0016 + it.phase) * 5;
  const { x, s } = it, y = it.y + bob;
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(time * 0.001 + it.phase) * 0.12);
  ctx.fillStyle = it.color;
  ctx.beginPath();
  ctx.moveTo(0, -30 * s); ctx.lineTo(24 * s, 0); ctx.lineTo(0, 38 * s); ctx.lineTo(-24 * s, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(it.color, -45);
  ctx.beginPath();
  ctx.moveTo(0, -30 * s); ctx.lineTo(24 * s, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  patternOverlay(ctx, 0, 2 * s, 20 * s, 30 * s, it.pattern, "rgba(255,255,255,.8)");
  ctx.strokeStyle = "rgba(246,234,210,.85)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 38 * s);
  ctx.quadraticCurveTo(14 * s, 58 * s, -4 * s, 76 * s); ctx.stroke();
  ctx.restore();
}

function drawCat(ctx, it) {
  const { x, y, s } = it;
  ctx.fillStyle = it.color;
  ctx.beginPath(); ctx.ellipse(x, y + 8 * s, 24 * s, 17 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x - 18 * s, y - 10 * s, 14 * s, 0, Math.PI * 2); ctx.fill();
  for (const dx of [-28, -9]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * s, y - 18 * s); ctx.lineTo(x + (dx + 4) * s, y - 32 * s);
    ctx.lineTo(x + (dx + 10) * s, y - 17 * s); ctx.closePath(); ctx.fill();
  }
  patternOverlay(ctx, x, y + 6 * s, 23 * s, 16 * s, it.pattern, "rgba(255,190,90,.85)");
  ctx.strokeStyle = it.color; ctx.lineWidth = 7 * s; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + 22 * s, y + 14 * s);
  ctx.quadraticCurveTo(x + 44 * s, y + 6 * s, x + 38 * s, y - 18 * s);
  ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(x - 23 * s, y - 11 * s, 2.4 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x - 13 * s, y - 11 * s, 2.4 * s, 0, Math.PI * 2); ctx.fill();
}

function drawMoon(ctx, it) {
  glow(ctx, it.x, it.y, 74 * it.s, "#f6ead2", 0.4);
  ctx.fillStyle = it.color;
  ctx.beginPath(); ctx.arc(it.x, it.y, 30 * it.s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(190,160,110,.5)";
  const craters = it.pattern === 0 ? [[-9, -6, 6], [10, 8, 4.5], [4, -14, 3.5]]
    : it.pattern === 1 ? [[8, -10, 6], [-12, 10, 4.5], [-2, 2, 3.5]]
    : [[0, 12, 6], [13, -4, 4], [-14, -12, 3.5]];
  for (const [dx, dy, r] of craters) {
    ctx.beginPath(); ctx.arc(it.x + dx * it.s, it.y + dy * it.s, r * it.s, 0, Math.PI * 2); ctx.fill();
  }
}

const DRAWERS = { lantern: drawLantern, bulb: drawBulb, banner: drawBanner, sign: drawSign,
  jar: drawJar, fruit: drawFruit, crate: drawCrate, stool: drawStool, teapot: drawTeapot,
  drum: drawDrum, umbrella: drawUmbrella, kite: drawKite, cat: drawCat, moon: drawMoon };

function drawBackdrop(ctx, level, time) {
  const { def, stars, windows } = level;
  const sky = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  sky.addColorStop(0, def.sky[0]); sky.addColorStop(0.55, def.sky[1]); sky.addColorStop(1, def.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  for (const st of stars) {
    ctx.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin(time * 0.001 + st.tw));
    ctx.fillStyle = "#fdf6e3";
    ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Rooftop silhouettes with lit windows.
  ctx.fillStyle = "#171233";
  ctx.beginPath();
  ctx.moveTo(0, 208);
  const roofs = [[0, 150], [86, 118], [150, 150], [238, 104], [318, 146], [404, 112], [478, 148], [552, 120], [600, 152]];
  for (const [x, y] of roofs) { ctx.lineTo(x, y); ctx.lineTo(x + 34, y + 16); }
  ctx.lineTo(600, 214); ctx.lineTo(0, 214); ctx.closePath(); ctx.fill();
  for (const w of windows) {
    ctx.fillStyle = w.lit ? (w.warm > 0.5 ? "#ffd98a" : "#ffb84d") : "#241b4a";
    ctx.fillRect(w.x, w.y, 11, 14);
  }

  // String-light wires the bulbs hang from.
  ctx.strokeStyle = "rgba(15,10,35,.75)"; ctx.lineWidth = 2;
  for (const sag of [196, 238]) {
    ctx.beginPath();
    ctx.moveTo(-6, sag - 26);
    ctx.quadraticCurveTo(PANEL_W / 2, sag + 30, PANEL_W + 6, sag - 26);
    ctx.stroke();
  }

  // Market stalls: striped awnings, posts, counter, warm interior.
  for (let i = 0; i < 3; i++) {
    const x = 14 + i * 198, w = 186;
    const warm = ctx.createLinearGradient(0, 330, 0, 470);
    warm.addColorStop(0, "rgba(255,176,84,.34)"); warm.addColorStop(1, "rgba(120,50,40,.12)");
    ctx.fillStyle = warm;
    ctx.fillRect(x + 6, 336, w - 12, 132);
    for (let sIdx = 0; sIdx < 8; sIdx++) {
      ctx.fillStyle = def.awning[sIdx % 2];
      ctx.beginPath();
      ctx.moveTo(x + sIdx * (w / 8), 306);
      ctx.lineTo(x + (sIdx + 1) * (w / 8), 306);
      ctx.lineTo(x + (sIdx + 1) * (w / 8) + 7, 344);
      ctx.lineTo(x + sIdx * (w / 8) - 7, 344);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#4a2f1c";
    ctx.fillRect(x + 4, 330, 8, 150);
    ctx.fillRect(x + w - 12, 330, 8, 150);
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(x - 2, 438, w + 4, 16);
    ctx.fillStyle = "#54341c";
    ctx.fillRect(x + 2, 454, w - 4, 26);
  }

  // Cobblestone street with lantern reflections.
  const ground = ctx.createLinearGradient(0, 480, 0, PANEL_H);
  ground.addColorStop(0, "#2c2150"); ground.addColorStop(1, "#191233");
  ctx.fillStyle = ground;
  ctx.fillRect(0, 480, PANEL_W, PANEL_H - 480);
  ctx.strokeStyle = "rgba(160,140,220,.16)"; ctx.lineWidth = 2;
  for (let r = 0; r < 4; r++) {
    ctx.beginPath(); ctx.moveTo(0, 502 + r * 27); ctx.lineTo(PANEL_W, 502 + r * 27); ctx.stroke();
    for (let c = 0; c < 9; c++) {
      ctx.beginPath();
      ctx.moveTo(c * 72 + (r % 2) * 34, 502 + r * 27);
      ctx.lineTo(c * 72 + (r % 2) * 34 - 8, 529 + r * 27);
      ctx.stroke();
    }
  }
  for (const x of [90, 250, 410, 540]) glow(ctx, x, 548, 66, def.glow, 0.16);
}

export function drawPanel(ctx, level, side, ox, oy, time) {
  ctx.save();
  ctx.translate(ox, oy);
  roundRect(ctx, 0, 0, PANEL_W, PANEL_H, 16);
  ctx.clip();
  drawBackdrop(ctx, level, time);
  const views = level.items
    .map((item) => itemView(level, item, side))
    .filter(Boolean)
    .sort((a, b) => a.y - b.y);
  for (const view of views) DRAWERS[view.kind](ctx, view, time);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = "rgba(246,234,210,.5)";
  ctx.lineWidth = 3;
  roundRect(ctx, ox, oy, PANEL_W, PANEL_H, 16);
  ctx.stroke();
  ctx.restore();
}
