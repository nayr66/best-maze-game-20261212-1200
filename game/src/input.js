// Keyboard and mouse: WASD/arrows walk, click a corridor to pathfind there,
// number keys spend tools, M opens the parchment map, Tab the almanac.

import { tryStep, walkTo } from './player.js';
import { setMuted, isMuted } from './audio.js';

const KEY_DIRS = {
  ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1,
  ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3,
};

export function attachInput(canvas, game) {
  window.addEventListener('keydown', (event) => {
    const state = game.state;
    if (event.code === 'Tab') event.preventDefault();
    if (state.screen === 'almanac') {
      if (event.code === 'Enter' || event.code === 'Space') game.startRun();
      if (event.code === 'ArrowRight') game.pickMaze(1);
      if (event.code === 'ArrowLeft') game.pickMaze(-1);
      if (event.code === 'ArrowUp') game.pickDepth(-1);
      if (event.code === 'ArrowDown') game.pickDepth(1);
      return;
    }
    if (state.screen === 'finish') {
      if (event.code === 'Enter' || event.code === 'Space') game.nextMaze();
      if (event.code === 'KeyR') game.startRun();
      if (event.code === 'Escape') game.showAlmanac();
      return;
    }
    if (event.code in KEY_DIRS) {
      event.preventDefault();
      state.player.path = [];
      tryStep(state, KEY_DIRS[event.code]);
    } else if (event.code === 'KeyM') {
      state.screen = state.screen === 'map' ? 'play' : 'map';
    } else if (event.code === 'Escape') {
      if (state.screen === 'map') state.screen = 'play';
      else game.showAlmanac();
    } else if (event.code === 'KeyC') {
      state.player.chalkOn = !state.player.chalkOn;
      state.message = state.player.chalkOn ? 'Chalk down: your line will hold.' : 'Chalk lifted: the dark may eat the way back.';
    } else if (event.code === 'KeyR') {
      game.startRun();
    } else if (event.code === 'KeyP') {
      state.paused = !state.paused;
    } else if (event.code === 'KeyN') {
      setMuted(!isMuted());
      state.message = isMuted() ? 'Sound off. The dark is quiet anyway.' : 'Sound on.';
    } else if (/^Digit[0-9]$/.test(event.code)) {
      game.useToolByKey(event.code.slice(5));
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    game.onClick(x, y);
  });
}

export function cellFromPoint(state, x, y) {
  const view = state.view;
  if (!view) return null;
  const cx = Math.floor((x - view.ox) / view.cell);
  const cy = Math.floor((y - view.oy) / view.cell);
  if (cx < 0 || cy < 0 || cx >= state.maze.w || cy >= state.maze.h) return null;
  return { x: cx, y: cy };
}

export { walkTo };
