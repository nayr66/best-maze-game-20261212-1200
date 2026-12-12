// The frame around the maze: title bar, the timed-and-counted HUD panel with
// the darkness meter and tool belt, the almanac of 24 mazes, the finish card.

import { LAYOUT } from './render-maze.js';
import { drawMinimap, roundRect } from './render-map.js';
import { TOOLS } from './tools-data.js';
import { MAZES, DEPTHS, chamberName } from './levels-data.js';
import { GOALS, goalDone } from './goals-data.js';

export function drawBackdrop(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, LAYOUT.H);
  grad.addColorStop(0, '#171233');
  grad.addColorStop(0.6, '#100d26');
  grad.addColorStop(1, '#0a0818');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
}

export function drawTitleBar(ctx, state) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('LANTERNFALL', 24, 44);
  ctx.fillStyle = '#cfc6f2';
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText('the dark fills in behind you — chalk the way home', 296, 44);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f4ecd8';
  ctx.font = 'bold 22px Georgia, serif';
  const chamber = chamberName(state.mazeIndex, state.progressFraction());
  ctx.fillText(`${state.mazeIndex + 1}/24 · ${state.mazeDef.name} · ${chamber}`, 1256, 36);
  ctx.fillStyle = '#9d94c9';
  ctx.font = '17px Georgia, serif';
  ctx.fillText(`${state.depth.name} · par ${state.mazeDef.par}s · WASD/click to walk · M map · Tab almanac`, 1256, 62);
  ctx.textAlign = 'left';
}

