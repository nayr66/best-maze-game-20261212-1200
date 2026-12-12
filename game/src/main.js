// LANTERNFALL — the dark fills in behind you.
// 24 mazes x 3 depths = 72 runs, 12 tools, 96 named chambers, 48 relics,
// 60 goals, 8 wardens. Walk with WASD or click; chalk the way home.

import { MAZES, DEPTHS } from './levels-data.js';
import { TOOLS, startingInventory } from './tools-data.js';
import { relicsForMaze } from './relics-data.js';
import { generateMaze, seededRandom } from './maze-gen.js';
import { createPlayer, updatePlayer, walkTo } from './player.js';
import { spawnWardens, updateWardens } from './wardens.js';
import { attachInput, cellFromPoint } from './input.js';
import { drawMaze, LAYOUT } from './render-maze.js';
import { drawFullMap } from './render-map.js';
import { drawBackdrop, drawTitleBar, drawSidePanel, drawAlmanac, drawFinish } from './render-hud.js';
import { loadSave, storeSave, recordFinish } from './save.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = LAYOUT.W;
canvas.height = LAYOUT.H;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const game = {
  save: loadSave(),
  state: null,
  pickMaze(delta) {
    const s = this.state;
    s.mazeIndex = (s.mazeIndex + delta + MAZES.length) % MAZES.length;
    this.prepare(s.mazeIndex, s.depthIndex, 'almanac');
  },
  pickDepth(delta) {
    const s = this.state;
    s.depthIndex = (s.depthIndex + delta + DEPTHS.length) % DEPTHS.length;
    this.prepare(s.mazeIndex, s.depthIndex, 'almanac');
  },
  showAlmanac() { this.prepare(this.state.mazeIndex, this.state.depthIndex, 'almanac'); },
  startRun() { this.prepare(this.state.mazeIndex, this.state.depthIndex, 'play'); },
  nextMaze() {
    const next = Math.min(MAZES.length - 1, this.state.mazeIndex + 1);
    this.prepare(next, this.state.depthIndex, 'play');
  },
  useToolByKey(key) {
    const tool = TOOLS.find((t) => t.key === key);
    if (tool) useTool(this.state, tool.id);
  },
  onClick(x, y) {
    const s = this.state;
    if (s.screen === 'almanac') {
      MAZES.forEach((maze, i) => {
        const cx = 40 + (i % 6) * 148, cy = 146 + Math.floor(i / 6) * 104;
        if (x >= cx && x <= cx + 138 && y >= cy && y <= cy + 94) {
          if (i === s.mazeIndex) this.startRun();
          else this.prepare(i, s.depthIndex, 'almanac');
        }
      });
      DEPTHS.forEach((depth, i) => {
        const dy = 180 + i * 64;
        if (x >= 948 && x <= 1240 && y >= dy && y <= dy + 56) this.prepare(s.mazeIndex, i, 'almanac');
      });
      return;
    }
    if (s.screen === 'finish') { this.nextMaze(); return; }
    if (x >= LAYOUT.panelX) {
      TOOLS.forEach((tool, i) => {
        const tx = LAYOUT.panelX + 16 + (i % 4) * 88;
        const ty = 566 + Math.floor(i / 4) * 52;
        if (x >= tx && x <= tx + 82 && y >= ty && y <= ty + 46) useTool(s, tool.id);
      });
      return;
    }
    const cell = cellFromPoint(s, x, y);
    if (cell) {
      s.screen = 'play';
      walkTo(s, cell.x, cell.y);
    }
  },
  prepare(mazeIndex, depthIndex, screen) {
    this.state = freshState(mazeIndex, depthIndex, screen, this.save);
  },
};

