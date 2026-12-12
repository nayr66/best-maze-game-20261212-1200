// The 8 wardens: tall things that patrol the corridors and hunt your light.
// Each has a name, a colour of eye, a patrol habit and a temper.

import { DIRS, findPath } from './maze-gen.js';

export const WARDENS = [
  { name: 'The Tollkeeper', eye: '#ff5c5c', speed: 1.0, temper: 'patrols the true path' },
  { name: 'Mother Gloam', eye: '#c9b8ff', speed: 0.9, temper: 'drifts toward chalk lines' },
  { name: 'The Bellman', eye: '#ffd27a', speed: 1.05, temper: 'hunts the sound of running' },
  { name: 'Sister Salt', eye: '#ffffff', speed: 0.95, temper: 'guards the relic dead ends' },
  { name: 'The Inkdrinker', eye: '#8fd0ff', speed: 1.1, temper: 'eats inked map, cell by cell' },
  { name: 'Old Copperbone', eye: '#ffb84d', speed: 0.85, temper: 'slow, patient, never blinks' },
  { name: 'The Velvet Maw', eye: '#ff8ad8', speed: 1.15, temper: 'fast in the dark, shy of flares' },
  { name: 'Keeper of the Fall', eye: '#7ae0c3', speed: 1.2, temper: 'knows every corridor by heart' },
];

export function spawnWardens(maze, count, rand) {
  const wardens = [];
  for (let i = 0; i < count; i++) {
    const at = maze.solution[Math.floor(maze.solution.length * (0.45 + 0.5 * (i / Math.max(1, count))))]
      || { x: maze.w - 1, y: 0 };
    wardens.push({
      def: WARDENS[i % WARDENS.length],
      x: at.x, y: at.y, px: at.x, py: at.y,
      path: [], stepAt: rand() * 0.6, frozen: 0, decoyed: 0,
    });
  }
  return wardens;
}

export function updateWardens(state, dt) {
  const { maze, player } = state;
  for (const warden of state.wardens) {
    if (warden.frozen > 0) { warden.frozen -= dt; continue; }
    warden.stepAt -= dt * warden.def.speed * state.depth.wardenSpeed;
    // Smooth glide between cells so the screenshot shows motion, not teleporting.
    warden.px += (warden.x - warden.px) * Math.min(1, dt * 6);
    warden.py += (warden.y - warden.py) * Math.min(1, dt * 6);
    if (warden.stepAt > 0) continue;
    warden.stepAt = 0.55;
    const target = wardenTarget(state, warden);
    const path = findPath(maze.walls, maze.w, maze.h, warden, target, maze.gates);
    if (path.length > 1) { warden.x = path[1].x; warden.y = path[1].y; }
    else {
      const open = DIRS.filter((d) => !(maze.walls[warden.y * maze.w + warden.x] & d.wall));
      if (open.length) {
        const d = open[Math.floor(state.rand() * open.length)];
        warden.x += d.dx; warden.y += d.dy;
      }
    }
    if (warden.x === player.x && warden.y === player.y && !state.finished) {
      state.onWardenCatch(warden);
    }
  }
}

function wardenTarget(state, warden) {
  const { maze, player } = state;
  if (warden.decoyed > 0 && state.decoy) return state.decoy;
  const near = Math.abs(warden.x - player.x) + Math.abs(warden.y - player.y) <= 7;
  if (near && state.darkness < 92) return { x: player.x, y: player.y };
  if (!warden.patrol || (warden.x === warden.patrol.x && warden.y === warden.patrol.y)) {
    const i = Math.floor(state.rand() * maze.solution.length);
    warden.patrol = maze.solution[i];
  }
  return warden.patrol;
}
