// Frame rendering: HUD bar, twin panels, find markers on both pictures,
// hint pulse, wrong-click feedback, and the start / results overlays.

import { drawPanel } from "./scene.js";
import { LEVELS } from "./levels.js";

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const PANEL_Y = 106;
export const PANEL_X = [26, 654];
export const BUTTONS = {
  hint: { x: 1052, y: 18, w: 128, h: 52 },
  mute: { x: 1192, y: 18, w: 56, h: 52 },
  restart: { x: 982, y: 18, w: 58, h: 52 },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = "left", weight = "bold") {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

function drawHud(ctx, game, now) {
  const g = ctx.createLinearGradient(0, 0, 0, 94);
  g.addColorStop(0, "#1d2450"); g.addColorStop(1, "#141a3d");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, 94);
  ctx.fillStyle = "#ffb84d";
  ctx.fillRect(0, 94, VIEW_W, 3);

  text(ctx, "🏮 TWIN LANTERNS", 26, 34, 30, "#f6ead2");
  const def = LEVELS[game.levelIndex];
  text(ctx, `Level ${game.levelIndex + 1} · ${def.name}`, 28, 68, 19, "#aeb8e8", "left", "600");

  // Remaining counter: the number the whole hunt is about, big and central.
  const left = game.remaining();
  const pulse = 1 + 0.04 * Math.sin(now * 0.006);
  ctx.save();
  ctx.translate(640, 44);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = left === 0 ? "#1f8a70" : "#c8433c";
  rr(ctx, -104, -34, 208, 68, 34); ctx.fill();
  ctx.strokeStyle = "#f6ead2"; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, left === 0 ? "ALL FOUND!" : `${left} LEFT`, 0, 2, 36, "#ffffff", "center");
  ctx.restore();

  // Timer with a draining bar that reddens under pressure.
  const frac = Math.max(0, game.timeLeft / def.seconds);
  text(ctx, `⏱ ${Math.ceil(game.timeLeft)}s`, 372, 30, 27,
    game.timeLeft <= 10 && game.mode === "playing" ? "#ff7b72" : "#f6ead2", "center");
  ctx.fillStyle = "rgba(255,255,255,.16)";
  rr(ctx, 296, 52, 152, 13, 6); ctx.fill();
  ctx.fillStyle = frac > 0.35 ? "#06d6a0" : frac > 0.15 ? "#ffb84d" : "#ef476f";
  if (frac > 0) { rr(ctx, 296, 52, Math.max(13, 152 * frac), 13, 6); ctx.fill(); }

  text(ctx, `SCORE ${game.score}`, 838, 30, 27, "#ffd166", "center");
  if (game.combo >= 2) {
    text(ctx, `🔥 COMBO ×${game.combo}`, 838, 66, 21, "#ff9f6e", "center");
  } else {
    text(ctx, `${game.foundCount()} / ${game.level.differences.length} found`, 838, 66, 19, "#aeb8e8", "center", "600");
  }

  const hintReady = now >= game.hintReadyAt;
  const hb = BUTTONS.hint;
  ctx.fillStyle = hintReady ? "#e07a2f" : "#4a4470";
  rr(ctx, hb.x, hb.y, hb.w, hb.h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(246,234,210,.7)"; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, hintReady ? "💡 HINT" : `💡 ${Math.ceil((game.hintReadyAt - now) / 1000)}s`,
    hb.x + hb.w / 2, hb.y + hb.h / 2 + 1, 22, "#ffffff", "center");
  for (const [key, label] of [["restart", "↻"], ["mute", game.sound.muted ? "🔇" : "🔊"]]) {
    const b = BUTTONS[key];
    ctx.fillStyle = "#2b3268";
    rr(ctx, b.x, b.y, b.w, b.h, 14); ctx.fill();
    ctx.strokeStyle = "rgba(246,234,210,.45)"; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, 24, "#f6ead2", "center");
  }
}

