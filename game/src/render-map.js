// The map that fills as you go: a parchment minimap in the HUD and the full
// chart (M) with its legend. Chalk stays white, ink stays blue, memory fades.

import { LAYOUT, cellFade } from './render-maze.js';

export function drawMinimap(ctx, state, x, y, w, h, now) {
  const { maze } = state;
  ctx.fillStyle = '#e8d9b0';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 2;
  ctx.stroke();
  const cell = Math.min((w - 16) / maze.w, (h - 34) / maze.h);
  const ox = x + (w - cell * maze.w) / 2;
  const oy = y + 26 + (h - 34 - cell * maze.h) / 2;
  ctx.fillStyle = '#5a4326';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('MAP — fills as you walk, fades behind you', x + 12, y + 19);
  drawMapCells(ctx, state, ox, oy, cell, now);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

export function drawFullMap(ctx, state, now) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#141126';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  const { maze } = state;
  ctx.fillStyle = '#e8d9b0';
  roundRect(ctx, 36, 36, 880, 728, 16);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#4a3517';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Chart of ${state.mazeDef.name}`, 64, 88);
  ctx.font = '19px Georgia, serif';
  ctx.fillText(`${state.depth.name} · mapped ${state.mapPct()}% · chalk holds, memory fades`, 64, 118);
  const cell = Math.min(824 / maze.w, 600 / maze.h);
  const ox = 64 + (824 - cell * maze.w) / 2;
  const oy = 140 + (600 - cell * maze.h) / 2;
  drawMapCells(ctx, state, ox, oy, cell, now);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Legend: every mark on the chart, named.
  const lx = 948;
  ctx.fillStyle = '#f4ecd8';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('Legend', lx, 88);
  const rows = [
    ['#fff6d8', '☀', 'Dawn door (exit)'],
    ['#2e6f8e', '✦', 'You, the keeper'],
    ['#ffffff', '✎', 'Moon-chalk line (never fades)'],
    ['#8fd0ff', '✒', 'Inked corridor (never fades)'],
    ['#c9a86a', '▦', 'Remembered corridor (fading)'],
    ['#3a2c18', '▦', 'Unwalked dark'],
    ['#baffdf', '◆', 'Relic at a dead end'],
    ['#e8c15a', '⚿', 'Brass key / locked gate'],
    ['#ff5c5c', '●', 'Warden on patrol'],
  ];
  ctx.font = '19px Georgia, serif';
  rows.forEach(([color, glyph, label], i) => {
    const ry = 132 + i * 44;
    ctx.fillStyle = color;
    ctx.font = '24px Georgia, serif';
    ctx.fillText(glyph, lx, ry);
    ctx.fillStyle = '#e8e2d0';
    ctx.font = '19px Georgia, serif';
    ctx.fillText(label, lx + 38, ry);
  });
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`Time ${state.clock()} · Steps ${state.player.steps}`, lx, 560);
  ctx.fillText(`Darkness ${Math.round(state.darkness)}% · Score ${state.score}`, lx, 592);
  ctx.fillStyle = '#b8b0d8';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('M / Esc — back to the corridors', lx, 640);
  ctx.fillText('Click a corridor to walk the drawn way', lx, 668);
}

function drawMapCells(ctx, state, ox, oy, cell, now) {
  const { maze, player } = state;
  for (let y = 0; y < maze.h; y++) {
    for (let x = 0; x < maze.w; x++) {
      const idx = y * maze.w + x;
      const px = ox + x * cell, py = oy + y * cell;
      if (state.chalk[idx]) ctx.fillStyle = '#ffffff';
      else if (state.inked[idx]) ctx.fillStyle = '#8fd0ff';
      else if (state.visited[idx] > 0) {
        const fade = cellFade(state, idx, now);
        ctx.fillStyle = `rgba(122,90,44,${(0.95 - fade * 0.75).toFixed(2)})`;
      } else ctx.fillStyle = 'rgba(58,44,24,0.55)';
      ctx.fillRect(px, py, cell - 0.5, cell - 0.5);
    }
  }
  // Walls on the chart, only where the keeper has actually been.
  ctx.strokeStyle = '#4a3517';
  ctx.lineWidth = Math.max(1, cell * 0.14);
  ctx.beginPath();
  for (let y = 0; y < maze.h; y++) {
    for (let x = 0; x < maze.w; x++) {
      if (!state.visited[y * maze.w + x]) continue;
      const walls = maze.walls[y * maze.w + x];
      const px = ox + x * cell, py = oy + y * cell;
      if (walls & 1) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (walls & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      if (walls & 4) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (walls & 2) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
    }
  }
  ctx.stroke();
  // Marks: exit sun, relics, keys, wardens, keeper.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const mark = (cx, cy, glyph, color, scale = 1) => {
    ctx.fillStyle = color;
    ctx.font = `bold ${Math.max(9, cell * scale)}px Georgia, serif`;
    ctx.fillText(glyph, ox + (cx + 0.5) * cell, oy + (cy + 0.5) * cell);
  };
  mark(maze.exit.x, maze.exit.y, '☀', '#ff9d2e', 1.25);
  maze.relicSpots.forEach((r) => { if (!r.taken && state.visited[r.y * maze.w + r.x]) mark(r.x, r.y, '◆', '#0d7a55'); });
  maze.keys.forEach((k) => { if (!k.taken && state.visited[k.y * maze.w + k.x]) mark(k.x, k.y, '⚿', '#8a6a00'); });
  maze.gates.forEach((g) => { if (!g.open) mark(g.x, g.y, '▦', '#8a2c2c'); });
  state.wardens.forEach((w) => mark(w.x, w.y, '●', '#c22e2e', 0.8));
  mark(player.x, player.y, '✦', '#1d4a61', 1.3);
  ctx.textBaseline = 'alphabetic';
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