export function drawSidePanel(ctx, state, now) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const x = LAYOUT.panelX, w = LAYOUT.panelW;
  ctx.fillStyle = 'rgba(24,20,52,0.92)';
  roundRect(ctx, x, 92, w, 684, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,122,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Timed and counted, big enough to read across the room.
  const stats = [
    ['TIME', state.clock(), `par ${state.mazeDef.par}s`],
    ['STEPS', String(state.player.steps), `${state.player.wrongTurns} wrong turns`],
    ['SCORE', String(state.score), `x${state.depth.scoreMul} depth`],
  ];
  stats.forEach(([label, value, sub], i) => {
    const sx = x + 18 + i * 118;
    ctx.fillStyle = '#9d94c9';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(label, sx, 122);
    ctx.fillStyle = '#fff6d8';
    ctx.font = 'bold 32px Georgia, serif';
    ctx.fillText(value, sx, 156);
    ctx.fillStyle = '#b8b0d8';
    ctx.font = '14px Georgia, serif';
    ctx.fillText(sub, sx, 176);
  });

  // The darkness meter: wrong turns and dawdling feed it, oil starves it.
  ctx.fillStyle = '#9d94c9';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('DARKNESS — fills in behind you', x + 18, 206);
  ctx.fillStyle = '#241d4a';
  roundRect(ctx, x + 18, 214, w - 36, 22, 8);
  ctx.fill();
  const darkW = (w - 36) * Math.min(1, state.darkness / 100);
  const darkGrad = ctx.createLinearGradient(x + 18, 0, x + w - 18, 0);
  darkGrad.addColorStop(0, '#7a5cff');
  darkGrad.addColorStop(1, '#ff5c7a');
  ctx.fillStyle = darkGrad;
  if (darkW > 4) { roundRect(ctx, x + 18, 214, darkW, 22, 8); ctx.fill(); }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(state.darkness)}%`, x + w / 2, 231);
  ctx.textAlign = 'left';

  drawMinimap(ctx, state, x + 14, 248, w - 28, 196, now);

  // Relics: two per maze, named, counted.
  ctx.fillStyle = '#9d94c9';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(`RELICS ${state.relicsFound.length}/2 in this maze · ${state.save.relics.length}/48 kept`, x + 18, 472);
  state.relicDefs.forEach((relic, i) => {
    const found = state.relicsFound.some((r) => r.id === relic.id);
    ctx.fillStyle = found ? '#baffdf' : '#6f679e';
    ctx.font = '17px Georgia, serif';
    ctx.fillText(`${found ? '◆' : '◇'} ${relic.name} · ${relic.value} pts`, x + 18, 496 + i * 24);
  });

  // The tool belt: 12 tools, counts never hidden.
  ctx.fillStyle = '#9d94c9';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('KEEPER\'S TOOLS — number key to use', x + 18, 556);
  TOOLS.forEach((tool, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const tx = x + 16 + col * 88, ty = 566 + row * 52;
    const count = state.inventory[tool.id] || 0;
    ctx.fillStyle = count > 0 ? 'rgba(46,38,92,0.95)' : 'rgba(30,26,58,0.7)';
    roundRect(ctx, tx, ty, 82, 46, 8);
    ctx.fill();
    ctx.strokeStyle = count > 0 ? 'rgba(255,210,122,0.45)' : 'rgba(120,112,170,0.3)';
    ctx.stroke();
    ctx.fillStyle = tool.color;
    ctx.font = '20px Georgia, serif';
    ctx.fillText(tool.glyph, tx + 8, ty + 24);
    ctx.fillStyle = '#fff6d8';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(`x${count}`, tx + 76, ty + 24);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#b8b0d8';
    ctx.font = '11.5px Georgia, serif';
    ctx.fillText(tool.key === '—' ? tool.name.split(' ').pop() : `${tool.key} ${tool.name.split(' ').pop()}`, tx + 8, ty + 40);
  });

  // The keeper's notebook line: what just happened, in plain words.
  ctx.fillStyle = 'rgba(255,210,122,0.12)';
  roundRect(ctx, x + 14, 728, w - 28, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'italic 16px Georgia, serif';
  wrapText(ctx, state.message, x + 26, 744, w - 52, 19, 2);
}

export function drawAlmanac(ctx, state) {
  drawBackdrop(ctx, state);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('LANTERNFALL', 40, 64);
  ctx.fillStyle = '#cfc6f2';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('24 mazes x 3 depths = 72 runs · 12 tools · 96 named chambers · 48 relics · 60 goals · 8 wardens', 40, 96);
  ctx.fillStyle = '#f4ecd8';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('The dark fills in behind you. Chalk the way home, or the map forgets.', 40, 126);

  // 24 maze cards in a 6x4 atlas, stars and locks honest.
  MAZES.forEach((maze, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const cx = 40 + col * 148, cy = 146 + row * 104;
    const selected = i === state.mazeIndex;
    const locked = i + 1 > state.save.unlocked && !state.shotMode;
    ctx.fillStyle = selected ? 'rgba(92,70,24,0.95)' : 'rgba(30,26,62,0.92)';
    roundRect(ctx, cx, cy, 138, 94, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd27a' : 'rgba(157,148,201,0.4)';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    ctx.fillStyle = `hsl(${maze.hue} 55% 62%)`;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(`${i + 1}. ${maze.name}`, cx + 10, cy + 24, 120);
    ctx.fillStyle = '#b8b0d8';
    ctx.font = '13.5px Georgia, serif';
    ctx.fillText(`${maze.w}x${maze.h} · par ${maze.par}s`, cx + 10, cy + 44);
    ctx.fillText(`${maze.gates} gates · ${maze.wardens} wardens`, cx + 10, cy + 62);
    const stars = [0, 1, 2].map((d) => state.save.stars[`${i}-${d}`] || 0);
    ctx.fillStyle = '#ffd27a';
    ctx.font = '15px Georgia, serif';
    ctx.fillText(locked ? '🔒 locked' : stars.map((s) => '★'.repeat(s) + '☆'.repeat(3 - s)).join(' '), cx + 10, cy + 84);
  });

  // Depth picker and the goal ledger beside the atlas.
  const gx = 948;
  ctx.fillStyle = '#f4ecd8';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Depth of dark', gx, 166);
  DEPTHS.forEach((depth, i) => {
    const dy = 180 + i * 64;
    ctx.fillStyle = i === state.depthIndex ? 'rgba(92,70,24,0.95)' : 'rgba(30,26,62,0.92)';
    roundRect(ctx, gx, dy, 292, 56, 10);
    ctx.fill();
    ctx.strokeStyle = i === state.depthIndex ? '#ffd27a' : 'rgba(157,148,201,0.4)';
    ctx.stroke();
    ctx.fillStyle = '#fff6d8';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(`${depth.name} · score x${depth.scoreMul}`, gx + 14, dy + 24);
    ctx.fillStyle = '#b8b0d8';
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillText(depth.blurb, gx + 14, dy + 44);
  });
  const doneCount = GOALS.filter((_, i) => goalDone(i, state.save.stats)).length;
  ctx.fillStyle = '#f4ecd8';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`Keeper's goals ${doneCount}/60`, gx, 416);
  ctx.font = '15px Georgia, serif';
  GOALS.slice(0, 9).forEach((goal, i) => {
    const done = goalDone(i, state.save.stats);
    ctx.fillStyle = done ? '#baffdf' : '#9d94c9';
    ctx.fillText(`${done ? '✓' : '○'} ${goal}`, gx, 444 + i * 26, 296);
  });
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('←→ maze · ↑↓ depth · Enter: descend', 40, 596);
  ctx.fillStyle = '#b8b0d8';
  ctx.font = '17px Georgia, serif';
  ctx.fillText('WASD/arrows walk · click a corridor to pathfind · C chalk on/off · 1-0 tools · M parchment map · R restart · P pause · N sound', 40, 626);
  ctx.fillText('Wrong turns feed the darkness meter; oil and flares starve it. Wardens hunt your light.', 40, 654, 880);
  drawToolStrip(ctx, state, 40, 676);
}

