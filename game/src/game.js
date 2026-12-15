// Game state and rules: countdown, combo scoring, wrong-click penalties,
// hint cooldown, level flow, and the deterministic screenshot setups.

import { LEVELS, buildLevel } from "./levels.js";
import { BUTTONS, PANEL_X, PANEL_Y } from "./render.js";

const HINT_COST = 75;
const HINT_COOLDOWN_MS = 12000;
const WRONG_SECONDS = 5;
const WRONG_POINTS = 50;
const COMBO_WINDOW_MS = 6000;

export class Game {
  constructor(sound) {
    this.sound = sound;
    this.score = 0;
    this.levelStartScore = 0;
    this.mode = "start";
    this.shotMode = false;
    this.loadLevel(0);
  }

  loadLevel(index) {
    this.levelIndex = index;
    this.level = buildLevel(index);
    this.timeLeft = LEVELS[index].seconds;
    this.combo = 0;
    this.bestCombo = 0;
    this.lastFindAt = -Infinity;
    this.clicks = 0;
    this.wrong = 0;
    this.hintsUsed = 0;
    this.foundAt = new Map();
    this.wrongMarks = [];
    this.floaters = [];
    this.hintDiff = null;
    this.hintUntil = 0;
    this.hintReadyAt = 0;
    this.shakeUntil = 0;
    this.shakeSide = 0;
    this.result = null;
    this.lastTickSecond = Math.ceil(this.timeLeft);
  }

  startLevel(index, keepScore) {
    if (!keepScore) this.score = 0;
    this.levelStartScore = this.score;
    this.loadLevel(index);
    this.mode = "playing";
  }

  foundCount() { return this.level.differences.filter((d) => d.found).length; }
  remaining() { return this.level.differences.length - this.foundCount(); }

