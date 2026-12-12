// Seeded maze generation: recursive-backtracker corridors, a few braided loops,
// locked gates on the true path, relics at dead ends, keys placed before their gate.

export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Walls per cell as a bitmask: 1 north, 2 east, 4 south, 8 west.
export const DIRS = [
  { dx: 0, dy: -1, wall: 1, opposite: 4, name: 'north' },
  { dx: 1, dy: 0, wall: 2, opposite: 8, name: 'east' },
  { dx: 0, dy: 1, wall: 4, opposite: 1, name: 'south' },
  { dx: -1, dy: 0, wall: 8, opposite: 2, name: 'west' },
];

export function generateMaze(mazeDef, depthIndex) {
  const { w, h } = mazeDef;
  const rand = seededRandom(mazeDef.seed * 7 + depthIndex * 131);
  const walls = new Uint8Array(w * h).fill(15);
  const seen = new Uint8Array(w * h);
  const stack = [[0, h - 1]];
  seen[(h - 1) * w] = 1;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const nx = x + d.dx, ny = y + d.dy;
      return nx >= 0 && ny >= 0 && nx < w && ny < h && !seen[ny * w + nx];
    });
    if (!options.length) { stack.pop(); continue; }
    const d = options[Math.floor(rand() * options.length)];
    const nx = x + d.dx, ny = y + d.dy;
    walls[y * w + x] &= ~d.wall;
    walls[ny * w + nx] &= ~d.opposite;
    seen[ny * w + nx] = 1;
    stack.push([nx, ny]);
  }
  // Braid: knock through a few extra walls so loops reward a drawn map.
  const braids = Math.floor(w * h * 0.045);
  for (let i = 0; i < braids; i++) {
    const x = Math.floor(rand() * w), y = Math.floor(rand() * h);
    const d = DIRS[Math.floor(rand() * 4)];
    const nx = x + d.dx, ny = y + d.dy;
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
    walls[y * w + x] &= ~d.wall;
    walls[ny * w + nx] &= ~d.opposite;
  }

  const start = { x: 0, y: h - 1 };
  const dist = bfsDistances(walls, w, h, start, null);
  let exit = start, best = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (dist[y * w + x] > best) { best = dist[y * w + x]; exit = { x, y }; }
  }
  const solution = findPath(walls, w, h, start, exit, null);

  // Locked gates sit on the solution; each key hides in a dead end before its gate.
  const gates = [];
  const deadEnds = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const open = DIRS.filter((d) => !(walls[y * w + x] & d.wall)).length;
    if (open === 1 && !(x === start.x && y === start.y) && !(x === exit.x && y === exit.y)) {
      deadEnds.push({ x, y, d: dist[y * w + x] });
    }
  }
  deadEnds.sort((a, b) => b.d - a.d);
  for (let g = 0; g < mazeDef.gates; g++) {
    const at = solution[Math.floor(solution.length * (0.35 + 0.18 * g))];
    if (at && !gates.some((gate) => gate.x === at.x && gate.y === at.y)) {
      gates.push({ x: at.x, y: at.y, open: false });
    }
  }
  const keys = [];
  for (let g = 0; g < gates.length; g++) {
    const spot = deadEnds.find((c) => !keys.some((k) => k.x === c.x && k.y === c.y)
      && c.d < dist[gates[g].y * w + gates[g].x]);
    if (spot) keys.push({ x: spot.x, y: spot.y, taken: false });
  }
  const relicSpots = deadEnds
    .filter((c) => !keys.some((k) => k.x === c.x && k.y === c.y))
    .slice(0, 2)
    .map((c) => ({ x: c.x, y: c.y, taken: false }));
  const pickups = [];
  const pickupKinds = ['oil', 'chalk', 'flare', 'oil', 'compass', 'bell', 'ink', 'salt'];
  for (let i = 0; i < Math.min(8, deadEnds.length); i++) {
    const c = deadEnds[(i * 3 + 2) % deadEnds.length];
    if (c && !pickups.some((p) => p.x === c.x && p.y === c.y)) {
      pickups.push({ x: c.x, y: c.y, kind: pickupKinds[i % pickupKinds.length], taken: false });
    }
  }
  return { w, h, walls, start, exit, solution, gates, keys, relicSpots, pickups, rand };
}

export function isOpen(maze, x, y, dir, gatesOpen) {
  if (maze.walls[y * maze.w + x] & dir.wall) return false;
  const nx = x + dir.dx, ny = y + dir.dy;
  if (nx < 0 || ny < 0 || nx >= maze.w || ny >= maze.h) return false;
  if (!gatesOpen && maze.gates.some((g) => !g.open && g.x === nx && g.y === ny)) return false;
  return true;
}

export function bfsDistances(walls, w, h, from, gates) {
  const dist = new Int32Array(w * h).fill(-1);
  const queue = [from];
  dist[from.y * w + from.x] = 0;
  while (queue.length) {
    const c = queue.shift();
    for (const d of DIRS) {
      if (walls[c.y * w + c.x] & d.wall) continue;
      const nx = c.x + d.dx, ny = c.y + d.dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || dist[ny * w + nx] >= 0) continue;
      if (gates && gates.some((g) => !g.open && g.x === nx && g.y === ny)) continue;
      dist[ny * w + nx] = dist[c.y * w + c.x] + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

export function findPath(walls, w, h, from, to, gates) {
  const prev = new Map();
  const queue = [from];
  const key = (x, y) => y * w + x;
  prev.set(key(from.x, from.y), null);
  while (queue.length) {
    const c = queue.shift();
    if (c.x === to.x && c.y === to.y) break;
    for (const d of DIRS) {
      if (walls[c.y * w + c.x] & d.wall) continue;
      const nx = c.x + d.dx, ny = c.y + d.dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || prev.has(key(nx, ny))) continue;
      if (gates && gates.some((g) => !g.open && g.x === nx && g.y === ny)) continue;
      prev.set(key(nx, ny), c);
      queue.push({ x: nx, y: ny });
    }
  }
  if (!prev.has(key(to.x, to.y))) return [];
  const path = [];
  let cur = to;
  while (cur) { path.unshift({ x: cur.x, y: cur.y }); cur = prev.get(key(cur.x, cur.y)); }
  return path;
}
