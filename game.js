
"use strict";

// ==========================================
// BUBBLE SHOOTER PRO - VERSION 2
// Premium Graphics & Animations
// ==========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const $ = id => document.getElementById(id);

const scoreDisplay = $("score");
const livesDisplay = $("lives");
const levelDisplay = $("level");
const bestDisplay = $("best");

const pauseBtn = $("pauseBtn");

const overlay = $("overlay");
const startBtn = $("startBtn");
const popupTitle = $("popupTitle");
const popupText = $("popupText");
const soundBtn = $("soundBtn");

const W = 360;
const H = 640;
const R = 16;
const COLS = 10;
const ROWS = 19;
const DX = 34;
const DY = 29.45;

canvas.width = W;
canvas.height = H;

const COLORS = [
  "#ff3155",
  "#2689ff",
  "#21d98b",
  "#ffd52e",
  "#bb58ff",
  "#ff922e"
];

let grid = [];
let particles = [];
let popRings = [];
let stars = [];

let score = 0;
let lives = 3;
let level = 1;
let best = 0;

try {
  best = Number(localStorage.getItem("bubbleBest")) || 0;
} catch (e) {}

let currentBubble = 0;
let nextBubble = 0;
let movingBubble = null;
let gameRunning = false;
let soundOn = true;
let aimAngle = -Math.PI / 2;
let lastTime = 0;
let shake = 0;

const shooter = { x: 180, y: 582 };

// ==========================================
// DISPLAY
// ==========================================

function updateDisplay() {
  scoreDisplay.textContent = score;
  levelDisplay.textContent = level;
  bestDisplay.textContent = best;
}

function saveBest() {
  if (score > best) {
    best = score;

    try {
      localStorage.setItem("bubbleBest", best);
    } catch (e) {}

    updateDisplay();
  }
}

// ==========================================
// GRID
// ==========================================

function position(r, c) {
  return {
    x: 18 + c * DX + (r % 2 ? DX / 2 : 0),
    y: 34 + r * DY
  };
}

function createGrid() {
  grid = Array.from(
    { length: ROWS },
    () => Array(COLS).fill(null)
  );
}

function randomColor() {
  return Math.floor(Math.random() * COLORS.length);
}

function createBoard() {
  createGrid();

  const rows = Math.min(5 + level, 10);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      if (Math.random() < 0.06 && r > 0) continue;

      grid[r][c] = {
        color: randomColor(),
        pulse: Math.random() * Math.PI * 2
      };
    }
  }
}

// ==========================================
// PREMIUM BACKGROUND
// ==========================================

let backgroundTime = 0;