  update(dt, now) {
    this.wrongMarks = this.wrongMarks.filter((m) => now - m.at < 700);
    this.floaters = this.floaters.filter((f) => now - f.at < 1150);
    if (this.mode !== "playing" || this.shotMode) return;
    this.timeLeft -= dt;
    if (now - this.lastFindAt > COMBO_WINDOW_MS) this.combo = 0;
    const second = Math.ceil(this.timeLeft);
    if (second !== this.lastTickSecond) {
      this.lastTickSecond = second;
      if (second <= 5 && second > 0) this.sound.tick();
    }
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.mode = "gameover";
      this.sound.lose();
    }
  }

  addScore(points) {
    this.score = Math.max(this.levelStartScore, this.score + points);
  }

  useHint(now) {
    if (this.mode !== "playing" || now < this.hintReadyAt) return;
    const unfound = this.level.differences.filter((d) => !d.found);
    if (!unfound.length) return;
    this.hintDiff = unfound[Math.floor(Math.random() * unfound.length)];
    this.hintUntil = now + 2600;
    this.hintReadyAt = now + HINT_COOLDOWN_MS;
    this.hintsUsed++;
    this.addScore(-HINT_COST);
    this.floaters.push({ x: 640, y: 150, label: `HINT −${HINT_COST}`, at: now, color: "#ffd166" });
    this.sound.hint();
  }

  clickPanel(side, px, py, now) {
    this.clicks++;
    const hit = this.level.differences.find((d) =>
      !d.found && Math.hypot(d.x - px, d.y - py) <= d.r);
    if (hit) {
      hit.found = true;
      this.foundAt.set(hit.id, now);
      this.combo = now - this.lastFindAt <= COMBO_WINDOW_MS ? this.combo + 1 : 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.lastFindAt = now;
      const points = 100 + 25 * (this.combo - 1);
      this.addScore(points);
      if (this.hintDiff === hit) this.hintDiff = null;
      this.floaters.push({
        x: PANEL_X[side] + hit.x, y: PANEL_Y + hit.y - 44,
        label: this.combo >= 2 ? `+${points} 🔥×${this.combo}` : `+${points}`,
        at: now, color: "#7dffd4",
      });
      this.sound.find(this.combo);
      if (this.remaining() === 0) this.finishLevel(now);
      return;
    }
    // Clicking an already-found ring is forgiven; anything else costs.
    const already = this.level.differences.some((d) =>
      d.found && Math.hypot(d.x - px, d.y - py) <= d.r);
    if (already) return;
    this.wrong++;
    this.combo = 0;
    this.timeLeft = Math.max(0, this.timeLeft - WRONG_SECONDS);
    this.addScore(-WRONG_POINTS);
    this.wrongMarks.push({ side, x: px, y: py, at: now });
    this.shakeSide = side;
    this.shakeUntil = now + 320;
    this.floaters.push({
      x: PANEL_X[side] + px, y: PANEL_Y + py - 36,
      label: `−${WRONG_SECONDS}s`, at: now, color: "#ff8fab",
    });
    this.sound.wrong();
    if (this.timeLeft <= 0) { this.mode = "gameover"; this.sound.lose(); }
  }

  finishLevel(now) {
    const total = this.level.differences.length;
    const timeBonus = Math.ceil(this.timeLeft) * 10;
    this.addScore(timeBonus);
    const accuracy = this.clicks ? (total / this.clicks) : 1;
    const timeFrac = this.timeLeft / LEVELS[this.levelIndex].seconds;
    const stars = accuracy >= 0.8 && timeFrac >= 0.25 ? 3
      : accuracy >= 0.55 || timeFrac >= 0.2 ? 2 : 1;
    const rating = this.score >= 4200 ? "S — Lantern Master 🏆"
      : this.score >= 3400 ? "A — Sharp Eyes ✨"
      : this.score >= 2600 ? "B — Market Sleuth" : "C — Wandering Guest";
    this.result = { found: total, total, timeLeft: this.timeLeft, timeBonus,
      accuracy, bestCombo: this.bestCombo, stars, rating };
    this.mode = this.levelIndex >= LEVELS.length - 1 ? "final" : "results";
    this.sound.win();
    void now;
  }

  advance() {
    if (this.mode === "start") this.startLevel(this.levelIndex, false);
    else if (this.mode === "results") this.startLevel(this.levelIndex + 1, true);
    else if (this.mode === "final") this.startLevel(0, false);
    else if (this.mode === "gameover") {
      this.score = this.levelStartScore;
      this.startLevel(this.levelIndex, true);
    }
  }

  click(x, y, now) {
    const inBtn = (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
    if (inBtn(BUTTONS.mute)) { this.sound.toggleMute(); this.sound.click(); return; }
    if (inBtn(BUTTONS.hint)) { this.useHint(now); return; }
    if (inBtn(BUTTONS.restart)) {
      this.score = this.levelStartScore;
      this.startLevel(this.levelIndex, true);
      this.sound.click();
      return;
    }
    if (this.mode !== "playing") {
      // Start-screen level cards pick a street; any other click advances.
      if (this.mode === "start" && y > 520 && y < 600) {
        const idx = [400, 640, 880].findIndex((cx) => Math.abs(x - cx) < 110);
        if (idx >= 0) { this.loadLevel(idx); this.sound.click(); return; }
      }
      this.advance();
      this.sound.click();
      return;
    }
    for (let side = 0; side < 2; side++) {
      const px = x - PANEL_X[side], py = y - PANEL_Y;
      if (px >= 0 && px <= 600 && py >= 0 && py <= 600) {
        this.clickPanel(side, px, py, now);
        return;
      }
    }
  }

  key(name, now) {
    const k = name.toLowerCase();
    if (k === "h") this.useHint(now);
    else if (k === "m") this.sound.toggleMute();
    else if (k === "r") {
      this.score = this.levelStartScore;
      this.startLevel(this.levelIndex, true);
    } else if (k === "1" || k === "2" || k === "3") {
      this.startLevel(Number(k) - 1, false);
    } else if (k === "enter" || k === " ") {
      if (this.mode !== "playing") this.advance();
    }
  }

  // Deterministic mid-hunt frames for screenshots: some rings found,
  // several differences still hiding, lively HUD numbers, no overlay.
  setupShot(n, now) {
    this.shotMode = true;
    const plans = {
      1: { level: 1, found: 4, score: 875, time: 68, combo: 3, hint: true },
      2: { level: 0, found: 2, score: 300, time: 57, combo: 2, hint: false },
      3: { level: 2, found: 7, score: 1975, time: 84, combo: 4, hint: false },
      4: { level: 1, found: 8, score: 1625, time: 41, combo: 3, hint: false },
    };
    const plan = plans[n] || plans[1];
    this.score = plan.score;
    this.levelStartScore = 0;
    this.loadLevel(plan.level);
    this.score = plan.score;
    this.timeLeft = plan.time;
    this.combo = plan.combo;
    this.bestCombo = plan.combo;
    this.clicks = plan.found + 1;
    this.mode = "playing";
    this.level.differences.slice(0, plan.found).forEach((d, i) => {
      d.found = true;
      this.foundAt.set(d.id, now - 900 - i * 120);
    });
    if (plan.hint) {
      this.hintDiff = this.level.differences[plan.found];
      this.hintUntil = now + 60000;
      this.hintReadyAt = now + 9000;
    }
    if (n === 4) {
      this.result = { found: 8, total: 8, timeLeft: plan.time, timeBonus: 410,
        accuracy: 0.89, bestCombo: 5, stars: 3, rating: "A — Sharp Eyes ✨" };
      this.mode = "results";
    }
  }
}
