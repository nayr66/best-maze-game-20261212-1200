// The 12 keeper's tools. Each one changes the route you dare to take:
// light to see farther, chalk the dark cannot eat, ink that fixes the map forever.

export const TOOLS = [
  { id: 'lantern', name: 'Storm Lantern', key: '—', glyph: '✦', color: '#ffd27a', start: 1, blurb: 'Your light. Its circle shrinks as darkness rises.' },
  { id: 'oil', name: 'Whale Oil', key: '1', glyph: '◍', color: '#ffb84d', start: 3, blurb: 'Feed the flame: +light radius, darkness falls back.' },
  { id: 'chalk', name: 'Moon Chalk', key: '2', glyph: '✎', color: '#f4f1e6', start: 24, blurb: 'Mark the floor. Chalk lines never fade from the map.' },
  { id: 'compass', name: 'Exit Compass', key: '3', glyph: '➤', color: '#7ae0c3', start: 2, blurb: 'The needle points at the dawn door for 10 seconds.' },
  { id: 'key', name: 'Brass Key', key: '—', glyph: '⚿', color: '#e8c15a', start: 0, blurb: 'Opens one locked gate. Gates guard the short way.' },
  { id: 'flare', name: 'Signal Flare', key: '4', glyph: '✺', color: '#ff8a5c', start: 2, blurb: 'Burns a bright hole in the dark: reveals a wide ring.' },
  { id: 'bell', name: 'Hush Bell', key: '5', glyph: '♪', color: '#c9b8ff', start: 1, blurb: 'One soft ring. Every warden freezes for 6 seconds.' },
  { id: 'ink', name: 'Map Ink', key: '6', glyph: '✒', color: '#8fd0ff', start: 1, blurb: 'Ink the explored map in. Inked corridors never fade.' },
  { id: 'boots', name: 'Quiet Boots', key: '7', glyph: '»', color: '#a8e07a', start: 1, blurb: 'Walk faster and softer for 20 seconds.' },
  { id: 'salt', name: 'Warden Salt', key: '8', glyph: '∴', color: '#ffffff', start: 2, blurb: 'A salt line wardens will not cross for 15 seconds.' },
  { id: 'rope', name: 'Return Rope', key: '9', glyph: '§', color: '#d9a066', start: 1, blurb: 'Yank yourself back to the entry niche, relics kept.' },
  { id: 'mirror', name: 'Decoy Mirror', key: '0', glyph: '◇', color: '#bfe8ff', start: 1, blurb: 'A false lantern glows behind you; wardens chase it.' },
];

export function toolById(id) {
  return TOOLS.find((t) => t.id === id);
}

export function startingInventory() {
  const inv = {};
  for (const t of TOOLS) inv[t.id] = t.start;
  return inv;
}