function drawToolStrip(ctx, state, x, y) {
  ctx.fillStyle = '#9d94c9';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('THE 12 KEEPER\'S TOOLS', x, y);
  TOOLS.forEach((tool, i) => {
    const tx = x + i * 100;
    ctx.fillStyle = 'rgba(30,26,62,0.92)';
    roundRect(ctx, tx, y + 10, 94, 62, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(157,148,201,0.4)';
    ctx.stroke();
    ctx.fillStyle = tool.color;
    ctx.font = '22px Georgia, serif';
    ctx.fillText(tool.glyph, tx + 10, y + 38);
    ctx.fillStyle = '#fff6d8';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(tool.name, tx + 36, y + 38, 56);
    ctx.fillStyle = '#b8b0d8';
    ctx.font = '11.5px Georgia, serif';
    wrapText(ctx, tool.blurb, tx + 8, y + 56, 80, 13, 2);
  });
}

export function drawFinish(ctx, state, now) {
  const r = state.result;
  ctx.fillStyle = 'rgba(8,6,22,0.72)';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  const px = 290, py = 96, pw = 700, ph = 608;
  ctx.fillStyle = '#1d1842';
  roundRect(ctx, px, py, pw, ph, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('☀ DAWN REACHED ☀', px + pw / 2, py + 66);
  ctx.fillStyle = '#cfc6f2';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText(`${state.mazeDef.name} · ${state.depth.name} · the dark let go of your heels`, px + pw / 2, py + 100);
  ctx.fillStyle = '#ffd27a';
  ctx.font = '64px Georgia, serif';
  ctx.fillText('★'.repeat(r.stars) + '☆'.repeat(3 - r.stars), px + pw / 2, py + 172);
  const rows = [
    ['Time', `${state.clock()}  (par ${state.mazeDef.par}s)`],
    ['Steps counted', `${r.steps}  ·  ${r.wrongTurns} wrong turns`],
    ['Map filled', `${r.mapPct}% of the maze charted`],
    ['Darkness at dawn', `${Math.round(r.darkness)}%`],
    ['Warden catches', String(r.catches)],
    ['Relics carried out', `${r.relicIds.length}/2`],
  ];
  ctx.font = '22px Georgia, serif';
  rows.forEach(([label, value], i) => {
    const ry = py + 224 + i * 40;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9d94c9';
    ctx.fillText(label, px + 90, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff6d8';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(value, px + pw - 90, ry);
    ctx.font = '22px Georgia, serif';
  });
  state.relicsFound.forEach((relic, i) => {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#baffdf';
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillText(`◆ ${relic.name} (+${relic.value}) — ${relic.story}`, px + pw / 2, py + 478 + i * 30);
  });
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(`SCORE ${r.score}`, px + pw / 2, py + 556);
  ctx.fillStyle = '#b8b0d8';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Enter: next maze · R: run it again · Esc: almanac', px + pw / 2, py + 588);
  ctx.textAlign = 'left';
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text).split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = trial;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}