function freshState(mazeIndex, depthIndex, screen, save) {
  const mazeDef = MAZES[mazeIndex];
  const depth = DEPTHS[depthIndex];
  const maze = generateMaze(mazeDef, depthIndex);
  const state = {
    screen, mazeIndex, depthIndex, mazeDef, depth, maze, save,
    player: createPlayer(maze),
    wardens: spawnWardens(maze, mazeDef.wardens, seededRandom(mazeDef.seed + 99)),
    inventory: startingInventory(),
    relicDefs: relicsForMaze(mazeIndex),
    relicsFound: [],
    visited: new Float64Array(maze.w * maze.h),
    chalk: new Uint8Array(maze.w * maze.h),
    inked: new Uint8Array(maze.w * maze.h),
    trail: [{ x: maze.start.x, y: maze.start.y }],
    time: 0, darkness: 6, score: 0, catches: 0,
    lightRadius: 5.2, oilBoost: 0, compassUntil: -1, flareUntil: -1,
    decoy: null, decoyUntil: -1, saltUntil: -1,
    finished: false, result: null, paused: false, bump: 0,
    message: 'Find the dawn door. Chalk the way — the dark eats unmarked memory.',
    rand: seededRandom(mazeDef.seed * 3 + depthIndex),
    shotMode: !!shot,
    toolsUsed: new Set(), usedOil: false, usedRope: false, usedSalt: false,
    clock() {
      const t = Math.floor(this.time);
      return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
    },
    mapPct() {
      let n = 0;
      for (const v of this.visited) if (v > 0) n++;
      return Math.round((n / this.visited.length) * 100);
    },
    progressFraction() {
      const sol = this.maze.solution;
      let best = 0, bestDist = 1e9;
      sol.forEach((c, i) => {
        const d = Math.abs(c.x - this.player.x) + Math.abs(c.y - this.player.y);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      return sol.length > 1 ? best / (sol.length - 1) : 0;
    },
    onWardenCatch(warden) {
      this.catches++;
      this.darkness = Math.min(100, this.darkness + 22);
      this.message = `${warden.def.name} catches your light! Darkness +22%, back to the last chalk.`;
      sfx.catch();
      const back = this.trail[Math.max(0, this.trail.length - 9)] || this.maze.start;
      this.player.x = back.x; this.player.y = back.y;
      this.player.px = back.x; this.player.py = back.y;
      this.player.moving = null; this.player.path = [];
      warden.x = this.maze.exit.x; warden.y = this.maze.exit.y;
      warden.px = warden.x; warden.py = warden.y;
    },
    onReachExit() {
      if (this.finished) return;
      this.finished = true;
      const timeBonus = Math.max(0, (this.mazeDef.par * 2 - this.time)) * 4;
      const darkBonus = Math.max(0, 100 - this.darkness) * 6;
      const mapBonus = this.mapPct() * 3;
      this.score = Math.round((this.score + 1000 + timeBonus + darkBonus + mapBonus) * this.depth.scoreMul);
      const stars = this.time <= this.mazeDef.par && this.catches === 0 ? 3
        : this.time <= this.mazeDef.par * 1.6 ? 2 : 1;
      this.result = {
        mazeIndex: this.mazeIndex, depthIndex: this.depthIndex, stars,
        score: this.score, time: Math.round(this.time), par: this.mazeDef.par,
        steps: this.player.steps, wrongTurns: this.player.wrongTurns,
        mapPct: this.mapPct(), darkness: this.darkness, catches: this.catches,
        relicIds: this.relicsFound.map((r) => r.id),
        chalkCells: this.trail.length,
      };
      recordFinish(this.save, this.result);
      this.screen = 'finish';
      sfx.dawn();
    },
  };
  state.visited[maze.start.y * maze.w + maze.start.x] = 0.001;
  state.chalk[maze.start.y * maze.w + maze.start.x] = 1;
  return state;
}

function useTool(state, id) {
  if (state.screen !== 'play' || state.finished) return;
  const inv = state.inventory;
  if (id === 'lantern') { state.message = 'The storm lantern: its circle shrinks as darkness rises. Feed it oil (1).'; return; }
  if (id === 'key') { state.message = inv.key > 0 ? 'Walk into a locked gate to spend a brass key.' : 'No brass key. Dead ends hide them.'; return; }
  if (!inv[id]) { state.message = `No ${id} left. The corridors provide — check dead ends.`; return; }
  state.toolsUsed.add(id);
  if (id === 'oil') {
    inv.oil--; state.usedOil = true;
    state.oilBoost = Math.min(2.4, state.oilBoost + 1.4);
    state.darkness = Math.max(0, state.darkness - 14);
    state.message = 'Whale oil: the flame stands tall, darkness falls back 14%.';
    sfx.pickup();
  } else if (id === 'chalk') {
    state.player.chalkOn = !state.player.chalkOn;
    state.message = state.player.chalkOn ? 'Chalk down: every step marked.' : 'Chalk lifted.';
  } else if (id === 'compass') {
    inv.compass--;
    state.compassUntil = state.time + 10;
    state.message = 'The compass needle swings to the dawn door. Follow it for 10s.';
    sfx.key();
  } else if (id === 'flare') {
    inv.flare--;
    state.flareUntil = state.time + 7;
    state.darkness = Math.max(0, state.darkness - 8);
    const { maze, player } = state;
    for (let y = 0; y < maze.h; y++) for (let x = 0; x < maze.w; x++) {
      if (Math.hypot(x - player.x, y - player.y) <= 6 && !state.visited[y * maze.w + x]) {
        state.visited[y * maze.w + x] = state.time;
      }
    }
    state.message = 'Signal flare! A bright hole in the dark, mapped for good.';
    sfx.flare();
  } else if (id === 'bell') {
    inv.bell--;
    state.wardens.forEach((w) => { w.frozen = 6; });
    state.save.stats.bellFreeze++;
    storeSave(state.save);
    state.message = 'The hush bell rings once. Every warden freezes for 6s.';
    sfx.bell();
  } else if (id === 'ink') {
    inv.ink--;
    let n = 0;
    state.visited.forEach((v, i) => { if (v > 0 && !state.inked[i]) { state.inked[i] = 1; n++; } });
    state.message = `Map ink: ${n} corridors fixed on the chart forever.`;
    sfx.chalk();
  } else if (id === 'boots') {
    inv.boots--;
    state.player.speedBoost = 20;
    state.message = 'Quiet boots: faster, softer, for 20 seconds.';
    sfx.step();
  } else if (id === 'salt') {
    inv.salt--; state.usedSalt = true;
    state.saltUntil = state.time + 15;
    state.wardens.forEach((w) => { w.frozen = Math.max(w.frozen, 4); });
    state.message = 'Warden salt across the corridor. They will not cross.';
    sfx.chalk();
  } else if (id === 'rope') {
    inv.rope--; state.usedRope = true;
    state.player.x = state.maze.start.x; state.player.y = state.maze.start.y;
    state.player.px = state.player.x; state.player.py = state.player.y;
    state.player.path = [];
    state.message = 'The return rope yanks you to the entry niche, relics kept.';
    sfx.flare();
  } else if (id === 'mirror') {
    inv.mirror--;
    state.decoy = { x: state.player.x, y: state.player.y };
    state.decoyUntil = state.time + 14;
    state.wardens.forEach((w) => { w.decoyed = 14; });
    state.save.stats.mirrorDecoy++;
    storeSave(state.save);
    state.message = 'A false lantern glows behind you. The wardens turn toward it.';
    sfx.bell();
  }
}

function update(state, dt) {
  if (state.screen !== 'play' || state.paused || state.finished) return;
  state.time += dt;
  state.darkness = Math.min(100, state.darkness
    + dt * 0.5 * state.depth.darkRate * (1 + state.mazeIndex * 0.02));
  state.oilBoost = Math.max(0, state.oilBoost - dt * 0.05);
  state.lightRadius = Math.max(2.3, 5.4 - state.darkness * 0.026 + state.oilBoost);
  if (state.darkness >= 100) {
    state.darkness = 68;
    state.catches++;
    state.message = 'The lantern drowned in dark. You wake at the entry niche, chalk intact.';
    state.player.x = state.maze.start.x; state.player.y = state.maze.start.y;
    state.player.px = state.player.x; state.player.py = state.player.y;
    sfx.catch();
  }
  if (state.decoy && state.time > state.decoyUntil) state.decoy = null;
  updatePlayer(state, dt);
  const last = state.trail[state.trail.length - 1];
  if (!last || last.x !== state.player.x || last.y !== state.player.y) {
    state.trail.push({ x: state.player.x, y: state.player.y });
  }
  // The lantern reveals the corridors around the keeper onto the map.
  const { maze, player } = state;
  for (let y = 0; y < maze.h; y++) for (let x = 0; x < maze.w; x++) {
    if (Math.hypot(x - player.px, y - player.py) <= state.lightRadius * 0.85
      && !state.visited[y * maze.w + x]) {
      state.visited[y * maze.w + x] = state.time;
    }
  }
  updateWardens(state, dt);
}

function draw(now) {
  const state = game.state;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  if (state.screen === 'almanac') { drawAlmanac(ctx, state); return; }
  drawBackdrop(ctx, state);
  drawTitleBar(ctx, state);
  drawMaze(ctx, state, now);
  drawSidePanel(ctx, state, now);
  if (state.screen === 'map') drawFullMap(ctx, state, now);
  if (state.screen === 'finish') drawFinish(ctx, state, now);
  if (state.paused) {
    ctx.fillStyle = 'rgba(8,6,22,0.6)';
    ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 48px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused — the dark waits with you', LAYOUT.W / 2, LAYOUT.H / 2);
    ctx.textAlign = 'left';
  }
  const status = document.getElementById('status');
  if (status) status.textContent = `${state.mazeDef.name}, time ${state.clock()}, steps ${state.player.steps}, darkness ${Math.round(state.darkness)} percent. ${state.message}`;
}

// Screenshot states: real game states, deep-linked, so the cover shows a rich
// mid-run — chalk line drawn, map filled, wardens near, dawn door glowing.
function stageShot(kind) {
  if (kind === 'almanac') {
    game.prepare(11, 1, 'almanac');
    const s = game.state;
    for (let i = 0; i < 9; i++) { s.save.stars[`${i}-0`] = 3; s.save.stars[`${i}-1`] = i % 3; }
    s.save.unlocked = 24;
    s.save.relics = Array.from({ length: 17 }, (_, i) => i);
    Object.assign(s.save.stats, { finishes: 14, relicsTotal: 17, mazesDone: 9, threeStars: 9, bestChalk: 64, cleanRuns: 3, fastest: 52 });
    return;
  }
  const mazeIndex = kind === 'finish' ? 5 : 11;
  game.prepare(mazeIndex, 1, kind === 'map' ? 'map' : 'play');
  const s = game.state;
  const sol = s.maze.solution;
  const upto = Math.floor(sol.length * (kind === 'map' ? 0.78 : 0.58));
  s.time = kind === 'finish' ? 83 : 107;
  s.trail = sol.slice(0, upto + 1).map((c) => ({ ...c }));
  s.trail.forEach((c, i) => {
    const idx = c.y * s.maze.w + c.x;
    s.chalk[idx] = 1;
    s.visited[idx] = 4 + (i / Math.max(1, upto)) * (s.time - 12);
  });
  // Lantern spill around the walked way fills the map honestly.
  for (const c of s.trail) {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = c.x + dx, y = c.y + dy;
      if (x < 0 || y < 0 || x >= s.maze.w || y >= s.maze.h) continue;
      const idx = y * s.maze.w + x;
      if (!s.visited[idx]) s.visited[idx] = Math.max(2, s.time - 30 + Math.abs(dx + dy) * 4);
    }
  }
  const at = sol[upto];
  s.player.x = at.x; s.player.y = at.y; s.player.px = at.x; s.player.py = at.y;
  s.player.steps = upto + 37;
  s.player.wrongTurns = 6;
  s.darkness = 38;
  s.score = 1240;
  s.lightRadius = 4.6;
  s.compassUntil = s.time + 10;
  s.inventory = { lantern: 1, oil: 2, chalk: 31, compass: 1, key: 1, flare: 2, bell: 1, ink: 1, boots: 1, salt: 2, rope: 1, mirror: 1 };
  s.maze.gates.forEach((g, i) => { g.open = i === 0; });
  if (s.maze.relicSpots[0]) {
    s.maze.relicSpots[0].taken = true;
    s.relicsFound = [s.relicDefs[0]];
    s.visited[s.maze.relicSpots[0].y * s.maze.w + s.maze.relicSpots[0].x] = s.time - 20;
  }
  s.save.relics = Array.from({ length: 17 }, (_, i) => i);
  s.message = 'Chalk line holding. The compass needle leans toward dawn — two wardens behind.';
  if (kind === 'finish') {
    s.player.x = s.maze.exit.x; s.player.y = s.maze.exit.y;
    s.player.px = s.player.x; s.player.py = s.player.y;
    s.maze.relicSpots.forEach((r) => { r.taken = true; });
    s.relicsFound = [...s.relicDefs];
    s.darkness = 24;
    s.onReachExit();
  }
}

if (shot) stageShot(shot);
else game.prepare(0, 0, 'almanac');
attachInput(canvas, game);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(game.state, dt);
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
