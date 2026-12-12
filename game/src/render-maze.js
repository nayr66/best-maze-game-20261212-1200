// Drawing the maze itself: stone walls that read at a glance, the lantern's
// circle of light, chalk lines the dark cannot eat, gates, relics and wardens.

export const LAYOUT = {
  W: 1280, H: 800,
  mazeX: 24, mazeY: 92, mazeW: 844, mazeH: 684,
  panelX: 888, panelW: 368,
};

export function mazeView(maze) {
  const cell = Math.min(LAYOUT.mazeW / maze.w, LAYOUT.mazeH / maze.h);
  return {
    cell,
    ox: LAYOUT.mazeX + (LAYOUT.mazeW - cell * maze.w) / 2,
    oy: LAYOUT.mazeY + (LAYOUT.mazeH - cell * maze.h) / 2,
  };
}

export function drawMaze(ctx, state, now) {
  const { maze, player } = state;
  const view = mazeView(maze);
  state.view = view;
  const { cell, ox, oy } = view;
  const hue = state.mazeDef.hue;

  // Floor: worn flagstones, warmer inside the lantern's reach.
  for (let y = 0; y < maze.h; y++) {
    for (let x = 0; x < maze.w; x++) {
      const idx = y * maze.w + x;
      const seen = state.visited[idx] > 0;
      const fade = cellFade(state, idx, now);
      const checker = (x + y) % 2 === 0;
      const light = seen ? 26 - fade * 14 : 13;
      ctx.fillStyle = `hsl(${hue} 32% ${checker ? light : light - 3}%)`;
      ctx.fillRect(ox + x * cell, oy + y * cell, cell + 0.5, cell + 0.5);
    }
  }

  // Chalk trail: bright moon-white dashes that never fade.
  ctx.strokeStyle = 'rgba(244,241,230,0.95)';
  ctx.lineWidth = Math.max(2, cell * 0.09);
  ctx.setLineDash([cell * 0.28, cell * 0.18]);
  ctx.beginPath();
  let started = false;
  for (const step of state.trail) {
    const cx = ox + (step.x + 0.5) * cell, cy = oy + (step.y + 0.5) * cell;
    if (!started) { ctx.moveTo(cx, cy); started = true; } else ctx.lineTo(cx, cy);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  drawPickups(ctx, state, view, now);
  drawExitGate(ctx, state, view, now);
  drawGates(ctx, state, view);
  drawWalls(ctx, state, view);
  for (const warden of state.wardens) drawWarden(ctx, state, view, warden, now);
  if (state.decoy) drawDecoy(ctx, state, view, now);
  drawKeeper(ctx, state, view, now);
  drawDarkness(ctx, state, view, now);
  // The dawn door's beacon and label always pierce the fog.
  drawExitGate(ctx, state, view, now);
  drawCompassArrow(ctx, state, view, now);
}

// How far the dark has eaten a remembered cell: 0 fresh, 1 forgotten.
// Chalked and inked cells are exempt — that is the whole game.
export function cellFade(state, idx, now) {
  if (state.chalk[idx] || state.inked[idx]) return 0;
  const at = state.visited[idx];
  if (!at) return 1;
  const age = state.time - at;
  return Math.min(1, Math.max(0, (age - 18) / 55));
}

function drawWalls(ctx, state, view) {
  const { maze } = state;
  const { cell, ox, oy } = view;
  ctx.lineCap = 'round';
  // Stone shadow pass, then the lit cap, so corridors read instantly.
  for (const [color, width, dy] of [['#0b0e1a', cell * 0.30, cell * 0.06], [`hsl(${state.mazeDef.hue} 38% 52%)`, cell * 0.22, 0]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(3, width);
    ctx.beginPath();
    for (let y = 0; y < maze.h; y++) {
      for (let x = 0; x < maze.w; x++) {
        const walls = maze.walls[y * maze.w + x];
        const px = ox + x * cell, py = oy + y * cell + dy;
        if (walls & 1) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
        if (walls & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
        if (y === maze.h - 1 && (walls & 4)) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
        if (x === maze.w - 1 && (walls & 2)) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
      }
    }
    ctx.stroke();
  }
}

function drawExitGate(ctx, state, view, now) {
  const { maze } = state;
  const { cell, ox, oy } = view;
  const cx = ox + (maze.exit.x + 0.5) * cell;
  const cy = oy + (maze.exit.y + 0.5) * cell;
  const pulse = 0.75 + 0.25 * Math.sin(now / 380);
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 2.6 * pulse);
  glow.addColorStop(0, 'rgba(255,214,120,0.85)');
  glow.addColorStop(0.45, 'rgba(255,170,60,0.35)');
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - cell * 3, cy - cell * 3, cell * 6, cell * 6);
  // The dawn door itself: an arch of light with a sun disc.
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(cx, cy + cell * 0.34, cell * 0.34, Math.PI, 0);
  ctx.lineTo(cx + cell * 0.34, cy + cell * 0.42);
  ctx.lineTo(cx - cell * 0.34, cy + cell * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff9d2e';
  ctx.beginPath();
  ctx.arc(cx, cy + cell * 0.12, cell * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.font = `bold ${Math.max(11, cell * 0.34)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('EXIT · DAWN DOOR', cx, cy - cell * 0.52);
}

function drawGates(ctx, state, view) {
  const { cell, ox, oy } = view;
  for (const gate of state.maze.gates) {
    if (gate.open) continue;
    const px = ox + gate.x * cell, py = oy + gate.y * cell;
    ctx.fillStyle = 'rgba(40,26,14,0.92)';
    ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
    ctx.strokeStyle = '#e8c15a';
    ctx.lineWidth = Math.max(2, cell * 0.07);
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(px + (cell * i) / 4, py + 3);
      ctx.lineTo(px + (cell * i) / 4, py + cell - 3);
      ctx.stroke();
    }
    ctx.fillStyle = '#e8c15a';
    ctx.beginPath();
    ctx.arc(px + cell / 2, py + cell / 2, cell * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPickups(ctx, state, view, now) {
  const { cell, ox, oy } = view;
  const bob = Math.sin(now / 420) * cell * 0.05;
  const glyphs = { oil: ['◍', '#ffb84d'], chalk: ['✎', '#f4f1e6'], flare: ['✺', '#ff8a5c'], compass: ['➤', '#7ae0c3'], bell: ['♪', '#c9b8ff'], ink: ['✒', '#8fd0ff'], salt: ['∴', '#ffffff'] };
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of state.maze.pickups) {
    if (p.taken) continue;
    const [glyph, color] = glyphs[p.kind] || ['•', '#fff'];
    ctx.fillStyle = color;
    ctx.font = `${cell * 0.52}px Georgia, serif`;
    ctx.fillText(glyph, ox + (p.x + 0.5) * cell, oy + (p.y + 0.5) * cell + bob);
  }
  for (const key of state.maze.keys) {
    if (key.taken) continue;
    ctx.fillStyle = '#e8c15a';
    ctx.font = `${cell * 0.6}px Georgia, serif`;
    ctx.fillText('⚿', ox + (key.x + 0.5) * cell, oy + (key.y + 0.5) * cell + bob);
  }
  state.maze.relicSpots.forEach((relic, i) => {
    if (relic.taken) return;
    const cx = ox + (relic.x + 0.5) * cell, cy = oy + (relic.y + 0.5) * cell + bob;
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, cell * 0.8);
    glow.addColorStop(0, 'rgba(122,224,195,0.8)');
    glow.addColorStop(1, 'rgba(122,224,195,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - cell, cy - cell, cell * 2, cell * 2);
    ctx.fillStyle = '#baffdf';
    ctx.font = `${cell * 0.58}px Georgia, serif`;
    ctx.fillText('◆', cx, cy);
    ctx.fillStyle = '#dffef0';
    ctx.font = `bold ${Math.max(9, cell * 0.26)}px Georgia, serif`;
    ctx.fillText(state.relicDefs[i].name.split(' ').pop().toUpperCase(), cx, cy + cell * 0.48);
  });
  ctx.textBaseline = 'alphabetic';
}

function drawKeeper(ctx, state, view, now) {
  const { player } = state;
  const { cell, ox, oy } = view;
  const cx = ox + (player.px + 0.5) * cell;
  const cy = oy + (player.py + 0.5) * cell;
  const bob = player.moving ? Math.abs(Math.sin(now / 90)) * cell * 0.05 : 0;
  // Cloak
  ctx.fillStyle = '#2e6f8e';
  ctx.beginPath();
  ctx.moveTo(cx, cy - cell * 0.42 - bob);
  ctx.quadraticCurveTo(cx + cell * 0.34, cy + cell * 0.1, cx + cell * 0.26, cy + cell * 0.44);
  ctx.lineTo(cx - cell * 0.26, cy + cell * 0.44);
  ctx.quadraticCurveTo(cx - cell * 0.34, cy + cell * 0.1, cx, cy - cell * 0.42 - bob);
  ctx.fill();
  // Hood and face
  ctx.fillStyle = '#f2c99a';
  ctx.beginPath();
  ctx.arc(cx, cy - cell * 0.2 - bob, cell * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1d4a61';
  ctx.lineWidth = cell * 0.09;
  ctx.beginPath();
  ctx.arc(cx, cy - cell * 0.22 - bob, cell * 0.22, Math.PI * 0.95, Math.PI * 2.05);
  ctx.stroke();
  // The lantern, held ahead, flame alive
  const lx = cx + cell * 0.34, ly = cy + cell * 0.08 - bob;
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = Math.max(2, cell * 0.06);
  ctx.strokeRect(lx - cell * 0.11, ly - cell * 0.15, cell * 0.22, cell * 0.3);
  const flame = 0.8 + 0.2 * Math.sin(now / 130);
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath();
  ctx.ellipse(lx, ly, cell * 0.07 * flame, cell * 0.11 * flame, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawWarden(ctx, state, view, warden, now) {
  const { cell, ox, oy } = view;
  const cx = ox + (warden.px + 0.5) * cell;
  const cy = oy + (warden.py + 0.5) * cell;
  const sway = Math.sin(now / 600 + warden.x) * cell * 0.05;
  ctx.fillStyle = 'rgba(12,10,26,0.94)';
  ctx.beginPath();
  ctx.moveTo(cx + sway, cy - cell * 0.52);
  ctx.quadraticCurveTo(cx + cell * 0.36, cy, cx + cell * 0.3, cy + cell * 0.48);
  ctx.lineTo(cx + cell * 0.12, cy + cell * 0.34);
  ctx.lineTo(cx, cy + cell * 0.48);
  ctx.lineTo(cx - cell * 0.12, cy + cell * 0.34);
  ctx.lineTo(cx - cell * 0.3, cy + cell * 0.48);
  ctx.quadraticCurveTo(cx - cell * 0.36, cy, cx + sway, cy - cell * 0.52);
  ctx.fill();
  ctx.fillStyle = warden.frozen > 0 ? '#8fd0ff' : warden.def.eye;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + sway + side * cell * 0.11, cy - cell * 0.26, cell * 0.055, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(230,225,255,0.92)';
  ctx.font = `bold ${Math.max(9, cell * 0.24)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(warden.def.name.replace('The ', '').toUpperCase(), cx, cy - cell * 0.62);
}

function drawDecoy(ctx, state, view, now) {
  const { cell, ox, oy } = view;
  const cx = ox + (state.decoy.x + 0.5) * cell;
  const cy = oy + (state.decoy.y + 0.5) * cell;
  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, cell * 1.6);
  glow.addColorStop(0, 'rgba(191,232,255,0.75)');
  glow.addColorStop(1, 'rgba(191,232,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - cell * 2, cy - cell * 2, cell * 4, cell * 4);
  ctx.fillStyle = '#dff3ff';
  ctx.font = `${cell * 0.5}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('◇', cx, cy + cell * 0.18);
}

function drawDarkness(ctx, state, view, now) {
  const { maze, player } = state;
  const { cell, ox, oy } = view;
  // Per-cell fog: unseen is near-black, remembered fades, chalk/ink stay true.
  for (let y = 0; y < maze.h; y++) {
    for (let x = 0; x < maze.w; x++) {
      const idx = y * maze.w + x;
      const dist = Math.hypot(x - player.px, y - player.py);
      if (dist < state.lightRadius * 0.72) continue;
      let alpha;
      if (state.visited[idx] > 0) alpha = 0.14 + cellFade(state, idx, now) * 0.5;
      else alpha = 0.68;
      if (state.flareUntil > state.time && dist < state.lightRadius * 2.4) alpha *= 0.35;
      // The dawn door's beacon always pierces the fog a little.
      const exitDist = Math.hypot(x - maze.exit.x, y - maze.exit.y);
      if (exitDist < 2.2) alpha *= 0.25;
      ctx.fillStyle = `rgba(4,5,16,${alpha.toFixed(3)})`;
      ctx.fillRect(ox + x * cell, oy + y * cell, cell + 0.5, cell + 0.5);
    }
  }
  // Lantern halo over everything.
  const cx = ox + (player.px + 0.5) * cell;
  const cy = oy + (player.py + 0.5) * cell;
  const r = state.lightRadius * cell;
  const halo = ctx.createRadialGradient(cx, cy, cell * 0.4, cx, cy, r);
  halo.addColorStop(0, 'rgba(255,196,96,0.30)');
  halo.addColorStop(0.7, 'rgba(255,170,70,0.10)');
  halo.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // Vignette: the dark fills in behind you, literally, at the frame's edges.
  const vig = ctx.createRadialGradient(cx, cy, r * 0.9, cx, cy, Math.max(LAYOUT.W, LAYOUT.H) * 0.72);
  vig.addColorStop(0, 'rgba(2,3,10,0)');
  vig.addColorStop(1, `rgba(2,3,10,${0.35 + state.darkness / 220})`);
  ctx.fillStyle = vig;
  ctx.fillRect(LAYOUT.mazeX, LAYOUT.mazeY, LAYOUT.mazeW, LAYOUT.mazeH);
}

function drawCompassArrow(ctx, state, view, now) {
  if (state.compassUntil <= state.time) return;
  const { maze, player } = state;
  const { cell, ox, oy } = view;
  const cx = ox + (player.px + 0.5) * cell;
  const cy = oy + (player.py + 0.5) * cell;
  const angle = Math.atan2(maze.exit.y - player.py, maze.exit.x - player.px);
  ctx.save();
  ctx.translate(cx, cy - cell * 0.85);
  ctx.rotate(angle);
  ctx.fillStyle = '#7ae0c3';
  ctx.beginPath();
  ctx.moveTo(cell * 0.34, 0);
  ctx.lineTo(-cell * 0.2, -cell * 0.16);
  ctx.lineTo(-cell * 0.2, cell * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#baffdf';
  ctx.font = `bold ${Math.max(10, cell * 0.28)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('DAWN →', cx, cy - cell * 1.25);
}