function drawBackground(dt) {
  backgroundTime += dt;

  const bg = ctx.createLinearGradient(0, 0, 0, H);

  bg.addColorStop(0, "#eaf4ff");
  bg.addColorStop(0.5, "#cbdcff");
  bg.addColorStop(1, "#9dbbfa");

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Floating light particles
  for (let i = 0; i < 22; i++) {
    const x = (i * 71 + 18) % W;
    const y = (
      i * 93 - backgroundTime * (8 + i % 5) + H * 4
    ) % H;

    const opacity = 0.12 + Math.sin(
      backgroundTime * 2 + i
    ) * 0.08;

    ctx.beginPath();
    ctx.arc(x, y, 1.5 + i % 3, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${opacity})`;
    ctx.fill();
  }

  // Soft top glow
  const glow = ctx.createRadialGradient(
    180, 100, 10,
    180, 100, 260
  );

  glow.addColorStop(0, "rgba(255,255,255,.3)");
  glow.addColorStop(1, "rgba(255,255,255,0)");

  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 400);
}

// ==========================================
// GLOSSY 3D BUBBLES
// ==========================================

function drawBubble(x, y, color, radius = R) {
  const base = COLORS[color];

  // Shadow
  ctx.beginPath();
  ctx.arc(x + 1, y + 3, radius, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(20,40,90,.2)";
  ctx.fill();

  // Main gradient
  const gradient = ctx.createRadialGradient(
    x - radius * 0.35,
    y - radius * 0.4,
    1,
    x,
    y,
    radius * 1.2
  );

  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.15, base);
  gradient.addColorStop(0.7, base);
  gradient.addColorStop(1, "#17294c");

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();

  // Bright border
  ctx.strokeStyle = "rgba(255,255,255,.8)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Main reflection
  ctx.beginPath();
  ctx.ellipse(
    x - radius * 0.32,
    y - radius * 0.42,
    radius * 0.25,
    radius * 0.13,
    -0.5,
    0,
    Math.PI * 2
  );

  ctx.fillStyle = "rgba(255,255,255,.95)";
  ctx.fill();

  // Small reflection
  ctx.beginPath();
  ctx.arc(
    x + radius * 0.35,
    y + radius * 0.3,
    radius * 0.09,
    0,
    Math.PI * 2
  );

  ctx.fillStyle = "rgba(255,255,255,.55)";
  ctx.fill();
}

// ==========================================
// DRAW BOARD
// ==========================================

function drawBoard() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const b = grid[r][c];

      if (!b) continue;

      const p = position(r, c);

      drawBubble(p.x, p.y, b.color);
    }
  }
}

// ==========================================
// SHOOTER DESIGN
// ==========================================

function drawShooter() {
  // Launcher glow
  const glow = ctx.createRadialGradient(
    shooter.x, shooter.y, 5,
    shooter.x, shooter.y, 55
  );

  glow.addColorStop(0, "rgba(56,125,255,.3)");
  glow.addColorStop(1, "rgba(56,125,255,0)");

  ctx.fillStyle = glow;
  ctx.fillRect(
    shooter.x - 55,
    shooter.y - 55,
    110,
    110
  );

  // Launcher barrel
  ctx.save();
  ctx.translate(shooter.x, shooter.y);
  ctx.rotate(aimAngle + Math.PI / 2);

  const barrel = ctx.createLinearGradient(-11, 0, 11, 0);
  barrel.addColorStop(0, "#1b3676");
  barrel.addColorStop(0.5, "#77aaff");
  barrel.addColorStop(1, "#1b3676");

  ctx.fillStyle = barrel;
  ctx.beginPath();
  ctx.roundRect(-10, -40, 20, 48, 7);
  ctx.fill();

  ctx.restore();

  // Launcher base
  const base = ctx.createRadialGradient(
    shooter.x - 7,
    shooter.y - 8,
    2,
    shooter.x,
    shooter.y,
    25
  );

  base.addColorStop(0, "#9ccaff");
  base.addColorStop(0.5, "#3869c8");
  base.addColorStop(1, "#172e69");

  ctx.beginPath();
  ctx.arc(shooter.x, shooter.y, 24, 0, Math.PI * 2);
  ctx.fillStyle = base;
  ctx.fill();

  ctx.strokeStyle = "#a6caff";
  ctx.lineWidth = 3;
  ctx.stroke();

  drawBubble(shooter.x, shooter.y, currentBubble);
}

// ==========================================
// AIMING GUIDE
// ==========================================

function drawAim() {
  if (!gameRunning || movingBubble) return;

  const length = 115;

  const x = shooter.x + Math.cos(aimAngle) * length;
  const y = shooter.y + Math.sin(aimAngle) * length;

  ctx.save();

  ctx.setLineDash([5, 7]);
  ctx.strokeStyle = "rgba(255,255,255,.9)";
  ctx.lineWidth = 2.5;

  ctx.beginPath();
  ctx.moveTo(shooter.x, shooter.y);
  ctx.lineTo(x, y);
  ctx.stroke();

  ctx.setLineDash([]);

  // Aim indicator
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  ctx.restore();
}

// ==========================================
// NEIGHBOURS
// ==========================================

function getNeighbours(r, c) {
  const offsets = r % 2 === 0
    ? [
        [0, -1], [0, 1],
        [-1, -1], [-1, 0],
        [1, -1], [1, 0]
      ]
    : [
        [0, -1], [0, 1],
        [-1, 0], [-1, 1],
        [1, 0], [1, 1]
      ];

  return offsets
    .map(([dr, dc]) => [r + dr, c + dc])
    .filter(([nr, nc]) =>
      nr >= 0 && nr < ROWS &&
      nc >= 0 && nc < COLS
    );
}

// ==========================================
// MATCHING SYSTEM
// ==========================================

function findMatches(startR, startC) {
  if (!grid[startR][startC]) return [];

  const color = grid[startR][startC].color;
  const queue = [[startR, startC]];
  const visited = new Set();
  const matches = [];

  while (queue.length) {
    const [r, c] = queue.shift();
    const key = `${r},${c}`;

    if (visited.has(key)) continue;
    visited.add(key);

    if (!grid[r][c] || grid[r][c].color !== color) {
      continue;
    }

    matches.push([r, c]);

    getNeighbours(r, c).forEach(([nr, nc]) => {
      if (!visited.has(`${nr},${nc}`)) {
        queue.push([nr, nc]);
      }
    });
  }

  return matches;
}

// ==========================================
// FLOATING BUBBLES
// ==========================================

function findFloating() {
  const connected = new Set();
  const queue = [];

  for (let c = 0; c < COLS; c++) {
    if (grid[0][c]) queue.push([0, c]);
  }

  while (queue.length) {
    const [r, c] = queue.shift();
    const key = `${r},${c}`;

    if (connected.has(key)) continue;

    connected.add(key);

    getNeighbours(r, c).forEach(([nr, nc]) => {
      if (grid[nr][nc]) queue.push([nr, nc]);
    });
  }

  const floating = [];

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[r][c] && !connected.has(`${r},${c}`)) {
        floating.push([r, c]);
      }
    }
  }

  return floating;
}

// ==========================================
// PARTICLE EXPLOSIONS
// ==========================================

function createExplosion(x, y, color) {
  for (let i = 0; i < 16; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.5 + Math.random() * 4;

    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2 + Math.random() * 4,
      life: 1,
      color: COLORS[color]
    });
  }

  popRings.push({
    x,
    y,
    radius: 5,
    life: 1
  });
}

function updateEffects(dt) {
  const step = dt * 60;

  particles = particles.filter(p => p.life > 0);

  particles.forEach(p => {
    p.x += p.vx * step;
    p.y += p.vy * step;
    p.vy += 0.08 * step;
    p.life -= 0.035 * step;
  });

  popRings = popRings.filter(r => r.life > 0);

  popRings.forEach(r => {
    r.radius += 2.5 * step;
    r.life -= 0.07 * step;
  });

  shake = Math.max(0, shake - 1.2 * step);
}

function drawEffects() {
  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.globalAlpha = 1;

  popRings.forEach(r => {
    ctx.globalAlpha = r.life;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
  });

  ctx.globalAlpha = 1;
}

// ==========================================
// REMOVE MATCHED BUBBLES
// ==========================================

function removeBubbles(list) {
  for (const [r, c] of list) {
    const bubble = grid[r][c];

    if (!bubble) continue;

    const p = position(r, c);

    createExplosion(p.x, p.y, bubble.color);

    grid[r][c] = null;
  }

  score += list.length * 10;
  shake = 5;

  saveBest();
  updateDisplay();
}

function isBoardEmpty() {
  return grid.every(row => row.every(b => !b));
}


function checkMatches(r, c) {
  const matches = findMatches(r, c);

  if (matches.length >= 3) {

    removeBubbles(matches);

    const floating = findFloating();

    if (floating.length) {
      removeBubbles(floating);
    }

    playSound(850, 0.14);

    if (isBoardEmpty()) {
      level++;
      createBoard();
      updateDisplay();
    }

  } else {

    // Player missed a match
    lives--;

    updateLives();

    playSound(200, 0.15);

    if (lives <= 0) {
      lives = 0;
      updateLives();
      endGame();
    }
  }
}


// ==========================================
// FIND PLACEMENT
// ==========================================

function findPlacement(x, y) {
  let bestCell = null;
  let shortest = Infinity;

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[r][c]) continue;

      const attached =
        r === 0 ||
        getNeighbours(r, c).some(([nr, nc]) => grid[nr][nc]);

      if (!attached) continue;

      const p = position(r, c);
      const distance = Math.hypot(x - p.x, y - p.y);

      if (distance < shortest) {
        shortest = distance;
        bestCell = { r, c };
      }
    }
  }

  return bestCell;
}

function placeBubble() {
  if (!movingBubble) return;

  const cell = findPlacement(
    movingBubble.x,
    movingBubble.y
  );

  if (!cell) {
    movingBubble = null;
    return;
  }

  const { r, c } = cell;

  grid[r][c] = { color: movingBubble.color };
  movingBubble = null;

  checkMatches(r, c);
  checkGameOver();

  if (gameRunning) {
    currentBubble = nextBubble;
    nextBubble = randomColor();
  }
}

// ==========================================
// SHOOTING ANIMATION
// ==========================================

function shoot() {
  if (!gameRunning || movingBubble) return;

  movingBubble = {
    x: shooter.x,
    y: shooter.y,
    vx: Math.cos(aimAngle) * 8,
    vy: Math.sin(aimAngle) * 8,
    color: currentBubble,
    trail: []
  };

  playSound(420, 0.08);
}

function updateMovingBubble(dt) {
  if (!movingBubble) return;

  const step = dt * 60;

  movingBubble.trail.push({
    x: movingBubble.x,
    y: movingBubble.y
  });

  if (movingBubble.trail.length > 7) {
    movingBubble.trail.shift();
  }

  movingBubble.x += movingBubble.vx * step;
  movingBubble.y += movingBubble.vy * step;

  if (movingBubble.x < R) {
    movingBubble.x = R;
    movingBubble.vx *= -1;
  }

  if (movingBubble.x > W - R) {
    movingBubble.x = W - R;
    movingBubble.vx *= -1;
  }

  if (movingBubble.y <= R + 3) {
    placeBubble();
    return;
  }

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!grid[r][c]) continue;

      const p = position(r, c);

      if (
        Math.hypot(
          movingBubble.x - p.x,
          movingBubble.y - p.y
        ) < R * 2
      ) {
        placeBubble();
        return;
      }
    }
  }
}

function drawMovingBubble() {
  if (!movingBubble) return;

  movingBubble.trail.forEach((p, i) => {
    ctx.globalAlpha = (i + 1) / 12;

    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = COLORS[movingBubble.color];
    ctx.fill();
  });

  ctx.globalAlpha = 1;

  drawBubble(
    movingBubble.x,
    movingBubble.y,
    movingBubble.color
  );
}

// ==========================================
// MOBILE TOUCH CONTROLS
// ==========================================

function setAim(event) {
  const rect = canvas.getBoundingClientRect();

  const x = (event.clientX - rect.left) * W / rect.width;
  const y = (event.clientY - rect.top) * H / rect.height;

  const angle = Math.atan2(
    y - shooter.y,
    x - shooter.x
  );

  aimAngle = Math.max(
    -Math.PI + 0.15,
    Math.min(-0.15, angle)
  );
}

canvas.addEventListener("pointermove", event => {
  setAim(event);
});

canvas.addEventListener("pointerdown", event => {
  event.preventDefault();
  setAim(event);
  shoot();
});

// ==========================================
// SOUND EFFECTS
// ==========================================

let audioContext = null;

function playSound(frequency, duration) {
  if (!soundOn) return;

  try {
    audioContext ||= new (
      window.AudioContext ||
      window.webkitAudioContext
    )();

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(
      0.08,
      audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.start();

    oscillator.stop(
      audioContext.currentTime + duration
    );
  } catch (e) {}
}

if (soundBtn) {
  soundBtn.addEventListener("click", () => {
    soundOn = !soundOn;
    soundBtn.textContent = soundOn ? "🔊" : "🔇";
  });
}

// ==========================================
// GAME OVER
// ==========================================

function checkGameOver() {
  for (let c = 0; c < COLS; c++) {
    if (grid[17][c]) {
      endGame();
      return;
    }
  }
}

function endGame() {
  gameRunning = false;

  popupTitle.textContent = "GAME OVER!";
  popupText.textContent =
    "Your score was " + score + ". Try again!";

  startBtn.textContent = "PLAY AGAIN";
  overlay.classList.remove("hidden");
}

// ==========================================
// START GAME
// ==========================================

function startGame() {
  score = 0;
  level = 1;
lives = 3;
updateLives();
  particles = [];
  popRings = [];
  movingBubble = null;

  gameRunning = true;
  aimAngle = -Math.PI / 2;

  createBoard();

  currentBubble = randomColor();
  nextBubble = randomColor();

  updateDisplay();

  popupTitle.textContent = "Bubble Shooter!";
  popupText.textContent =
    "Match three or more bubbles of the same colour.";

  startBtn.textContent = "START GAME";
  overlay.classList.add("hidden");
}

startBtn.addEventListener("click", startGame);

const restartBtn = $("restartBtn");

if (restartBtn) {
  restartBtn.addEventListener("click", startGame);
}

// ==========================================
// MAIN RENDER LOOP
// ==========================================

function drawGame(dt) {
  ctx.save();

  if (shake > 0) {
    ctx.translate(
      (Math.random() - 0.5) * shake,
      (Math.random() - 0.5) * shake
    );
  }

  drawBackground(dt);
  drawBoard();
  drawAim();
  drawShooter();
  drawMovingBubble();
  drawEffects();

  ctx.restore();
}

function animate(timestamp) {
  const dt = Math.min(
    (timestamp - (lastTime || timestamp)) / 1000,
    0.04
  );

  lastTime = timestamp;

  if (gameRunning) {
    if (movingBubble) {
      updateMovingBubble(dt);
    }

    updateEffects(dt);
  } else if (particles.length || popRings.length) {
    updateEffects(dt);
  }

  drawGame(dt);

  requestAnimationFrame(animate);
}

// ==========================================
// INITIALIZATION
// ==========================================

createGrid();

currentBubble = randomColor();
nextBubble = randomColor();

updateDisplay();

overlay.classList.remove("hidden");

requestAnimationFrame(animate);

console.log("Bubble Shooter Pro V2 loaded!");

// VERSION 3: PAUSE AND RESUME

pauseBtn.addEventListener("click", function () {

    if (!gameRunning) return;

    gameRunning = false;

    pauseBtn.textContent = "▶ RESUME";

});

// Resume the game
pauseBtn.addEventListener("click", function () {

    if (pauseBtn.textContent === "▶ RESUME") {

        gameRunning = true;

        pauseBtn.textContent = "⏸ PAUSE";

    }

});
// LIVES DISPLAY

function updateLives() {
    livesDisplay.textContent = "❤️".repeat(lives);
}

updateLives();

