// The lantern keeper: smooth cell-to-cell walking, click-to-walk pathfinding,
// chalk marking, wrong-turn cost, and every pickup the corridors offer.

import { DIRS, findPath, isOpen } from './maze-gen.js';
import { sfx } from './audio.js';

export function createPlayer(maze) {
  return {
    x: maze.start.x, y: maze.start.y,
    px: maze.start.x, py: maze.start.y,
    facing: 0, moving: null, queue: [], path: [],
    steps: 0, wrongTurns: 0, chalkOn: true, speedBoost: 0,
  };
}

export function tryStep(state, dirIndex) {
  const { maze, player } = state;
  if (player.moving || state.finished) { player.queue.push(dirIndex); return; }
  const dir = DIRS[dirIndex];
  player.facing = dirIndex;
  const nx = player.x + dir.dx, ny = player.y + dir.dy;
  const gate = maze.gates.find((g) => !g.open && g.x === nx && g.y === ny);
  if (gate && state.inventory.key > 0) {
    gate.open = true;
    state.inventory.key--;
    state.message = 'The brass key turns. The gate sighs open.';
    sfx.gate();
  }
  if (!isOpen(maze, player.x, player.y, dir, false)) {
    state.message = gate ? 'Locked. A brass key hides in a dead end.' : 'Stone. The wall does not care.';
    state.bump = 0.18;
    return;
  }
  player.moving = { fromX: player.x, fromY: player.y, toX: nx, toY: ny, t: 0 };
  player.x = nx; player.y = ny;
  player.steps++;
  sfx.step();
  arriveCell(state);
}

export function walkTo(state, tx, ty) {
  const { maze, player } = state;
  const path = findPath(maze.walls, maze.w, maze.h, player, { x: tx, y: ty }, maze.gates);
  if (path.length < 2) return;
  player.path = path.slice(1);
  state.message = `Walking the drawn way: ${player.path.length} steps.`;
}

export function updatePlayer(state, dt) {
  const player = state.player;
  if (player.speedBoost > 0) player.speedBoost -= dt;
  if (!player.moving && player.queue.length) {
    tryStep(state, player.queue.shift());
  }
  if (!player.moving && player.path.length) {
    const next = player.path[0];
    const dirIndex = DIRS.findIndex((d) => player.x + d.dx === next.x && player.y + d.dy === next.y);
    if (dirIndex >= 0) { player.path.shift(); tryStep(state, dirIndex); }
    else player.path = [];
  }
  if (player.moving) {
    const speed = player.speedBoost > 0 ? 9 : 6.2;
    player.moving.t += dt * speed;
    const t = Math.min(1, player.moving.t);
    player.px = player.moving.fromX + (player.moving.toX - player.moving.fromX) * t;
    player.py = player.moving.fromY + (player.moving.toY - player.moving.fromY) * t;
    if (t >= 1) player.moving = null;
  } else {
    player.px = player.x; player.py = player.y;
  }
}

function arriveCell(state) {
  const { maze, player } = state;
  const idx = player.y * maze.w + player.x;
  const firstVisit = state.visited[idx] === 0;
  state.visited[idx] = state.time;
  state.seenCount = state.visited.reduce((n, v) => n + (v > 0 ? 1 : 0), 0);
  if (player.chalkOn && state.inventory.chalk > 0 && !state.chalk[idx]) {
    state.chalk[idx] = 1;
    state.inventory.chalk--;
    state.chalkCells++;
    if (state.chalkCells % 6 === 0) sfx.chalk();
  }
  // A dead end that holds nothing is a wrong turn, and wrong turns feed the dark.
  const openCount = DIRS.filter((d) => !(maze.walls[idx] & d.wall)).length;
  const hasPrize = maze.relicSpots.some((r) => !r.taken && r.x === player.x && r.y === player.y)
    || maze.keys.some((k) => !k.taken && k.x === player.x && k.y === player.y)
    || maze.pickups.some((p) => !p.taken && p.x === player.x && p.y === player.y);
  if (firstVisit && openCount === 1 && !hasPrize
    && !(player.x === maze.exit.x && player.y === maze.exit.y)) {
    player.wrongTurns++;
    state.darkness = Math.min(100, state.darkness + 4);
    state.message = 'A dead end. The dark behind you thickens (+4%).';
    sfx.wrongTurn();
  }
  for (const relic of maze.relicSpots) {
    if (!relic.taken && relic.x === player.x && relic.y === player.y) {
      relic.taken = true;
      const def = state.relicDefs[maze.relicSpots.indexOf(relic)];
      state.relicsFound.push(def);
      state.score += def.value;
      state.message = `Relic: ${def.name} (+${def.value}). ${def.story}`;
      sfx.relic();
    }
  }
  for (const key of maze.keys) {
    if (!key.taken && key.x === player.x && key.y === player.y) {
      key.taken = true;
      state.inventory.key++;
      state.message = 'A brass key, still warm. A gate somewhere is waiting.';
      sfx.key();
    }
  }
  for (const pickup of maze.pickups) {
    if (!pickup.taken && pickup.x === player.x && pickup.y === player.y) {
      pickup.taken = true;
      state.inventory[pickup.kind] = (state.inventory[pickup.kind] || 0) + (pickup.kind === 'chalk' ? 12 : 1);
      state.message = `Picked up: ${pickup.kind}. The corridors provide.`;
      sfx.pickup();
    }
  }
  if (player.x === maze.exit.x && player.y === maze.exit.y) state.onReachExit();
}
