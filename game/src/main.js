// Boot: wire the canvas, pointer and keyboard to the game, run the
// animation loop, and honour ?shot=N for deterministic screenshots.

import { SoundBank } from "./audio.js";
import { Game } from "./game.js";
import { drawFrame, VIEW_W, VIEW_H } from "./render.js";

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const sound = new SoundBank();
const game = new Game(sound);

const params = new URLSearchParams(location.search);
const shot = Number(params.get("shot"));
if (shot >= 1 && shot <= 4) game.setupShot(shot, performance.now());

function toView(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener("pointerdown", (event) => {
  sound.ensure();
  const { x, y } = toView(event);
  game.click(x, y, performance.now());
});

window.addEventListener("keydown", (event) => {
  if (event.key === " ") event.preventDefault();
  sound.ensure();
  game.key(event.key, performance.now());
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  game.update(dt, now);
  drawFrame(ctx, game, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