function drawMarker(ctx, x, y, age, now) {
  const pop = age < 320 ? 0.6 + 0.55 * (age / 320) : 1.15 - 0.15 * Math.min(1, (age - 320) / 220);
  const r = 34 * pop;
  ctx.save();
  ctx.strokeStyle = "#06d6a0"; ctx.lineWidth = 6;
  ctx.shadowColor = "rgba(6,214,160,.9)"; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#eafff6"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x, y, r - 5, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  // Sparkles orbiting the ring.
  ctx.fillStyle = "#ffe8a3";
  for (let i = 0; i < 5; i++) {
    const a = now * 0.004 + (i * Math.PI * 2) / 5;
    const sx = x + Math.cos(a) * (r + 9), sy = y + Math.sin(a) * (r + 9);
    ctx.beginPath();
    ctx.moveTo(sx, sy - 6); ctx.lineTo(sx + 2, sy - 2); ctx.lineTo(sx + 6, sy);
    ctx.lineTo(sx + 2, sy + 2); ctx.lineTo(sx, sy + 6); ctx.lineTo(sx - 2, sy + 2);
    ctx.lineTo(sx - 6, sy); ctx.lineTo(sx - 2, sy - 2);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 11, y + 1); ctx.lineTo(x - 3, y + 10); ctx.lineTo(x + 13, y - 11);
  ctx.stroke();
  ctx.restore();
}

function drawPanelsAndMarks(ctx, game, now) {
  const shake = now < game.shakeUntil ? Math.sin(now * 0.09) * 5 : 0;
  for (let side = 0; side < 2; side++) {
    drawPanel(ctx, game.level, side === 0 ? "left" : "right",
      PANEL_X[side] + (side === game.shakeSide ? shake : 0), PANEL_Y, now);
    text(ctx, side === 0 ? "◀ ORIGINAL" : "TWIN ▶", PANEL_X[side] + 300, PANEL_Y - 0 + 622,
      17, "#8f9bd8", "center", "700");
  }
  for (const diff of game.level.differences) {
    if (!diff.found) continue;
    const age = now - (game.foundAt.get(diff.id) ?? now - 1000);
    for (const ox of PANEL_X) drawMarker(ctx, ox + diff.x, PANEL_Y + diff.y, age, now);
  }
  if (game.hintDiff && now < game.hintUntil) {
    const d = game.hintDiff;
    const r = 30 + 16 * Math.abs(Math.sin(now * 0.008));
    for (const ox of PANEL_X) {
      ctx.save();
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 5;
      ctx.setLineDash([10, 8]);
      ctx.shadowColor = "rgba(255,209,102,.95)"; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.arc(ox + d.x, PANEL_Y + d.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
  for (const mark of game.wrongMarks) {
    const age = now - mark.at;
    if (age > 650) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age / 650;
    ctx.strokeStyle = "#ef476f"; ctx.lineWidth = 7; ctx.lineCap = "round";
    const x = PANEL_X[mark.side] + mark.x, y = PANEL_Y + mark.y, s = 17;
    ctx.beginPath();
    ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s);
    ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s);
    ctx.stroke();
    ctx.restore();
  }
  for (const f of game.floaters) {
    const age = now - f.at;
    if (age > 1100) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age / 1100;
    text(ctx, f.label, f.x, f.y - age * 0.045, 27, f.color, "center");
    ctx.restore();
  }
}

function drawBottom(ctx, game) {
  ctx.fillStyle = "#141a3d";
  ctx.fillRect(0, 740, VIEW_W, 60);
  const diffs = game.level.differences;
  const startX = 640 - (diffs.length * 34) / 2;
  diffs.forEach((d, i) => {
    const x = startX + i * 34 + 14, y = 770;
    ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fillStyle = d.found ? "#06d6a0" : "rgba(255,255,255,.14)";
    ctx.fill();
    ctx.strokeStyle = d.found ? "#eafff6" : "rgba(246,234,210,.5)";
    ctx.lineWidth = 2; ctx.stroke();
    if (d.found) text(ctx, "✓", x, y + 1, 15, "#07332a", "center");
  });
  text(ctx, "Click a difference on either picture · wrong click −5s", 26, 770, 19, "#aeb8e8", "left", "600");
  text(ctx, "H hint · R restart · 1–3 level · M mute", 1254, 770, 19, "#aeb8e8", "right", "600");
}

function overlayCard(ctx, w, h) {
  ctx.fillStyle = "rgba(8,10,30,.52)";
  ctx.fillRect(0, 94, VIEW_W, VIEW_H - 94);
  const x = (VIEW_W - w) / 2, y = 120 + (600 - h) / 2;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#232a5e"); g.addColorStop(1, "#171d45");
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, 24); ctx.fill();
  ctx.strokeStyle = "#ffb84d"; ctx.lineWidth = 3; ctx.stroke();
  return { x, y, w, h };
}

function drawStart(ctx, game) {
  const c = overlayCard(ctx, 680, 470);
  const cx = VIEW_W / 2;
  text(ctx, "🏮 TWIN LANTERNS 🏮", cx, c.y + 62, 46, "#f6ead2", "center");
  text(ctx, "Spot the difference in the night market", cx, c.y + 108, 23, "#ffd166", "center", "600");
  const lines = [
    "Two lantern-lit streets look alike — but the twin is lying.",
    "Click every difference on either picture before time runs out.",
    "Colours change, things vanish, appear, move, or change pattern.",
    "Fast finds build a 🔥 combo. Wrong clicks cost 5 seconds.",
    "Stuck? A hint rings one difference — for 75 points.",
  ];
  lines.forEach((line, i) => text(ctx, line, cx, c.y + 158 + i * 34, 21, "#dbe2ff", "center", "500"));
  LEVELS.forEach((def, i) => {
    const x = cx - 240 + i * 240;
    ctx.fillStyle = i === game.levelIndex ? "#c8433c" : "#2b3268";
    rr(ctx, x - 104, c.y + 342, 208, 62, 16); ctx.fill();
    ctx.strokeStyle = "rgba(246,234,210,.6)"; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, `${i + 1} · ${def.name}`, x, c.y + 364, 19, "#ffffff", "center");
    text(ctx, `${def.differences} differences · ${def.seconds}s`, x, c.y + 390, 16, "#ffd166", "center", "600");
  });
  text(ctx, "▶  Click or press Enter to start the hunt", cx, c.y + 440, 24, "#06d6a0", "center");
}

function stars(ctx, cx, y, count) {
  for (let i = 0; i < 3; i++) {
    text(ctx, i < count ? "★" : "☆", cx + (i - 1) * 64, y, 54,
      i < count ? "#ffd166" : "#5a639e", "center");
  }
}

function drawResults(ctx, game) {
  const r = game.result;
  const c = overlayCard(ctx, 600, 440);
  const cx = VIEW_W / 2;
  text(ctx, game.mode === "final" ? "🎆 FESTIVAL MASTER!" : "🎉 LEVEL CLEAR!", cx, c.y + 54, 40, "#f6ead2", "center");
  stars(ctx, cx, c.y + 112, r.stars);
  const rows = [
    ["Differences found", `${r.found} / ${r.total}`],
    ["Time to spare", `${Math.ceil(r.timeLeft)}s  (+${r.timeBonus})`],
    ["Accuracy", `${Math.round(r.accuracy * 100)}%`],
    ["Best combo", `×${r.bestCombo}`],
    ["Score", `${game.score}`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, cx - 190, c.y + 172 + i * 38, 22, "#aeb8e8", "left", "600");
    text(ctx, value, cx + 190, c.y + 172 + i * 38, 24, "#ffffff", "right");
  });
  if (game.mode === "final") {
    text(ctx, `Overall rating: ${r.rating}`, cx, c.y + 372, 26, "#ffd166", "center");
    text(ctx, "Enter — hunt again from Lantern Lane", cx, c.y + 410, 21, "#06d6a0", "center", "600");
  } else {
    text(ctx, `▶ Enter — next: ${LEVELS[game.levelIndex + 1].name}`, cx, c.y + 398, 25, "#06d6a0", "center");
  }
}

function drawGameOver(ctx, game) {
  const c = overlayCard(ctx, 580, 360);
  const cx = VIEW_W / 2;
  text(ctx, "🌙 THE LANTERNS DIM…", cx, c.y + 64, 38, "#f6ead2", "center");
  text(ctx, `Time's up on ${LEVELS[game.levelIndex].name}.`, cx, c.y + 122, 23, "#dbe2ff", "center", "600");
  text(ctx, `You found ${game.foundCount()} of ${game.level.differences.length} — ` +
    `${game.remaining()} still hiding in the twin.`, cx, c.y + 162, 21, "#aeb8e8", "center", "500");
  text(ctx, `Score ${game.score}`, cx, c.y + 214, 28, "#ffd166", "center");
  text(ctx, "↻ Enter or R — try this street again", cx, c.y + 292, 24, "#06d6a0", "center");
}

export function drawFrame(ctx, game, now) {
  ctx.fillStyle = "#0b1026";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawPanelsAndMarks(ctx, game, now);
  drawHud(ctx, game, now);
  drawBottom(ctx, game);
  if (game.mode === "start") drawStart(ctx, game);
  else if (game.mode === "results" || game.mode === "final") drawResults(ctx, game);
  else if (game.mode === "gameover") drawGameOver(ctx, game);
}
